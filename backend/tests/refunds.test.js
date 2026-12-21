const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const db = require("../config/db");
const setup = require("./paymentFixture");
test("refund ledger, concurrent amounts, reconciliation and payment reports", async (t) => {
  const { a, admin, place, latest, simulate, snapshot, origin } = await setup(t);
  const order = await place();
  const p = await latest(order);
  const path = "admin/payments/" + p.id + "/refunds";
  const report = () => admin("admin/analytics/payments?mode=test&period=7d");
  const request = { amount: "0.01", reason: "Price adjustment", key: randomUUID() };
  const refund = (amount, expected = 200) =>
    admin(path, "POST", { ...request, amount, key: randomUUID() }, expected);
  await refund("0.01", 409);
  await simulate(p.id, "Processing");
  assert.equal(+(await report()).summary.pendingCount, 1);
  await db.execute("UPDATE orders SET created_at=NOW()-INTERVAL 14 MINUTE WHERE id=?", [order]);
  await simulate(p.id, "Paid");
  // A fresh request reads committed state even without a frontend callback.
  assert.equal((await a("orders/" + order)).payment_status, "Paid");
  assert.equal((await a("payments/verify", "POST", { id: p.id })).status, "Paid");
  await simulate(p.id, "Failed", 409);
  await a(path, "GET", undefined, 403);
  await a(path, "POST", request, 403);
  await admin(path, "POST", request, 403, false);
  await require("./apiClient")(origin)(path, "GET", undefined, 401);
  for (const amount of ["0.00", "-0.01", "0.001", 1, "1e2", " 1.00"]) await refund(amount, 400);
  await admin(path, "POST", { ...request, reason: " " }, 400);
  const replay = () => admin(path, "POST", request);
  const [first, duplicate] = await Promise.all([replay(), replay()]);
  assert.equal(first.refund_id, duplicate.refund_id);
  await admin(path, "POST", { ...request, amount: "0.02" }, 409);
  await refund("0.09");
  const race = await Promise.all([refund("6.00", null), refund("6.00", null)]);
  assert.deepEqual(race.map(x => x.status).sort(), [200, 409]);
  assert.equal((await latest(order)).refunded_amount, "6.10");
  const failed = await latest(await place());
  await simulate(failed.id, "Failed");
  const summary = (await report()).summary;
  assert.equal(+summary.failedCount, 1);
  assert.equal(+summary.paidRevenue, 0);
  assert.equal(summary.paidTestValue, "10.80");
  assert.equal(summary.simulatedRefunds, "6.10");
  assert.equal(summary.netSimulated, "4.70");
  assert.equal((await admin("admin/analytics/payments?mode=real&period=7d")).total, 0);
  assert.equal((await admin("admin/analytics/payments?mode=test&period=custom&start=2020-01-01&end=2020-01-01")).total, 0);
  assert.match(await admin("admin/reports/export?report=payments&mode=test&period=7d"), /"10.80","6.10","4.70","0.00"/);
  await refund("4.71", 409);
  await refund("4.70");
  await refund("0.01", 409);
  assert.equal((await replay()).refund_id, first.refund_id);
  const ledger = await admin(path);
  assert.equal(ledger.length, 4);
  for (const f of ledger) {
    assert.equal(f.order_id, order);
    assert.equal(f.payment_id, p.id);
    assert.equal(f.status, "Succeeded");
    assert.equal(f.reason, request.reason);
    assert.ok(f.admin_id && f.created_at && f.completed_at);
  }
  assert.equal((await report()).summary.netSimulated, "0.00");
  await snapshot(8, 2);
  await a("payments/" + failed.id + "/cancel", "POST", {});
  await admin("admin/orders/" + order + "/status", "PATCH", { status: "Cancelled" });
  await snapshot(10, 0);
  await a("admin/payments/reviews", "GET", undefined, 403);
  assert.ok((await admin("admin/payments/reviews")).some(r => r.payment_id === p.id && r.event_status === "Failed"));
  // Reproduce the old status-only representation in an isolated fixture.
  const legacy = await latest(await place());
  await simulate(legacy.id, "Paid");
  await db.execute("UPDATE payment_transactions SET status='Partially Refunded' WHERE id=?", [legacy.id]);
  const migration = require("node:fs").readFileSync(
    require.resolve("../schema/payment_management.sql"), "utf8",
  );
  const backfill = migration.slice(migration.indexOf("INSERT INTO payment_refunds")).trim();
  assert.equal((await db.query(backfill))[0].affectedRows, 1);
  assert.equal((await db.query(backfill))[0].affectedRows, 0);
  const legacyPath = "admin/payments/" + legacy.id + "/refunds";
  assert.equal((await admin(legacyPath))[0].amount, "5.40");
  await admin(legacyPath, "POST", { ...request, key: randomUUID() });
  await simulate(legacy.id, "Refunded");
  await simulate(legacy.id, "Refunded");
  const entries = await admin(legacyPath);
  assert.deepEqual(entries.map(f => f.amount), ["5.39", "0.01", "5.40"]);
  assert.ok(entries[0].admin_id);
  assert.equal((await admin(path)).length, 4);
  await snapshot(9, 1);
});
