const router = require("express").Router();
const db = require("../config/db");

const fields = "id, full_name AS fullName, email, created_at AS registeredAt, IF(is_active, 'active', 'inactive') AS status";
const statuses = ["active", "inactive"];
const invalid = res => res.status(400).json({ message: "Invalid customer parameters" });
const missing = res => res.status(404).json({ message: "Customer not found" });

router.param("id", (req, res, next, id) => {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return invalid(res);
  next();
});

router.get("/", async (req, res) => {
  const { search = "", status, page = "1", limit = "10" } = req.query;
  if (Object.keys(req.query).some(k => !["search", "status", "page", "limit"].includes(k)) ||
      typeof search !== "string" || search.length > 254 ||
      (status !== undefined && !statuses.includes(status)) ||
      ![page, limit].every(v => typeof v === "string" && /^[1-9]\d{0,8}$/.test(v)) ||
      Number(limit) > 100) return invalid(res);

  let where = " WHERE role = 'customer'";
  const args = [];
  if (search.trim()) {
    where += " AND (LOCATE(?, full_name) > 0 OR LOCATE(?, email) > 0)";
    args.push(search.trim(), search.trim());
  }
  if (status) {
    where += " AND is_active = ?";
    args.push(Number(status === "active"));
  }
  const [[{ total }]] = await db.execute("SELECT COUNT(*) AS total FROM users" + where, args);
  const [customers] = await db.execute(
    "SELECT " + fields + " FROM users" + where +
      ` ORDER BY id DESC LIMIT ${Number(limit)} OFFSET ${(page - 1) * limit}`,
    args);
  res.json({ customers, total });
});

router.get("/:id", async (req, res) => {
  const [[customer]] = await db.execute(
    "SELECT " + fields + ", phone FROM users WHERE id = ? AND role = 'customer'", [req.params.id]);
  if (!customer) return missing(res);
  const addresses = await require("./checkout").saved(db,customer.id);
  const [[stats]] = await db.execute(
    "SELECT COUNT(*) AS totalOrders, COALESCE(SUM(CASE WHEN is_test=0 AND status<>'Cancelled' AND payment_status='Paid' THEN total ELSE 0 END),0) AS paidSpending FROM orders WHERE customer_id=?",
    [customer.id]);
  res.json({...customer,addresses,...stats});
});

router.patch("/:id/status", async (req, res) => {
  const status = req.body?.status;
  if (!statuses.includes(status) || Object.keys(req.body).length !== 1) return invalid(res);
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [[customer]] = await connection.execute(
      "SELECT id FROM users WHERE id = ? AND role = 'customer' FOR UPDATE", [req.params.id]);
    if (!customer) {
      await connection.rollback();
      return missing(res);
    }
    await connection.execute("UPDATE users SET is_active = ? WHERE id = ?",
      [Number(status === "active"), customer.id]);
    if (status === "inactive") {
      await connection.execute("DELETE FROM user_sessions WHERE user_id = ?", [customer.id]);
    }
    await connection.commit();
    res.json({ status });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

module.exports = router;
