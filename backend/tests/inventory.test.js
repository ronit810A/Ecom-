const test = require("node:test");
const assert = require("node:assert/strict");
const db = require("../config/db");
const { randomUUID } = require("node:crypto");
const fixture = require("./inventoryFixture");

test("InnoDB inventory transactions, races, history and constraints", async (t) => {
  const { a, b, admin, addresses, add } = await fixture(t);
  const x = await add("First"),
    y = await add("Second");
  const product = "admin/products/" + x;
  const stock = async (id = x) =>
    (await db.execute("SELECT stock FROM products WHERE id=?", [id]))[0][0]
      .stock;
  const item = (quantity, productId = x) => ({ productId, quantity });
  const quote = async (send, items, expected = 200) => {
    const address = addresses.get(send);
    const body = { shippingId: address, billingId: address, items };
    const { version } = await send("orders/quote", "POST", body, expected);
    return { ...body, version, key: randomUUID() };
  };
  const place = (send, body, expected = 201) =>
    send("orders", "POST", body, expected);
  const cancel = (id, expected = 200) =>
    admin(
      "admin/orders/" + id + "/status",
      "PATCH",
      { status: "Cancelled" },
      expected,
    );
  const manual = (stock, expectedStock, expected = 200) =>
    admin(product + "/stock", "PUT", { stock, expectedStock }, expected);
  const count = async () => (await a("orders")).total;
  const first = await quote(a, [item(1), item(2)]);
  assert.equal(await stock(), 10);
  const { id } = await place(a, first);
  assert.equal(await stock(), 7);
  assert.equal((await place(a, first, 200)).id, id);
  assert.equal(await stock(), 7);
  const second = await place(b, await quote(b, [item(2)]));
  assert.equal(await stock(), 5);
  await admin(product, "DELETE", {}, 409);
  await assert.rejects(db.execute("DELETE FROM products WHERE id=?", [x]), {
    code: "ER_ROW_IS_REFERENCED_2",
  });
  await cancel(id);
  assert.equal(await stock(), 8);
  await cancel(id, 409);
  assert.equal(await stock(), 8);
  await cancel(second.id);
  assert.equal(await stock(), 10);
  const before = await count();
  await place(a, { ...first, key: randomUUID(), items: [item(11)] }, 409);
  assert.equal(await stock(), 10);
  assert.equal(await count(), before);
  await manual(-1, 10, 400);
  await db.execute("UPDATE products SET stock=NULL WHERE id=?", [x]);
  await quote(a, [item(1)], 409);
  await manual(10, null);
  await manual(8, 5, 409);
  assert.equal(await stock(), 10);
  await manual(5, 10);
  const qa = await quote(a, [item(4)]),
    qb = await quote(b, [item(4)]);
  const race = await Promise.all([place(a, qa, null), place(b, qb, null)]);
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await stock(), 1);
  const winner = race.find((r) => r.status === 201).data.id;
  const cancelled = await Promise.all([
    cancel(winner, null),
    cancel(winner, null),
  ]);
  assert.deepEqual(cancelled.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await stock(), 5);
  const duplicate = await quote(a, [item(2)]);
  const attempts = await Promise.all([
    place(a, duplicate, null),
    place(a, duplicate, null),
  ]);
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 201]);
  assert.equal(await stock(), 3);
  await cancel(attempts[0].data.id);
  const request = await quote(a, [item(2)]);
  const [checkout, edit] = await Promise.all([
    place(a, request, null),
    manual(8, 5, null),
  ]);
  assert.equal(checkout.status, 201);
  assert.ok([200, 409].includes(edit.status));
  assert.equal(await stock(), edit.status === 200 ? 6 : 3);
  await cancel(checkout.data.id);
  await manual(10, await stock());
  const multi = await place(a, await quote(a, [item(3, y), item(2)]));
  assert.deepEqual([await stock(), await stock(y)], [8, 7]);
  // A later line fails after the first restoration. All rows must roll back.
  await db.execute("UPDATE products SET stock=2147483647 WHERE id=?", [y]);
  await cancel(multi.id, 409);
  assert.equal(await stock(), 8);
  assert.equal((await a("orders/" + multi.id)).status, "Pending");
  await db.execute("UPDATE products SET stock=7 WHERE id=?", [y]);
  await cancel(multi.id);
  assert.deepEqual([await stock(), await stock(y)], [10, 10]);
  await manual(0, 10);
  await quote(a, [item(1)], 409);
  await place(a, { ...first, key: randomUUID() }, 409);
  assert.equal(await stock(), 0);
  await manual(10, 0);
  const owner = (await a("auth/me")).user.id;
  const [legacy] = await db.execute(
    "INSERT INTO orders (order_number,customer_id,request_key,request_hash,subtotal,shipping,total,shipping_address,billing_address) VALUES ('legacy',?,?,?,1,0,1,'{}','{}')",
    [owner, randomUUID(), "0".repeat(64)],
  );
  await db.execute(
    "INSERT INTO order_items (order_id,product_id,name,unit_price,quantity,line_total) VALUES (?,?,'First',1,1,1)",
    [legacy.insertId, x],
  );
  await cancel(legacy.insertId);
  assert.equal(await stock(), 10);
  await admin(product, "DELETE", {});
  const history = await a("orders/" + id);
  assert.equal(history.lines[0].product_id, null);
  assert.equal(history.lines[0].quantity, 3);
  assert.equal(history.lines[0].name, "First");
  const [log] = await db.execute(
    "SELECT kind,stock_before,stock_after FROM inventory_movements WHERE order_id=? ORDER BY id",
    [id],
  );
  assert.deepEqual(
    log.map((row) => Object.values(row)),
    [
      ["deduct", 10, 7],
      ["restore", 5, 8],
    ],
  );
});
