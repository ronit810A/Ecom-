const router = require("express").Router();
const db = require("../config/db");
const { check, transaction } = require("../inventory");

function code(value) {
  check(
    typeof value === "string" && /^[a-zA-Z0-9_-]{1,40}$/.test(value.trim()),
    "Enter a valid coupon code.",
  );
  return value.trim().toUpperCase();
}
function amount(value, zero = false) {
  check(
    ["number", "string"].includes(typeof value) &&
      /^\d{1,14}(\.\d{1,2})?$/.test(String(value)) &&
      (zero || Number(value) > 0),
    "Use a positive amount with up to two decimal places.",
  );
  return String(value);
}
function limit(value) {
  if (value == null) return null;
  check(
    Number.isInteger(value) && value >= 1 && value <= 2147483647,
    "Usage limits must be positive integers.",
  );
  return value;
}
function date(value) {
  check(
    typeof value === "string" &&
      /^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString() === value.replace("Z", ".000Z"),
    "Enter valid UTC dates.",
  );
  return value.slice(0, 19).replace("T", " ");
}
const keys = [
  "code",
  "name",
  "description",
  "discount_type",
  "discount_value",
  "minimum",
  "maximum",
  "total_limit",
  "customer_limit",
  "starts_at",
  "expires_at",
  "active",
];
function validate(body) {
  check(
    body && Object.keys(body).every((k) => keys.includes(k)),
    "Invalid coupon fields.",
  );
  const {
    name,
    description = "",
    discount_type,
    discount_value,
    maximum,
    active,
  } = body;
  check(
    typeof name === "string" &&
      name.trim() &&
      name.length <= 100 &&
      typeof description === "string" &&
      description.length <= 500,
    "Enter a name and valid description.",
  );
  check(
    ["fixed", "percentage"].includes(discount_type),
    "Invalid discount type.",
  );
  const value = amount(discount_value);
  check(
    discount_type !== "percentage" || Number(value) <= 100,
    "Percentage cannot exceed 100.",
  );
  const start = date(body.starts_at),
    end = date(body.expires_at);
  check(start < end, "Expiry must follow the start time.");
  check(typeof active === "boolean", "Choose active or inactive.");
  return [
    code(body.code),
    name.trim(),
    description.trim(),
    discount_type,
    value,
    amount(body.minimum === undefined ? 0 : body.minimum, true),
    maximum == null ? null : amount(maximum),
    limit(body.total_limit),
    limit(body.customer_limit),
    start,
    end,
    active,
  ];
}
function integer(value) {
  check(
    typeof value === "string" &&
      /^[1-9]\d{0,9}$/.test(value) &&
      +value <= 4294967295,
    "Invalid ID or page.",
  );
  return +value;
}

const statuses = [
  "Inactive",
  "Scheduled",
  "Expired",
  "Usage Limit Reached",
  "Active",
];
const view =
  "SELECT c.id,c.code,c.name,c.description,c.discount_type,c.discount_value,c.minimum,c.maximum,c.total_limit,c.customer_limit,c.active," +
  "DATE_FORMAT(c.starts_at,'%Y-%m-%dT%H:%i:%sZ') AS starts_at,DATE_FORMAT(c.expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expires_at," +
  "COALESCE(r.used,0) AS used, CASE WHEN c.active=0 THEN 'Inactive' WHEN c.starts_at>UTC_TIMESTAMP() THEN 'Scheduled' " +
  "WHEN c.expires_at<=UTC_TIMESTAMP() THEN 'Expired' WHEN r.used>=c.total_limit THEN 'Usage Limit Reached' ELSE 'Active' END AS status " +
  "FROM coupons c LEFT JOIN (SELECT coupon_id,COUNT(*) AS used FROM coupon_redemptions WHERE restored_at IS NULL GROUP BY coupon_id) r ON r.coupon_id=c.id";
router.get("/", async (req, res) => {
  const {
    search = "",
    status,
    type,
    page = "1",
    limit: perPage = "10",
  } = req.query;
  const size = integer(perPage),
    offset = (integer(page) - 1) * size;
  check(
    size <= 100 &&
      typeof search === "string" &&
      search.length <= 100 &&
      Object.keys(req.query).every((k) =>
        ["page", "limit", "search", "type", "status"].includes(k),
      ),
    "Invalid search.",
  );
  let where =
    " FROM (" + view + ") v WHERE (LOCATE(?,code)>0 OR LOCATE(?,name)>0)";
  const args = [search.trim(), search.trim()];
  if (status !== undefined) {
    check(statuses.includes(status), "Invalid status.");
    where += " AND status=?";
    args.push(status);
  }
  if (type !== undefined) {
    check(["fixed", "percentage"].includes(type), "Invalid type.");
    where += " AND discount_type=?";
    args.push(type);
  }
  const [[{ total }]] = await db.execute(
    "SELECT COUNT(*) AS total" + where,
    args,
  );
  const [rows] = await db.execute(
    "SELECT *" + where + " ORDER BY id DESC LIMIT ? OFFSET ?",
    [...args, size, offset],
  );
  res.json({ total, coupons: rows });
});
router.get("/:id", async (req, res) => {
  const [[row]] = await db.execute(view + " WHERE c.id=?", [
    integer(req.params.id),
  ]);
  check(row, "Coupon not found.", 404);
  res.json(row);
});
async function lock(conn, id) {
  const [[row]] = await conn.execute(
    "SELECT id FROM coupons WHERE id=? FOR UPDATE",
    [id],
  );
  check(row, "Coupon not found.", 404);
}
router.post("/", async (req, res) => {
  const values = validate(req.body);
  const [result] = await db.execute(
    "INSERT INTO coupons (" +
      keys.join(",") +
      ") VALUES (" +
      keys.map(() => "?").join(",") +
      ")",
    values,
  );
  res.status(201).json({ id: result.insertId });
});
router.put("/:id", async (req, res) => {
  const id = integer(req.params.id);
  const values = validate(req.body);
  await transaction(async (conn) => {
    await lock(conn, id);
    const [[counts]] = await conn.execute(
      "SELECT COALESCE(SUM(n),0) AS used,COALESCE(MAX(n),0) AS highest FROM (SELECT COUNT(*) AS n FROM coupon_redemptions WHERE coupon_id=? AND restored_at IS NULL GROUP BY customer_id) usage_by_customer",
      [id],
    );
    check(
      (req.body.total_limit == null ||
        req.body.total_limit >= Number(counts.used)) &&
        (req.body.customer_limit == null ||
          req.body.customer_limit >= Number(counts.highest)),
      "Usage limits cannot be lower than existing redemptions.",
      409,
    );
    await conn.execute(
      "UPDATE coupons SET " +
        keys.map((k) => k + "=?").join(",") +
        ",revision=revision+1 WHERE id=?",
      [...values, id],
    );
  });
  res.json({ id });
});
router.patch("/:id/status", async (req, res) => {
  const id = integer(req.params.id);
  check(
    typeof req.body?.active === "boolean" && Object.keys(req.body).length === 1,
    "Choose active or inactive.",
  );
  const [result] = await db.execute(
    "UPDATE coupons SET active=?,revision=revision+1 WHERE id=?",
    [req.body.active, id],
  );
  check(result.affectedRows, "Coupon not found.", 404);
  res.json({ id });
});
router.delete("/:id", async (req, res) => {
  const id = integer(req.params.id);
  await transaction(async (conn) => {
    await lock(conn, id);
    const [history] = await conn.execute(
      "SELECT order_id FROM coupon_redemptions WHERE coupon_id=? LIMIT 1",
      [id],
    );
    check(
      !history.length,
      "This coupon has order history. Deactivate it instead.",
      409,
    );
    await conn.execute("DELETE FROM coupons WHERE id=?", [id]);
  });
  res.status(204).end();
});
router.use((err, req, res, next) => {
  if (err.code === "ER_DUP_ENTRY")
    return res.status(409).json({ message: "Coupon code already exists." });
  if (err.code === "ER_ROW_IS_REFERENCED_2")
    return res
      .status(409)
      .json({
        message: "This coupon has order history. Deactivate it instead.",
      });
  next(err);
});

async function lookup(conn, value, placing) {
  if (value === undefined) return null;
  const [[row]] = await conn.execute(
    "SELECT id,code,discount_type,discount_value,minimum,maximum,total_limit,customer_limit,revision,active FROM coupons WHERE code=?" +
      (placing ? " FOR UPDATE" : ""),
    [code(value)],
  );
  check(row, "Coupon not found.", 422);
  return row;
}
const cents = (decimal) => BigInt(decimal.replace(".", ""));
async function discountFor(conn, c, owner, subtotal, placing) {
  if (!c) return 0n;
  check(c.active, "Coupon is inactive.", 422);
  // Recheck the clock after waiting for product locks.
  const [[dates]] = await conn.execute(
    "SELECT starts_at<=UTC_TIMESTAMP() AS started, expires_at<=UTC_TIMESTAMP() AS expired FROM coupons WHERE id=?" +
      (placing ? " FOR UPDATE" : ""),
    [c.id],
  );
  check(dates.started, "Coupon has not started yet.", 422);
  check(!dates.expired, "Coupon has expired.", 422);
  check(
    subtotal >= cents(c.minimum),
    "Minimum merchandise subtotal is $" + c.minimum + ".",
    422,
  );
  // The coupon row serializes all changes. Use a current read after waiting
  // for that lock, even when the idempotency query opened an earlier snapshot.
  const [[counts]] = await conn.execute(
    "SELECT COUNT(*) AS used,COUNT(IF(customer_id=?,1,NULL)) AS personal FROM coupon_redemptions WHERE coupon_id=? AND restored_at IS NULL" +
      (placing ? " FOR UPDATE" : ""),
    [owner, c.id],
  );
  check(
    c.total_limit == null || counts.used < c.total_limit,
    "Coupon usage limit reached.",
    422,
  );
  check(
    c.customer_limit == null || counts.personal < c.customer_limit,
    "Your coupon usage limit has been reached.",
    422,
  );
  const value = cents(c.discount_value);
  let amount =
    c.discount_type === "fixed" ? value : (subtotal * value + 5000n) / 10000n;
  if (c.maximum != null && amount > cents(c.maximum)) amount = cents(c.maximum);
  check(amount > 0n, "Coupon discount is below one cent.", 422);
  return amount > subtotal ? subtotal : amount;
}
async function redeem(conn, c, owner, order, amount) {
  if (c)
    await conn.execute(
      "INSERT INTO coupon_redemptions (order_id,coupon_id,customer_id,code,discount_type,discount_value,amount) VALUES (?,?,?,?,?,?,?)",
      [order, c.id, owner, c.code, c.discount_type, c.discount_value, amount],
    );
}
async function restore(conn, order) {
  // The coupon ID is immutable. Take the coupon lock before updating its
  // redemption, but confirm a snapshot miss against the locked order.
  const sql = "SELECT coupon_id FROM coupon_redemptions WHERE order_id=?";
  const [[snapshot]] = await conn.execute(sql, [order]);
  const entry = snapshot || (await conn.execute(sql + " FOR UPDATE", [order]))[0][0];
  if (!entry) return;
  await lock(conn, entry.coupon_id);
  const [result] = await conn.execute(
    "UPDATE coupon_redemptions SET restored_at=CURRENT_TIMESTAMP(6) WHERE order_id=? AND restored_at IS NULL",
    [order],
  );
  check(result.affectedRows === 1, "Cannot reconcile coupon usage.", 409);
}
module.exports = { view, router, code, lookup, discountFor, redeem, restore };
