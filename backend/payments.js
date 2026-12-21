const db = require("./config/db");
const { check, transaction, releaseInventory } = require("./inventory");
const coupons = require("./routes/coupons");
const provider = require("./mockProvider");
const method = "Online Test";
const columns =
  "id,order_id,amount,currency,method,status,is_test,failure_code,created_at,updated_at,verified_at," +
  "COALESCE((SELECT SUM(f.amount) FROM payment_refunds f WHERE f.payment_id=payment_transactions.id),0.00) AS refunded_amount";
const active = ["Pending", "Processing", "Failed"];
const conflict = "Payment state changed. Refresh the order.";
const expect = (ok) => check(ok, conflict, 409);

async function insert(c, id, customer, amount, key) {
  check(provider.configured(), "Test payments disabled", 403);
  check(Number(amount) > 0, "Use test Cash on Delivery for a zero total");
  const [r] = await c.execute(
    "INSERT INTO payment_transactions(order_id,customer_id,amount,request_key,provider_order,provider_payment) VALUES (?,?,?,?,?,?)",
    [id, customer, amount, key, ...provider.references()],
  );
  return r.insertId;
}
async function latest(c, id) {
  const [[row]] = await c.execute(
    "SELECT * FROM payment_transactions WHERE order_id=? ORDER BY id DESC LIMIT 1 FOR UPDATE",
    [id],
  );
  expect(row);
  return row;
}
async function transition(c, row, status) {
  const allowed = {
    Pending: ["Processing", "Paid", "Failed", "Cancelled", "Expired"],
    Processing: ["Paid", "Failed", "Cancelled", "Expired"],
    Failed: ["Cancelled", "Expired"],
    Paid: ["Partially Refunded", "Refunded"],
    "Partially Refunded": ["Refunded"],
  };
  expect(allowed[row.status]?.includes(status));
  await c.execute(
    "UPDATE payment_transactions SET status=?,failure_code=?,verified_at=IF(?='Paid',CURRENT_TIMESTAMP,verified_at) WHERE id=?",
    [
      status,
      status === "Failed" ? "MOCK_DECLINED" : row.failure_code,
      status,
      row.id,
    ],
  );
  if (["Paid", "Refunded"].includes(status))
    await c.execute("UPDATE orders SET payment_status=? WHERE id=?", [
      status,
      row.order_id,
    ]);
  return { id: row.id, status };
}
// Called with the parent order locked, before the usual cancellation release.
async function guardOrder(c, id, order, status) {
  if (order.payment_method !== method) return;
  check(provider.configured(), "Test payments disabled", 403);
  const row = await latest(c, id);
  if (status === "Cancelled") {
    if (row.status === "Refunded") return;
    expect(active.includes(row.status));
    await transition(c, row, "Cancelled");
  } else
    expect(
      ["Paid", "Partially Refunded"].includes(row.status) &&
        order.payment_status === "Paid",
    );
}
async function close(c, row, status) {
  const result = await transition(c, row, status);
  await coupons.restore(c, row.order_id);
  await releaseInventory(c, row.order_id, row.customer_id, true);
  await c.execute("UPDATE orders SET status='Cancelled' WHERE id=?", [
    row.order_id,
  ]);
  return result;
}
const cents = (value) => BigInt(value.replace(".", ""));
const usd = (n) => String(n / 100n) + "." + String(n % 100n).padStart(2, "0");

// The order and latest attempt are already locked. Refunds never release reservations.
async function refundPayment(c, o, row, request, admin, outcome) {
  expect(row.verified_at && ["Paid", "Partially Refunded", "Refunded"].includes(row.status));
  const [entries] = await c.execute(
    "SELECT * FROM payment_refunds WHERE payment_id=? FOR UPDATE", [row.id],
  );
  const key = request?.key ?? "mock:" + outcome;
  const reason = request?.reason ?? "Simulated " + outcome;
  const prior = entries.find((f) => f.request_key === key);
  if (prior) {
    if (request) expect(prior.admin_id === admin && prior.reason === reason && prior.amount === request.amount);
    else expect(row.status === outcome);
    return { id: row.id, status: row.status, refund_id: prior.id };
  }
  expect(o.payment_status === "Paid" && row.status !== "Refunded");
  const total = cents(row.amount);
  const remaining = total - entries.reduce((sum, f) => sum + cents(f.amount), 0n);
  const amount = request ? cents(request.amount) :
    outcome === "Refunded" ? remaining : total / 2n;
  expect(amount > 0n && amount <= remaining);
  const [result] = await c.execute(
    "INSERT INTO payment_refunds(payment_id,order_id,amount,reason,admin_id,request_key) VALUES (?,?,?,?,?,?)",
    [row.id, o.id, usd(amount), reason, admin ?? null, key],
  );
  const status = amount === remaining ? "Refunded" : "Partially Refunded";
  if (row.status !== status) await transition(c, row, status);
  return { id: row.id, status, refund_id: result.insertId };
}
async function act(id, { customer, event, retry, cancel, expire, refund, admin }) {
  check(provider.configured(), "Test payments disabled", 403);
  const [[ref]] = await db.execute(
    "SELECT order_id,customer_id FROM payment_transactions WHERE id=?",
    [id],
  );
  check(
    ref && (!customer || ref.customer_id === customer),
    "Payment not found",
    404,
  );
  return transaction(async (c) => {
    const [[o]] = await c.execute(
      "SELECT *,created_at<=NOW()-INTERVAL 15 MINUTE AS overdue FROM orders WHERE id=? FOR UPDATE",
      [ref.order_id],
    );
    expect(
      o?.is_test &&
        o.payment_method === method &&
        o.customer_id === ref.customer_id,
    );
    const row = await latest(c, o.id);
    expect(
      row.customer_id === o.customer_id &&
        row.amount === o.total &&
        row.is_test &&
        row.currency === "USD" &&
        row.provider === "mock",
    );
    if (retry && row.request_key === retry && row.id !== id) {
      const [[prev]] = await c.execute(
        "SELECT id FROM payment_transactions WHERE order_id=? AND id<? ORDER BY id DESC LIMIT 1",
        [o.id, row.id],
      );
      expect(prev?.id === id);
      return { id: row.id, status: row.status };
    }
    expect(row.id === id);
    if (refund) {
      expect(admin);
      return refundPayment(c, o, row, refund, admin);
    }
    if (event) {
      expect(
        event.order === row.provider_order &&
          event.payment === row.provider_payment &&
          event.amount === row.amount &&
          event.currency === row.currency,
      );
      if (event.status === row.status) return { id, status: row.status };
      if (["Partially Refunded", "Refunded"].includes(event.status))
        return refundPayment(c, o, row, null, admin, event.status);
    }
    expect(
      o.status === "Pending" &&
        o.payment_status === "Unpaid" &&
        active.includes(row.status),
    );
    if (o.overdue) return close(c, row, "Expired");
    expect(!expire);
    if (cancel || event?.status === "Cancelled")
      return close(c, row, "Cancelled");
    if (event?.status === "Expired") return close(c, row, "Expired");
    if (retry) {
      expect(row.status === "Failed");
      const [used] = await c.execute(
        "SELECT id FROM payment_transactions WHERE customer_id=? AND request_key=?",
        [customer, retry],
      );
      expect(!used.length);
      return {
        id: await insert(c, o.id, customer, o.total, retry),
        status: "Pending",
      };
    }
    expect(event && row.status !== "Failed");
    return transition(c, row, event.status);
  }, customer);
}
async function receive(body, signature, admin) {
  const event = provider.verify(body, signature);
  const [[row]] = await db.execute(
    "SELECT id,order_id FROM payment_transactions WHERE provider_payment=?",
    [event.payment],
  );
  const review = (reason) => db.execute(
    "INSERT INTO payment_reviews(payment_id,order_id,event_status,reason) VALUES (?,?,?,?)",
    [row?.id ?? null, row?.order_id ?? null, event.status, reason],
  );
  try {
    check(row, "Unknown payment", 404);
    const result = await act(row.id, { event, admin });
    if (result.status === "Expired" && event.status !== "Expired")
      await review("Notification arrived after reservation expiry");
    return result;
  } catch (error) {
    // Write after rollback so rejected notifications remain visible.
    if (error.status === 409 || error.status === 404)
      await review(row ? "Conflicting state, stale attempt or mismatched payment details" : "Unknown payment");
    throw error;
  }
}
async function sweep() {
  if (!provider.configured()) return;
  const [rows] = await db.execute(
    "SELECT MAX(p.id) id FROM payment_transactions p JOIN orders o ON p.order_id=o.id WHERE o.status='Pending' AND o.payment_status='Unpaid' AND o.payment_method='Online Test' AND o.is_test=1 AND o.created_at<=NOW()-INTERVAL 15 MINUTE GROUP BY p.order_id LIMIT 100",
  );
  for (const row of rows)
    try {
      await act(row.id, { expire: true });
    } catch (e) {
      console.error("Test expiry deferred", e.code || e.status);
    }
}
module.exports = {
  provider,
  method,
  columns,
  insert,
  guardOrder,
  act,
  receive,
  sweep,
};
