const express = require("express");
const cors = require("cors");
const path = require("path");

const db = require("./config/db");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const brandRoutes = require("./routes/brandRoutes");
const adminCategoryRoutes = require("./routes/adminCategoryRoutes");
const adminBrandRoutes = require("./routes/adminBrandRoutes");

const adminProductRoutes = require("./routes/adminProductRoutes");
const adminUploadRoutes = require("./routes/adminUploadRoutes");

const app = express();

const {
  origins,
  checkCsrf,
  requireAuth,
  requireAdmin,
} = require("./auth/security");
app.use(
  cors({
    origin: origins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  }),
);
app.use(require("cookie-parser")());
app.use(express.json({ limit: "16kb" }));

// Serve Uploaded Product Images
app.use(
  "/uploads/products",
  express.static(path.join(__dirname, "uploads", "products"), {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);

// Brand Logo Static Files
app.use(
  "/uploads/brands",
  express.static(path.join(__dirname, "uploads", "brands"), {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);

app.use("/api", checkCsrf);
app.use(["/api/auth", "/api/admin", "/api/addresses", "/api/orders"], (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/auth", require("./routes/auth"));
const { addresses, orders, adminOrders, customerOnly } = require("./routes/checkout");
app.use("/api/addresses", requireAuth, customerOnly, addresses);
app.use("/api/orders", requireAuth, customerOnly, orders);
app.use("/api/admin", requireAuth, requireAdmin);
app.use("/api/admin/orders", adminOrders);
app.get("/api/admin/me", (req, res) => res.json({ user: req.user }));

app.use("/api/admin/products", adminProductRoutes);
app.use("/api/admin/categories", adminCategoryRoutes);
app.use("/api/admin/customers", require("./routes/adminCustomerRoutes"));
app.use("/api/admin/brands", adminBrandRoutes);

app.use("/api/admin/upload", adminUploadRoutes);
// Products API
app.use("/api/products", productRoutes);
// Categories API
app.use("/api/categories", categoryRoutes);
app.use("/api/brands", brandRoutes);

// Home Route
app.get("/", (req, res) => {
  res.send("Backend is running");
});

// Database Test
app.get("/test-db", async (req, res) => {
  const [rows] = await db.query("SELECT DATABASE() AS db");
  res.json({
    message: "Database connected successfully",
    database: rows[0].db,
  });
});

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 413)
    return res.status(413).json({ message: "Request too large" });
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON" });
  }
  const unavailable =
    [
      "ECONNREFUSED",
      "ECONNRESET",
      "ETIMEDOUT",
      "ENOTFOUND",
      "PROTOCOL_CONNECTION_LOST",
      "ER_CON_COUNT_ERROR",
    ].includes(err.code) || err.message === "Queue limit reached.";
  console.error("Request failed", req.method, req.path, err.code || err.name);
  res.status(unavailable ? 503 : 500).json({
    message: unavailable
      ? "Database unavailable. Please retry."
      : "Internal server error",
  });
});

if (require.main === module) {
  app.listen(process.env.PORT || 5000);
  setInterval(() => {
    db.execute(
      "DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP() LIMIT 1000",
    ).catch((error) => console.error("Session cleanup failed", error.code));
  }, 3600000).unref();
}

module.exports = app;
