const express = require("express");
const { rateLimit } = require("express-rate-limit");
const db = require("../config/db");
const { check } = require("../inventory");
const { fields, number, enabled } = require("./checkout");
const { provider, columns, act, receive } = require("../payments");
const customer = express.Router(),
  admin = express.Router();
const limit = rateLimit({
  windowMs: 60000,
  limit: 120,
  legacyHeaders: false,
  standardHeaders: true,
  message: { message: "Too many test payment requests" },
});
function local(req, res, next) {
  check(
    provider.configured() &&
      ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        req.socket.remoteAddress,
      ) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(req.hostname),
    "Local test payments disabled",
    403,
  );
  if (req.method === "POST" && req.path !== "/api/payments/webhook")
    check(enabled(req), "Local origin required", 403);
  res.set("Cache-Control", "no-store");
  next();
}
const webhook = [
  local,
  limit,
  express.raw({ type: "application/json", limit: "4kb" }),
  async (req, res) => {
    res.json(await receive(req.body, req.get("X-Mock-Signature")));
  },
];
const history = [
  local,
  limit,
  async (req, res) => {
    fields(req.query, []);
    const id = number(req.params.id);
    const [[order]] = await db.execute(
      "SELECT id FROM orders WHERE id=? AND customer_id=? AND is_test=1",
      [id, req.user.id],
    );
    check(order, "Order not found", 404);
    res.json(
      (
        await db.execute(
          "SELECT " +
            columns +
            " FROM payment_transactions WHERE order_id=? AND customer_id=? ORDER BY id DESC",
          [id, req.user.id],
        )
      )[0],
    );
  },
];
customer.use(local, limit);
admin.use(local, limit);
async function read(id, owner) {
  const [[row]] = await db.execute(
    "SELECT " +
      columns +
      " FROM payment_transactions WHERE id=?" +
      (owner ? " AND customer_id=?" : ""),
    owner ? [id, owner] : [id],
  );
  check(row, "Payment not found", 404);
  return row;
}
customer.get("/:id", async (req, res) => {
  fields(req.query, []);
  res.json(await read(number(req.params.id), req.user.id));
});
// Verification only reads the durable result of signed provider events.
customer.post("/verify", async (req, res) => {
  fields(req.body, ["id"]);
  check(Number.isSafeInteger(req.body.id));
  res.json(await read(number(String(req.body.id)), req.user.id));
});
customer.post("/:id/retry", async (req, res) => {
  fields(req.body, ["key"]);
  const { key } = req.body;
  check(
    typeof key === "string" &&
      /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(key),
  );
  res.json(
    await act(number(req.params.id), { customer: req.user.id, retry: key }),
  );
});
customer.post("/:id/cancel", async (req, res) => {
  fields(req.body, []);
  res.json(
    await act(number(req.params.id), { customer: req.user.id, cancel: true }),
  );
});
admin.get("/", async (req, res) => {
  fields(req.query, ["order", "before"]);
  const order = req.query.order === undefined ? null : number(req.query.order);
  const before =
    req.query.before === undefined ? null : number(req.query.before);
  res.json(
    (
      await db.execute(
        "SELECT " +
          columns +
          ",customer_id FROM payment_transactions WHERE (? IS NULL OR order_id=?) AND (? IS NULL OR id<?) ORDER BY id DESC LIMIT 100",
        [order, order, before, before],
      )
    )[0],
  );
});
admin.get("/summary", async (req, res) => {
  fields(req.query, []);
  res.json(
    (
      await db.execute(
        "SELECT status,COUNT(*) attempts,SUM(amount) test_usd FROM payment_transactions GROUP BY status",
      )
    )[0],
  );
});
admin.get("/reviews", async (req, res) => {
  fields(req.query, ["before"]);
  const before = req.query.before === undefined ? null : number(req.query.before);
  res.json((await db.execute(
    "SELECT * FROM payment_reviews WHERE (? IS NULL OR id<?) ORDER BY id DESC LIMIT 100",
    [before, before],
  ))[0]);
});
admin.get("/:id/refunds", async (req, res) => {
  fields(req.query, []);
  const id = number(req.params.id);
  await read(id);
  res.json((await db.execute(
    "SELECT id,payment_id,order_id,amount,reason,status,admin_id,created_at,completed_at FROM payment_refunds WHERE payment_id=? ORDER BY id DESC",
    [id],
  ))[0]);
});
admin.post("/:id/refunds", async (req, res) => {
  fields(req.body, ["amount", "reason", "key"]);
  const { amount, reason, key } = req.body;
  check(typeof amount === "string" && /^(0|[1-9]\d{0,13})\.\d{2}$/.test(amount) && amount !== "0.00", "Enter a positive USD amount with two decimal places.");
  check(typeof reason === "string" && reason.trim() && reason.length <= 255, "Enter a refund reason.");
  check(typeof key === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(key));
  res.json(await act(number(req.params.id), {
    admin: req.user.id, refund: { amount, reason: reason.trim(), key },
  }));
});
admin.get("/:id", async (req, res) => {
  fields(req.query, []);
  res.json(await read(number(req.params.id)));
});
admin.post("/:id/simulate", async (req, res) => {
  fields(req.body, ["status"]);
  const [[row]] = await db.execute(
    "SELECT * FROM payment_transactions WHERE id=?",
    [number(req.params.id)],
  );
  check(row, "Payment not found", 404);
  const { body, signature } = provider.issue(row, req.body.status);
  res.json(await receive(body, signature, req.user.id));
});
module.exports = { customer, admin, webhook, history };
