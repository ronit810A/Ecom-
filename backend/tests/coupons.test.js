const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const db = require("../config/db");
const fixture = require("./inventoryFixture");

test("coupon administration, pricing, redemption, cancellation and InnoDB races", async (t) => {
  const { a, b, admin, addresses } = await fixture(t);
  const root = "admin/coupons";
  const pid = (
    await admin(
      "admin/products",
      "POST",
      {
        name: "Sale product",
        price: 150,
        sale: 100,
        stock: 50,
        category: "Accessories",
        brand: "Studio",
      },
      201,
    )
  ).id;
  const stock = async () =>
    (await db.execute("SELECT stock FROM products WHERE id=?", [pid]))[0][0]
      .stock;
  const time = (days) =>
    new Date(Date.now() + days * 86400000).toISOString().slice(0, 19) + "Z";
  const promo = {
    code: " save10 ",
    name: "Spring",
    discount_type: "percentage",
    discount_value: 10,
    minimum: 100,
    maximum: 50,
    total_limit: 100,
    customer_limit: 1,
    starts_at: time(-3),
    expires_at: time(3),
    active: true,
  };
  const create = async (values) =>
    (await admin(root, "POST", { ...promo, ...values }, 201)).id;
  const path = (id) => root + "/" + id;
  const usage = async (id) => Number((await admin(path(id))).used);
  await a(root, "GET", undefined, 403);
  await b(root, "POST", promo, 403);
  await admin(root, "POST", promo, 403, false);
  const id = await create({});
  assert.equal((await admin(path(id))).code, "SAVE10");
  await admin(root, "POST", { ...promo, code: "SaVe10" }, 409);
  for (const invalid of [
    { code: "X' OR 1" },
    { name: " " },
    { discount_type: "other" },
    { discount_value: 0 },
    { discount_value: 101 },
    { discount_value: -10 },
    { discount_value: 0.001 },
    { minimum: -1 },
    { maximum: 0 },
    { total_limit: 0 },
    { customer_limit: -2 },
    { customer_limit: 1.2 },
    { starts_at: "invalid" },
    { expires_at: time(-5) },
    { active: 1 },
  ]) {
    await admin(root, "POST", { ...promo, ...invalid }, 400);
  }
  const fixed = await create({
    code: "flat30",
    discount_type: "fixed",
    discount_value: 30,
    maximum: null,
  });
  const expired = await create({ code: "OLD", expires_at: time(-1) });
  const scheduled = await create({ code: "LATER", starts_at: time(1) });
  assert.equal((await admin(path(expired))).status, "Expired");
  assert.equal((await admin(path(scheduled))).status, "Scheduled");
  assert.equal(
    (await admin(root + "?status=Active&type=fixed&search=flat")).total,
    1,
  );
  assert.equal((await admin(root + "?search=%27%20OR%201%3D1")).total, 0);
  assert.equal((await admin(root + "?limit=2&page=2")).coupons.length, 2);
  await admin(path(id) + "/status", "PATCH", { active: false });
  assert.equal((await admin(path(id))).status, "Inactive");
  const body = (send, code, n = 2) => ({
    shippingId: addresses.get(send),
    billingId: addresses.get(send),
    items: [{ productId: pid, quantity: n }],
    couponCode: code,
  });
  const preview = (send, code, n = 2, status = 200) =>
    send("orders/quote", "POST", body(send, code, n), status);
  const payload = async (send, code, n = 2) => ({
    ...body(send, code, n),
    key: randomUUID(),
    version: (await preview(send, code, n)).version,
  });
  const order = (send, data, status = 201) =>
    send("orders", "POST", data, status);
  const cancel = (oid, status = 200) =>
    admin(
      "admin/orders/" + oid + "/status",
      "PATCH",
      { status: "Cancelled" },
      status,
    );
  for (const code of ["BAD", "old", "later", "save10"])
    await preview(a, code, 2, 422);
  await admin(path(id) + "/status", "PATCH", { active: true });
  await a("orders/quote", "POST", { ...body(a, "SAVE10"), discount: 5 }, 400);
  await a("orders/quote", "POST", body(a, ["SAVE10", "OLD"]), 400);
  await admin("orders/quote", "POST", body(a, "SAVE10"), 403);
  await a("orders/quote", "POST", body(a, "SAVE10"), 403, false);
  const q = await preview(a, " sAvE10 ");
  assert.deepEqual(
    [q.subtotal, q.discount, q.shipping, q.total],
    ["200.00", "20.00", "0.00", "180.00"],
  );
  assert.equal((await preview(a, "FLAT30")).total, "170.00");
  const cart = await a("orders/quote", "POST", {
    items: body(a, "SAVE10").items,
    country: "India",
    couponCode: "SAVE10",
  });
  assert.equal(cart.shipping, "9.00");
  assert.equal(cart.total, "189.00");
  assert.equal(await usage(id), 0);
  assert.equal(await stock(), 50);
  const stale = await payload(a, "SAVE10");
  await admin(path(id), "PUT", { ...promo, discount_value: 20, minimum: 200 });
  await order(a, stale, 409);
  await preview(a, "SAVE10", 1, 422);
  assert.equal((await preview(a, "SAVE10", 5)).discount, "50.00");
  await admin(path(fixed), "PUT", {
    ...promo,
    code: "FLAT30",
    discount_type: "fixed",
    discount_value: 500,
    maximum: null,
  });
  assert.equal((await preview(a, "FLAT30")).total, "0.00");
  await admin(path(fixed), "DELETE", {}, 204);
  await admin(path(fixed), "GET", undefined, 404);

  const data = await payload(a, "SAVE10");
  await order(a, { ...data, discount: 70 }, 400);
  const sameOrder = await Promise.all([
    order(a, data, null),
    order(a, data, null),
  ]);
  assert.deepEqual(sameOrder.map((r) => r.status).sort(), [200, 201]);
  const created = sameOrder[0].data;
  assert.equal(sameOrder[1].data.id, created.id);
  assert.equal((await order(a, data, 200)).id, created.id);
  assert.equal(await stock(), 48);
  assert.equal(await usage(id), 1);
  await preview(a, "SAVE10", 2, 422);
  await admin(path(id), "DELETE", {}, 409);
  await assert.rejects(db.execute("DELETE FROM coupons WHERE id=?", [id]), {
    code: "ER_ROW_IS_REFERENCED_2",
  });
  await admin(path(id), "PUT", { ...promo, code: "CHANGED", active: false });
  for (const [send, url] of [
    [a, "orders/" + created.id],
    [admin, "admin/orders/" + created.id],
  ]) {
    const snap = await send(url);
    assert.deepEqual(
      [snap.couponCode, snap.discount, snap.total],
      ["SAVE10", "40.00", "160.00"],
    );
  }
  assert.equal((await a("orders")).orders[0].couponCode, "SAVE10");
  await db.execute("UPDATE products SET stock=2147483647 WHERE id=?", [pid]);
  await cancel(created.id, 409);
  assert.equal(await usage(id), 1);
  await db.execute("UPDATE products SET stock=48 WHERE id=?", [pid]);
  const retries = await Promise.all([
    cancel(created.id, null),
    cancel(created.id, null),
  ]);
  assert.deepEqual(retries.map((r) => r.status).sort(), [200, 409]);
  await cancel(created.id, 409);
  assert.equal(await stock(), 50);
  assert.equal(await usage(id), 0);
  assert.equal((await admin(path(id))).status, "Inactive");
  await admin(path(id), "DELETE", {}, 409);

  const last = await create({ code: "LAST", total_limit: 1 });
  const [left, right] = await Promise.all([
    payload(a, "LAST"),
    payload(b, "LAST"),
  ]);
  const race = await Promise.all([order(a, left, null), order(b, right, null)]);
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 422]);
  assert.equal((await admin(path(last))).status, "Usage Limit Reached");
  assert.equal(await usage(last), 1);
  assert.equal(await stock(), 48);
  const winner = race.find((r) => r.status === 201).data.id;
  const [cancelled, another] = await Promise.all([
    cancel(winner, null),
    order(a, { ...left, key: randomUUID() }, null),
  ]);
  assert.equal(cancelled.status, 200);
  assert.ok([201, 422].includes(another.status));
  assert.equal(await usage(last), another.status === 201 ? 1 : 0);
  assert.equal(await stock(), another.status === 201 ? 48 : 50);
  if (another.status === 201) await cancel(another.data.id);
  const once = await create({ code: "ONCE" });
  const same = await payload(a, "ONCE");
  const attempts = await Promise.all([
    order(a, same, null),
    order(a, { ...same, key: randomUUID() }, null),
  ]);
  assert.deepEqual(attempts.map((r) => r.status).sort(), [201, 422]);
  assert.equal(await usage(once), 1);
  assert.equal(await stock(), 48);
  await admin(path(once), "PUT", { ...promo, code: "ONCE", customer_limit: 2 });
  const more = await order(a, await payload(a, "ONCE"));
  await admin(
    path(once),
    "PUT",
    { ...promo, code: "ONCE", customer_limit: 1 },
    409,
  );
  await admin(
    path(once),
    "PUT",
    { ...promo, code: "ONCE", customer_limit: 2, total_limit: 1 },
    409,
  );
  for (const status of ["Confirmed", "Processing", "Shipped", "Delivered"])
    await admin("admin/orders/" + more.id + "/status", "PATCH", { status });
  await cancel(more.id, 409);
  assert.equal(await usage(once), 2);
  const before = (await a("orders")).total;
  const fail = await payload(a, "LAST");
  // Only the randomly prefixed fixture is altered. Fail at the last insert.
  await db.query(
    "ALTER TABLE coupon_redemptions ADD COLUMN required_fixture INT NOT NULL",
  );
  await order(a, fail, 500);
  assert.equal(await usage(last), 0);
  assert.equal((await a("orders")).total, before);
  assert.equal(await stock(), 46);
});
