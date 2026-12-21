const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const db = require("../config/db");
const setup = require("./paymentFixture");
const { provider, sweep } = require("../payments");
test("local USD attempts, signed events, retry, expiry and reservation safety", async (t) => {
  const { a, b, admin, origin, body, place, history, latest, simulate, snapshot } = await setup(t);
  await a("orders", "POST", { ...body, amount: 1 }, 400);
  process.env.PAYMENT_MODE = "live";
  await a("orders", "POST", body, 403);
  process.env.PAYMENT_MODE = "test";
  for (const [key, value] of [
    ["PAYMENT_CURRENCY", "INR"],
    ["PAYMENT_PROVIDER", "unknown"],
    ["ENABLE_TEST_PAYMENTS", "false"],
  ]) {
    const before = process.env[key];
    process.env[key] = value;
    await a("orders", "POST", body, 403);
    process.env[key] = before;
  }
  const { id } = await a("orders", "POST", body, 201);
  assert.equal((await a("orders", "POST", body)).id, id);
  const p = await latest(id);
  assert.equal(p.amount, "10.80");
  assert.equal(p.provider_payment, undefined);
  await b(history(id), "GET", undefined, 404);
  await b("payments/" + p.id, "GET", undefined, 404);
  await a("admin/payments", "GET", undefined, 403);
  await a("payments/verify", "POST", { id: p.id, status: "Paid" }, 400);
  await a("payments/verify", "POST", { id: p.id }, 403, false);
  await admin(
    "admin/orders/" + id + "/status",
    "PATCH",
    { status: "Confirmed" },
    409,
  );
  await simulate(p.id, "Processing");
  await simulate(p.id, "Processing");
  await a("payments/" + p.id + "/retry", "POST", { key: randomUUID() }, 409);
  await simulate(p.id, "Failed");
  assert.equal((await latest(id)).failure_code, "MOCK_DECLINED");
  await snapshot(9, 1);
  await b("payments/" + p.id + "/retry", "POST", { key: randomUUID() }, 404);
  await a("payments/" + p.id + "/retry", "POST", { key: "invalid" }, 400);
  await a("payments/" + p.id + "/retry", "POST", { key: randomUUID() }, 403, false);
  const key = randomUUID();
  const retry = () => a("payments/" + p.id + "/retry", "POST", { key });
  const [r, s] = await Promise.all([retry(), retry()]);
  assert.equal(r.id, s.id);
  await simulate(p.id, "Paid", 409);
  await snapshot(9, 1);
  const [[row]] = await db.execute(
    "SELECT * FROM payment_transactions WHERE id=?",
    [r.id],
  );
  const post = async ({ body, signature }) =>
    (
      await fetch(origin + "/api/payments/webhook", {
        method: "POST",
        body,
        headers: {
          "Content-Type": "application/json",
          "X-Mock-Signature": signature,
        },
      })
    ).status;
  const event = provider.issue(row, "Paid");
  assert.equal(await post({ ...event, body: event.body.toString() + " " }), 401);
  assert.equal(await post({ ...event, signature: "0".repeat(64) }), 401);
  for (const change of [
    { amount: "1.00" },
    { currency: "INR" },
    { provider_order: "other" },
  ])
    assert.equal(
      await post(provider.issue({ ...row, ...change }, "Paid")),
      409,
    );
  assert.deepEqual(await Promise.all([post(event), post(event)]), [200, 200]);
  assert.equal(
    (await a("payments/verify", "POST", { id: r.id })).status,
    "Paid",
  );
  assert.equal((await a("orders/" + id)).payment_status, "Paid");
  await simulate(r.id, "Failed", 409);
  await snapshot(9, 1);
  await simulate(r.id, "Partially Refunded");
  await simulate(r.id, "Partially Refunded");
  assert.equal((await latest(id)).refunded_amount, "5.40");
  assert.equal((await a("orders/" + id)).payment_status, "Paid");
  await admin(
    "admin/orders/" + id + "/status",
    "PATCH",
    { status: "Cancelled" },
    409,
  );
  await snapshot(9, 1);
  await simulate(r.id, "Refunded");
  await simulate(r.id, "Refunded");
  await snapshot(9, 1);
  assert.equal((await latest(id)).refunded_amount, "10.80");
  await simulate(r.id, "Partially Refunded", 409);
  assert.equal(await post(event), 409);
  await admin("admin/orders/" + id + "/status", "PATCH", {
    status: "Cancelled",
  });
  await snapshot(10, 0);
  const second = await place();
  const x = await latest(second);
  await simulate(x.id, "Failed");
  await db.execute(
    "UPDATE orders SET created_at=NOW()-INTERVAL 16 MINUTE WHERE id=?",
    [second],
  );
  await sweep();
  await sweep();
  assert.equal((await latest(second)).status, "Expired");
  await simulate(x.id, "Paid", 409);
  const third = await place();
  const thirdPayment = await latest(third);
  const cancelPath = "payments/" + thirdPayment.id + "/cancel";
  await a(cancelPath, "POST", {}, 403, false);
  await a(cancelPath, "POST", {});
  await a(cancelPath, "POST", {}, 409);
  await simulate(thirdPayment.id, "Paid", 409);
  assert.equal((await a("orders/" + third)).status, "Cancelled");
  await snapshot(10, 0);
  const cancelled = await latest(await place());
  await simulate(cancelled.id, "Processing");
  await simulate(cancelled.id, "Cancelled");
  await simulate(cancelled.id, "Cancelled");
  await snapshot(10, 0);
  assert.equal((await admin("admin/payments?order=" + id)).length, 2);
  assert.ok((await admin("admin/payments/summary")).length);
  const orderStatus = (order, status, expected = 200) =>
    admin("admin/orders/" + order + "/status", "PATCH", { status }, expected);
  const delayed = await place();
  const attempt = await latest(delayed);
  await b("payments/" + attempt.id + "/cancel", "POST", {}, 404);
  await a(
    "admin/payments/" + attempt.id + "/simulate",
    "POST",
    { status: "Paid" },
    403,
  );
  await admin(
    "admin/payments/" + attempt.id + "/simulate",
    "POST",
    { status: "Paid" },
    403,
    false,
  );
  await db.execute(
    "UPDATE orders SET created_at=NOW()-INTERVAL 15 MINUTE WHERE id=?",
    [delayed],
  );
  assert.equal((await simulate(attempt.id, "Paid")).status, "Expired");
  await orderStatus(delayed, "Confirmed", 409);
  assert.equal((await a("orders/" + delayed)).status, "Cancelled");
  assert.ok((await admin("admin/payments/reviews")).some(r => r.payment_id === attempt.id && r.reason.includes("expiry")));
  await snapshot(10, 0);
  const race = await place();
  const target = await latest(race);
  const results = await Promise.all([
    simulate(target.id, "Paid", null),
    a("payments/" + target.id + "/cancel", "POST", {}, null),
  ]);
  assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
  if ((await latest(race)).status === "Paid") {
    await simulate(target.id, "Refunded");
    await orderStatus(race, "Cancelled");
  }
  await snapshot(10, 0);
  const fulfilled = await place();
  const paid = await latest(fulfilled);
  await simulate(paid.id, "Paid");
  for (const status of ["Confirmed", "Processing", "Shipped", "Delivered"])
    await orderStatus(fulfilled, status);
  await simulate(paid.id, "Refunded");
  await orderStatus(fulfilled, "Cancelled", 409);
  await snapshot(9, 1);
  const pending = await place();
  const open = await latest(pending);
  process.env.NODE_ENV = "production";
  await orderStatus(pending, "Cancelled", 403);
  await a("orders", "POST", { ...body, key: randomUUID() }, 403);
  await a("orders", "POST", { ...body, method: "cod", key: randomUUID() }, 403);
  await a("payments/" + open.id + "/cancel", "POST", {}, 403);
  await simulate(open.id, "Paid", 403);
  await snapshot(8, 2);
  await admin("admin/payments", "GET", undefined, 403);
  assert.equal(await post(event), 403);
  process.env.NODE_ENV = "development";
  const anonymous = require("./apiClient")(origin);
  await anonymous("payments/" + open.id, "GET", undefined, 401);
  const [[owner]] = await db.execute(
    "SELECT customer_id FROM orders WHERE id=?",
    [pending],
  );
  await admin("admin/customers/" + owner.customer_id + "/status", "PATCH", {
    status: "inactive",
  });
  await a("payments/" + open.id, "GET", undefined, 401);
  await orderStatus(pending, "Cancelled");
  await snapshot(9, 1);
  let limited = false;
  for (let i = 0; i <= 120; i++) {
    const response = await admin(
      "admin/payments/summary",
      "GET",
      undefined,
      null,
    );
    if (response.status === 429) {
      limited = true;
      break;
    }
    assert.equal(response.status, 200);
  }
  assert.ok(limited);
});
