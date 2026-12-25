const crypto = require("node:crypto");
const db = require("../config/db");

const production = process.env.NODE_ENV === "production";
const origins = (
  process.env.FRONTEND_ORIGINS ||
  (production
    ? ""
    : "http://localhost:5173,http://localhost:4173,http://127.0.0.1:5173")
)
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
if (
  !origins.length ||
  origins.some(
    (origin) =>
      new URL(origin).origin !== origin ||
      (production && !origin.startsWith("https://")),
  )
) {
  throw new Error(
    "Configure FRONTEND_ORIGINS with exact frontend origins (HTTPS in production).",
  );
}

const prefix = production ? "__Host-" : "";
const sessionName = prefix + "ecom_session";
const csrfName = prefix + "ecom_csrf";
const cookie = {
  httpOnly: true,
  secure: production,
  sameSite: production ? "none" : "lax",
  path: "/",
};
const random = () => crypto.randomBytes(32).toString("hex");
const digest = (token) => crypto.createHash("sha256").update(token).digest();
const csrfSecret = process.env.CSRF_SECRET;

if (production && !/^[a-f0-9]{64}$/i.test(csrfSecret || "")) {
  throw new Error("Configure a secure CSRF_SECRET.");
}

const csrfKey = csrfSecret
  ? Buffer.from(csrfSecret, "hex")
  : crypto.randomBytes(32);

function sessionHash(req) {
  const value = req.cookies[sessionName];
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value)
    ? digest(value)
    : null;
}

// Bind each short-lived challenge to this browser and its current session.
function signature(req, nonce) {
  return crypto
    .createHmac("sha256", csrfKey)
    .update(nonce)
    .update(sessionHash(req) || "anonymous")
    .digest("hex");
}

function issueCsrf(req, res) {
  const nonce = random();
  res.cookie(csrfName, nonce, { ...cookie, maxAge: 10 * 60 * 1000 });
  res.json({ csrfToken: signature(req, nonce) });
}

function checkCsrf(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const nonce = req.cookies[csrfName];
  const token = req.get("X-CSRF-Token") || "";

  // Allow JSON requests
  const isJson = req.is("application/json");

  // Allow multipart only for product and brand image uploads
  const isImageUpload =
    req.method === "POST" &&
    ["/admin/upload/product", "/admin/upload/brand"].includes(req.path) &&
    req.is("multipart/form-data");

  if (
    !origins.includes(req.get("Origin")) ||
    (!isJson && !isImageUpload) ||
    typeof nonce !== "string" ||
    !/^[a-f0-9]{64}$/.test(nonce) ||
    !/^[a-f0-9]{64}$/.test(token) ||
    !crypto.timingSafeEqual(
      Buffer.from(token),
      Buffer.from(signature(req, nonce)),
    )
  ) {
    return res.status(403).json({
      message: "Invalid request. Refresh and try again.",
    });
  }

  next();
}

async function requireAuth(req, res, next) {
  const hash = sessionHash(req);
  const [rows] = hash
    ? await db.execute(
        `SELECT s.id AS sessionId, u.id, u.full_name AS fullName, u.email, u.username, u.role
         FROM user_sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.is_active = 1
         AND (u.role = 'customer' OR (u.role = 'admin'
              AND s.created_at > UTC_TIMESTAMP() - INTERVAL 8 HOUR
              AND s.last_used_at > UTC_TIMESTAMP() - INTERVAL 30 MINUTE))`,
        [hash],
      )
    : [[]];
  if (!rows.length) return res.status(401).json({ message: "Please sign in." });
  const { sessionId, ...user } = rows[0];
  await db.execute(
    "UPDATE user_sessions SET last_used_at = UTC_TIMESTAMP() WHERE id = ?",
    [sessionId],
  );
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin")
    return res.status(403).json({ message: "Admin access required." });
  next();
}

module.exports = {
  origins,
  cookie,
  sessionName,
  csrfName,
  random,
  digest,
  sessionHash,
  issueCsrf,
  checkCsrf,
  requireAuth,
  requireAdmin,
};
