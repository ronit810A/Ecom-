const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const fixture = require("./inventoryFixture");
const client = require("./apiClient");
const db = require("../config/db");
const { range, snapshotSql } = require("../analytics");
test("analytics snapshot syntax matches the database engine", () => {
  assert.equal(snapshotSql("8.0.11-TiDB-v8.5.0"), "START TRANSACTION WITH CONSISTENT SNAPSHOT");
  assert.equal(snapshotSql("8.4.0"), "START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY");
});
test("IST ranges and calendar boundaries", () => {
  const now = Date.parse("2026-01-31T18:30:00Z");
  for (const [period, start] of Object.entries({
    today: "2026-02-01",
    yesterday: "2026-01-31",
    "7d": "2026-01-26",
    "30d": "2026-01-03",
    "90d": "2025-11-04",
    month: "2026-02-01",
    lastMonth: "2026-01-01",
    year: "2026-01-01",
  })) {
    assert.equal(range({ period }, now).start, start);
  }
  assert.equal(range({ period: "lastMonth" }, now).end, "2026-01-31");
});
test("isolated InnoDB reporting, snapshots, exports and permissions", async (t) => {
  const { a, b, admin, origin, add } = await fixture(t);
  const prefix = "admin/analytics/",
    csv = "admin/reports/export?report=";
  const filters = "period=custom&start=2026-01-31&end=2026-02-02";
  const get = (name, extra = "") =>
    admin(prefix + name + "?" + filters + extra);
  const anon = client(origin);
  const names = [
    "sales",
    "revenue",
    "payments",
    "orders",
    "customers",
    "inventory",
    "products",
    "categories",
    "brands",
    "coupons",
  ];
  for (const url of [
    prefix + "overview",
    ...names.map((n) => prefix + n),
    ...names.map((n) => csv + n),
  ]) {
    await anon(url, "GET", undefined, 401);
    await a(url, "GET", undefined, 403);
  }
  for (const q of [
    "period=bad",
    "mode=both",
    "period=custom&start=2025-02-30&end=2026-01-01",
    "period=custom&start=2026-03-02&end=2026-03-01",
    "period=custom&start=2010-01-01&end=2026-01-01",
    "page=0",
    "limit=101",
    "sort=name%20DESC",
    "direction=abc",
    "search=x&search=y",
  ])
    await admin(prefix + "products?" + q, "GET", undefined, 400);
  await admin(csv + "unknown", "GET", undefined, 400);
  const empty = await get("overview");
  assert.equal(empty.stock.productCount, 0);
  assert.equal(empty.current.orderCount, 0);
  assert.equal(+empty.current.paidRevenue, 0);
  assert.equal(empty.growth.paidRevenue, null);
  assert.equal(empty.series.length, 3);
  assert.deepEqual(empty.recent, []);
  assert.deepEqual(empty.activity, []);
  assert.deepEqual(empty.series.map((row) => row.period), [
    "2026-01-31", "2026-02-01", "2026-02-02",
  ]);
  for (const name of names)
    assert.ok(Array.isArray((await get(name)).rows), name);
  const first = await add('=SUM(1,2) "bag"'),
    second = await add("Shoes"),
    third = await add("Archived");
  await db.execute("UPDATE products SET stock=0 WHERE id=?", [first]);
  await db.execute("UPDATE products SET stock=5 WHERE id=?", [second]);
  const owner = (await a("auth/me")).user.id;
  const other = (await b("auth/me")).user.id;
  await db.execute(
    "UPDATE users SET created_at='2026-02-02 11:00:00', is_active=0 WHERE id=?",
    [other],
  );
  const [[manager]] = await db.query("SELECT id FROM users WHERE role='admin'");
  // Synthetic payment states are confined to this run's prefixed tables.
  async function order(
    num,
    date,
    status,
    payment,
    testOrder,
    subtotal,
    discount,
    shipping,
    tax,
    customer = owner,
  ) {
    const [row] = await db.execute(
      "INSERT INTO orders(order_number,customer_id,request_key,request_hash,subtotal,discount,shipping,tax,total,status,payment_status,is_test,shipping_address,billing_address,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'{}','{}',?)",
      [
        num,
        customer,
        randomUUID(),
        "0".repeat(64),
        subtotal,
        discount,
        shipping,
        tax,
        subtotal - discount + shipping + tax,
        status,
        payment,
        testOrder,
        date,
      ],
    );
    return row.insertId;
  }
  async function line(id, pid, quantity, amount) {
    await db.execute(
      "INSERT INTO order_items(order_id,product_id,name,image,quantity,unit_price,line_total) SELECT ?,id,name,image,?,?,? FROM products WHERE id=?",
      [id, quantity, amount / quantity, amount, pid],
    );
  }
  const paid = await order(
    "P1",
    "2026-01-31 00:00:00",
    "Delivered",
    "Paid",
    0,
    120,
    20,
    5,
    2,
  );
  await line(paid, first, 2, 80);
  await line(paid, second, 1, 40);
  const unpaid = await order(
    "U1",
    "2026-02-02 23:59:59",
    "Delivered",
    "Unpaid",
    0,
    60,
    0,
    3,
    0,
  );
  await line(unpaid, third, 3, 60);
  const cancelled = await order(
    "C1",
    "2026-01-31 12:00:00",
    "Cancelled",
    "Paid",
    0,
    100,
    10,
    0,
    0,
    other,
  );
  await line(cancelled, first, 10, 100);
  const testId = await order(
    "TEST",
    "2026-02-02 03:00:00",
    "Delivered",
    "Paid",
    1,
    500,
    0,
    0,
    0,
  );
  await line(testId, second, 5, 500);
  await order(
    "REF",
    "2026-01-31 15:00:00",
    "Processing",
    "Refunded",
    0,
    10,
    0,
    0,
    0,
    other,
  );
  await order(
    "AFTER",
    "2026-02-03 00:00:00",
    "Pending",
    "Paid",
    0,
    999,
    0,
    0,
    0,
  );
  await order("PREV", "2026-01-30 23:59:59", "Pending", "Paid", 0, 50, 0, 0, 0);
  await db.execute("UPDATE products SET name='Changed',price=999 WHERE id=?", [
    first,
  ]);
  await db.execute("DELETE FROM products WHERE id=?", [third]);
  const coupon = (
    await admin(
      "admin/coupons",
      "POST",
      {
        code: "SAVE",
        name: "Test",
        discount_type: "fixed",
        discount_value: 20,
        active: true,
        starts_at: "2020-01-01T00:00:00Z",
        expires_at: "2099-01-01T00:00:00Z",
      },
      201,
    )
  ).id;
  for (const [id, amount, restored] of [
    [paid, 20, null],
    [cancelled, 10, "2026-02-02 11:00:00"],
  ]) {
    await db.execute(
      "INSERT INTO coupon_redemptions(order_id,coupon_id,customer_id,code,discount_type,discount_value,amount,redeemed_at,restored_at) VALUES (?,?,?,'SAVE','fixed',20,?,'2026-01-31 12:00:00',?)",
      [id, coupon, id === paid ? owner : other, amount, restored],
    );
  }
  for (const [kind, id, from, to] of [
    ["deduct", paid, 10, 8],
    ["restore", cancelled, 8, 9],
    ["manual", null, 9, 5],
    ["deduct", testId, 5, 0],
  ]) {
    await db.execute(
      "INSERT INTO inventory_movements(product_id,actor_id,order_id,stock_before,stock_after,kind,created_at) VALUES (?,?,?,?,?,?,'2026-02-02 12:00:00')",
      [first, manager.id, id, from, to, kind],
    );
  }
  const result = await get("overview");
  assert.equal(result.stock.productCount, 2);
  assert.equal(result.customers.customerCount, 2);
  assert.equal(result.customers.inactiveCustomers, 1);
  assert.equal(result.customers.newCustomers, 1);
  for (const [key, value] of Object.entries({
    orderCount: 4,
    validCount: 3,
    grossOrderValue: 270,
    gross: 190,
    discounts: 20,
    net: 170,
    shipping: 8,
    tax: 2,
    orderValue: 180,
    paidRevenue: 107,
    unpaid: 63,
    cancelled: 90,
    average: 60,
    refundedCount: 1,
  }))
    assert.equal(+result.current[key], value, key);
  assert.equal(result.growth.paidRevenue, 114);
  assert.equal(result.previous.orderCount, 1);
  assert.deepEqual(
    result.series.map((x) => +x.orderValue),
    [117, 0, 63],
  );
  assert.equal(
    result.statuses.reduce((n, x) => n + x.count, 0),
    4,
  );
  assert.equal(
    result.statuses.find((x) => x.status === "Delivered").percent,
    50,
  );
  assert.equal(result.recent[0].order_number, "U1");
  assert.ok(result.activity.length);
  assert.doesNotMatch(
    JSON.stringify(result),
    /password|token|@example|request_hash/,
  );
  const simulated = await get("overview", "&mode=test");
  assert.equal(simulated.current.orderCount, 1);
  assert.equal(+simulated.current.paidRevenue, 0);
  const realPayments = await get("payments");
  assert.equal(+realPayments.summary.paidRevenue, 107);
  assert.equal(+realPayments.summary.paidTestValue, 0);
  assert.equal(+(await get("payments", "&mode=test")).summary.paidRevenue, 0);
  assert.equal(+simulated.current.orderValue, 500);
  assert.equal(+simulated.top[0].unitsSold, 0);
  assert.deepEqual(
    (await get("sales", "&bucket=month")).rows.map((x) => +x.orderValue),
    [117, 63],
  );
  assert.equal(
    +(await get("revenue", "&bucket=year")).rows[0].paidRevenue,
    107,
  );
  const products = await get("products");
  assert.equal(products.rows[0].name, "Archived");
  assert.equal(products.rows[0].product_id, null);
  const ranked = await get("products", "&sort=sales&limit=1");
  assert.equal(+ranked.rows[0].sales, 80);
  assert.equal(+ranked.rows[0].unitsSold, 2);
  assert.equal((await get("products", "&search=bag")).total, 1);
  assert.equal((await get("products", "&limit=1&page=2")).rows.length, 1);
  assert.equal((await get("orders", "&search=%27%20OR%201%3D1")).total, 0);
  for (const name of ["categories", "brands"]) {
    const { rows } = await get(name);
    assert.equal(
      rows.reduce((n, x) => n + Number(x.sales), 0),
      180,
    );
    assert.equal(
      rows.find((x) => x.label === "Deleted product").productCount,
      0,
    );
    assert.equal(
      rows.reduce((n, x) => n + Number(x.contribution), 0),
      100,
    );
  }
  const customers = await get("customers");
  assert.equal(customers.summary.buyers, 2);
  assert.equal(customers.summary.repeatBuyers, 1);
  assert.equal(+customers.rows[0].paidRevenue, 107);
  const inv = (await get("inventory")).summary;
  for (const [k, v] of Object.entries({
    units: 5,
    outOfStock: 1,
    lowStock: 1,
    deducted: 2,
    restored: 1,
    adjustments: 1,
    manualNet: -4,
  }))
    assert.equal(+inv[k], v, k);
  const coupons = (await get("coupons")).summary;
  for (const [k, v] of Object.entries({
    couponCount: 1,
    active: 1,
    redemptions: 2,
    effective: 1,
    restored: 1,
    discounts: 20,
    orderValue: 107,
  }))
    assert.equal(+coupons[k], v, k);
  for (const name of names) {
    const body = await admin(csv + name + "&" + filters);
    assert.match(body, /2026-01-31/);
    assert.doesNotMatch(body, /Inventory Tester|@example|password|token/);
    if (name === "products") assert.ok(body.includes('\'=SUM(1,2) ""bag""'));
  }
  const values = Array.from({ length: 501 }, (_, i) => [
    "Fixture " + i,
    "Accessories",
    "Studio",
    12,
    1,
  ]);
  for (let i = 0; i < 10; i++) {
    await db.query(
      "INSERT INTO products(name,category,brand,price,stock) VALUES ?",
      [values.map((row) => [row[0] + "-" + i, ...row.slice(1)])],
    );
  }
  const { report, overview } = require("../analytics");
  const selected = range({
    period: "custom",
    start: "2026-01-31",
    end: "2026-02-02",
  });
  let queries = 0;
  const counted = {
    execute(sql, params) {
      queries++;
      return db.execute(sql, params);
    },
  };
  for (const limit of ["10", "100"]) {
    queries = 0;
    const page = await report(counted, "inventory", { limit }, selected, false);
    assert.equal(page.total, 5012);
    assert.equal(page.rows.length, +limit);
    assert.equal(queries, 3);
  }
  queries = 0;
  await overview(counted, selected);
  assert.equal(queries, 10);
  await admin(csv + "inventory", "GET", undefined, 413);
  const filtered = await admin(csv + "inventory&search=Fixture%20100-1");
  assert.match(filtered, /Fixture 100-1/);
  assert.doesNotMatch(filtered, /Fixture 100-2/);
});
