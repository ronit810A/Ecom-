const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID, randomBytes } = require("node:crypto");
const path = require("node:path");
const express = require("express");
const db = require("../config/db");
const createAdmin = require("../scripts/create-admin");

test("isolated checkout, ownership, order management and catalog regression", async (t) => {
  const conn = process.env.CHECKOUT_BROWSER ? db : await db.getConnection();
  if (process.env.CHECKOUT_BROWSER) {
    await require("./inventoryFixture").fixtures(t);
  } else {
    t.after(async () => {
      conn.destroy();
      await db.end();
    });
    // MySQL TEMPORARY tables shadow the originals for this one connection only.
    for (const table of [
      "users",
      "user_sessions",
      "customer_addresses",
      "orders",
      "order_items",
      "inventory_movements",
      "coupons",
      "coupon_redemptions",
      "products",
      "brands",
      "categories",
    ]) {
      const [[definition]] = await conn.query("SHOW CREATE TABLE ??", [table]);
      if (table === "order_items")
        assert.match(
          definition["Create Table"],
          /REFERENCES .products. .* ON DELETE SET NULL/,
        );
      const sql = definition["Create Table"]
        .replace(/^CREATE TABLE/, "CREATE TEMPORARY TABLE")
        .replace(/,\n\s*CONSTRAINT [^\n,]+/g, "");
      assert.ok(sql.startsWith("CREATE TEMPORARY TABLE"));
      await conn.query(sql);
    }
    const isolated = new Proxy(conn, {
      get(target, key) {
        if (key === "release") return () => {};
        const value = target[key];
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    t.mock.method(db, "getConnection", async () => isolated);
    for (const name of ["query", "execute"])
      t.mock.method(db, name, isolated[name]);
  }
  const web = express();
  const server = web.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  process.env.FRONTEND_ORIGINS = origin;
  process.env.NODE_ENV = "test";
  process.env.ENABLE_TEST_ORDERS = "true";
  const dist = path.resolve(__dirname, "../../dist");
  web.use(express.static(dist));
  web.get("/start", (req, res) => res.send("<html>Ready</html>"));
  web.get(/^\/(account|orders|checkout|cart|shop|admin)(\/.*)?$/, (req, res) =>
    res.sendFile(path.join(dist, "index.html")),
  );
  web.use(require("../server"));

  const client = () => require("./apiClient")(origin);
  const a = client(),
    b = client(),
    admin = client();
  const password = randomBytes(24).toString("hex");
  const account = (username) => ({
    username,
    fullName: "Test " + username,
    email: username + "@example.org",
    password,
    confirmPassword: password,
    consent: true,
  });
  await createAdmin(account("manager"));
  await admin("auth/admin/login", "POST", { identifier: "manager", password });
  await a("orders", "GET", undefined, 401);
  for (const [send, username] of [
    [a, "alice"],
    [b, "bobby"],
  ]) {
    await send("auth/register", "POST", account(username), 201);
    await send("auth/login", "POST", { identifier: username, password });
  }
  const owner = (await a("auth/me")).user.id;
  await admin("orders", "POST", {}, 403);
  await a("admin/orders", "GET", undefined, 403);
  await a("orders", "POST", {}, 403, false);
  await a("addresses", "POST", {}, 400);
  const address = {
    fullName: "Test Alice",
    phone: "1234567890",
    line1: "1 Example Street",
    city: "London",
    state: "London",
    postalCode: "SW1A 1AA",
    country: "United Kingdom",
  };
  for (const invalid of [
    { city: "London\nUK" }, { phone: "123" }, { postalCode: "!!" },
    { country: " " }, { line1: "" },
  ]) await a("addresses", "POST", { ...address, ...invalid }, 400);
  const [first] = await a("addresses", "POST", address, 201);
  const [, second] = await a(
    "addresses",
    "POST",
    { ...address, line1: "2 Example Street", country: "India" },
    201,
  );
  const addr = "addresses/" + second.id;
  assert.equal((await a(addr + "/default", "PATCH", {}))[0].id, second.id);
  assert.equal((await b("addresses")).length, 0);
  await b(addr, "PUT", address, 404);
  await b(addr, "DELETE", {}, 404);
  await b(addr + "/default", "PATCH", {}, 404);

  const category =
    "admin/categories/" +
    (await admin("admin/categories", "POST", { name: "Catalog" }, 201)).id;
  const brand =
    "admin/brands/" +
    (await admin("admin/brands", "POST", { name: "Label" }, 201)).id;
  await admin(category, "PUT", { name: "Accessories" });
  await admin(brand, "PUT", { name: "Studio" });
  const product = {
    name: "Example",
    category: "Accessories",
    brand: "Studio",
    price: 12.35,
    stock: 4,
  };
  const pid = (await admin("admin/products", "POST", product, 201)).id;
  const url = "admin/products/" + pid;
  await admin(url, "PUT", { ...product, name: "Example Bag" });
  await admin(url + "/stock", "PUT", { stock: 5 });
  for (const endpoint of [brand, category])
    await admin(endpoint, "DELETE", {}, 409);
  const item = (quantity) => ({ productId: pid, quantity });
  const body = {
    shippingId: second.id,
    billingId: first.id,
    items: [item(1), item(2)],
  };
  const quote = await a("orders/quote", "POST", body);
  assert.equal(quote.lines.length, 1);
  assert.equal(quote.subtotal, "37.05");
  assert.equal(quote.shipping, "1.85");
  assert.equal(quote.total, "38.90");
  const order = { ...body, version: quote.version, key: randomUUID() };
  await a(addr, "PUT", { ...address, country: "India", city: "Changed" });
  await a("orders", "POST", order, 409);
  await a(addr, "PUT", { ...address, line1: "2 Example Street", country: "India" });
  process.env.VERCEL = "1";
  await a("orders", "POST", order, 403);
  delete process.env.VERCEL;
  const localHost = process.env.DB_HOST;
  try {
    process.env.DB_HOST = "remote.invalid";
    await a("orders", "POST", order, 403);
    assert.equal((await a("orders/quote", "POST", body)).enabled, false);
  } finally {
    process.env.DB_HOST = localHost;
  }
  await b("orders", "POST", order, 404);
  for (const items of [
    [],
    [item(0)],
    [item(-1)],
    [item(1.2)],
    [{ productId: 0, quantity: 1 }],
    [{ ...item(1), price: 1 }],
  ]) {
    await a("orders", "POST", { ...order, items }, 400);
  }
  await a("orders", "POST", { ...order, total: 1 }, 400);
  await a("orders", "POST", { ...order, items: [item(4), item(2)] }, 409);
  await a(
    "orders",
    "POST",
    { ...order, items: [{ productId: pid + 100, quantity: 1 }] },
    409,
  );
  process.env.NODE_ENV = "production";
  await a("orders", "POST", order, 403);
  process.env.NODE_ENV = "test";
  process.env.ENABLE_TEST_ORDERS = "false";
  await a("orders", "POST", order, 403);
  process.env.ENABLE_TEST_ORDERS = "true";
  await conn.query("UPDATE products SET price=15.00");
  await a("orders", "POST", order, 409);
  await conn.query("UPDATE products SET price=12.35");
  // Force an actual database error after the order header has been inserted.
  await conn.query(
    "ALTER TABLE order_items ADD COLUMN required_test_value INT NOT NULL",
  );
  await a("orders", "POST", order, 500);
  assert.equal((await a("orders")).total, 0);
  assert.equal((await conn.query("SELECT stock FROM products"))[0][0].stock, 5);
  await conn.query("ALTER TABLE order_items DROP COLUMN required_test_value");
  const { id } = await a("orders", "POST", order, 201);
  assert.equal((await a("orders", "POST", order)).id, id);
  await a("orders", "POST", { ...order, notes: "different" }, 409);
  assert.equal((await a("orders")).total, 1);
  assert.equal((await conn.query("SELECT stock FROM products"))[0][0].stock, 2);
  await admin(url, "DELETE", {}, 409);
  const detail = "orders/" + id;
  const status = "admin/" + detail + "/status";
  await b(detail, "GET", undefined, 404);
  assert.equal((await b("orders")).total, 0);
  await a(status, "PATCH", { status: "Confirmed" }, 403);
  await admin(status, "PATCH", { status: "Paid" }, 400);
  await admin(status, "PATCH", { status: "Delivered" }, 409);
  await admin(status, "PATCH", { status: "Confirmed" }, 403, false);
  for (const value of ["Confirmed", "Processing", "Shipped", "Delivered"]) {
    await admin(status, "PATCH", { status: value });
    const result = await a(detail);
    assert.equal(result.status, value);
    assert.equal(result.payment_status, "Unpaid");
  }
  await admin(status, "PATCH", { status: "Cancelled" }, 409);
  const record = await admin("admin/" + detail);
  assert.equal(record.lines[0].quantity, 3);
  assert.equal(record.shipping_address.country, "India");
  assert.equal(record.billing_address.country, "United Kingdom");
  assert.equal(
    (
      await admin(
        "admin/orders?search=" +
          record.order_number +
          "&payment=Unpaid&status=Delivered",
      )
    ).total,
    1,
  );
  assert.equal((await admin("admin/orders?search=alice")).total, 1);
  assert.equal((await admin("admin/orders?search=%27%20OR%201%3D1")).total, 0);
  assert.equal((await admin("admin/orders?payment=Paid")).total, 0);
  assert.equal((await admin("admin/orders/summary?days=7"))[0].count, 1);
  await admin(url + "/stock", "PUT", { stock: 5, expectedStock: 2 });
  const secondOrder = await a(
    "orders",
    "POST",
    { ...order, key: randomUUID() },
    201,
  );
  await admin("admin/orders/" + secondOrder.id + "/status", "PATCH", {
    status: "Cancelled",
  });
  assert.equal((await admin("admin/orders?limit=1&page=2")).orders[0].id, id);
  assert.equal((await a("orders?limit=1&page=2")).orders[0].id, id);
  for (const invalid of ["limit=101", "page=0", "limit=1%20OFFSET%201", "page=1.5"]) {
    await admin("admin/orders?" + invalid, "GET", undefined, 400);
    await a("orders?" + invalid, "GET", undefined, 400);
  }
  const customer = "admin/customers/" + owner;
  const stats = await admin(customer);
  assert.equal(stats.totalOrders, 2);
  assert.equal(Number(stats.paidSpending), 0);
  assert.equal(stats.addresses.length, 2);
  // Accounting fixtures exist only in this connection's temporary orders table.
  await conn.query("UPDATE orders SET payment_status='Paid'");
  assert.equal(Number((await admin(customer)).paidSpending), 0);
  await conn.query("UPDATE orders SET is_test=0");
  assert.equal((await admin(customer)).paidSpending, "38.90");
  await conn.query("UPDATE orders SET payment_status='Refunded' WHERE id=?", [
    id,
  ]);
  assert.equal(Number((await admin(customer)).paidSpending), 0);
  await conn.query("UPDATE orders SET payment_status='Unpaid'");
  assert.equal(Number((await admin(customer)).paidSpending), 0);
  await conn.query("UPDATE orders SET is_test=1");
  if (process.env.CHECKOUT_BROWSER)
    await require("./orders.browser")({ origin, password, pid, conn, admin });
  // The pool is already bound to the isolated local fixture.
  const env = process.env;
  try {
    process.env = { ...env, NODE_ENV: "production", VERCEL: "1",
      VERCEL_ENV: "preview", DB_HOST: "fixture.tidbcloud.com", DB_NAME: "ecom",
      ENABLE_TEST_ORDERS: "false", ENABLE_TEST_PAYMENTS: "false", ENABLE_LIVE_COD: "true" };
    const small = { ...body, items: [item(1)] };
    const review = () => a("orders/quote", "POST", small);
    assert.equal((await review()).liveCod, false);
    process.env.VERCEL_ENV = "production";
    const current = await review();
    assert.equal(current.liveCod, true);
    assert.equal(current.online, false);
    assert.equal(current.enabled, false);
    const cod = { ...small, key: randomUUID(), method: "cod", version: current.version };
    await a("orders", "POST", cod, 403);
    cod.liveCod = true;
    await a("orders", "POST", { ...cod, method: "online" }, 403);
    const stock = async () => (await conn.query("SELECT stock FROM products WHERE id=?", [pid]))[0][0].stock;
    const initial = await stock();
    const placed = await a("orders", "POST", cod, 201);
    assert.equal((await a("orders", "POST", cod)).id, placed.id);
    const live = await a("orders/" + placed.id);
    assert.equal(live.is_test, 0);
    assert.equal(live.payment_method, "Cash on Delivery");
    assert.equal(live.payment_status, "Unpaid");
    assert.equal(await stock(), initial - 1);
    await admin("admin/orders/" + placed.id + "/status", "PATCH", { status: "Cancelled" });
    assert.equal(await stock(), initial);
    delete process.env.ENABLE_LIVE_COD;
    await a("orders", "POST", cod, 403);
  } finally {
    process.env = env;
  }
  await a(addr, "PUT", { ...address, line1: "Different" });
  assert.equal((await a(addr, "DELETE", {}))[0].is_default, 1);
  await conn.execute(
    "UPDATE products SET name=?, price=?, image=? WHERE id=?",
    ["Changed", 99.99, "/images/changed.png", pid],
  );
  const beforeDeletion = await a(detail);
  assert.equal(beforeDeletion.lines[0].image, record.lines[0].image);
  assert.equal(beforeDeletion.lines[0].name, "Example Bag");
  assert.equal(beforeDeletion.lines[0].unit_price, "12.35");
  await admin(url, "DELETE", {});
  for (const endpoint of [category, brand]) await admin(endpoint, "DELETE", {});
  const historical = await a(detail);
  assert.equal(historical.lines[0].name, "Example Bag");
  assert.equal(historical.lines[0].unit_price, "12.35");
  assert.equal(historical.shipping_address.line1, "2 Example Street");
  await admin(customer + "/status", "PATCH", { status: "inactive" });
  await a("orders", "GET", undefined, 401);
  await a("orders", "POST", order, 401);
  await admin(customer + "/status", "PATCH", { status: "active" });
  await a("orders", "GET", undefined, 401);
});
