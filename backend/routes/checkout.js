const express = require("express");
const payments = require("../payments");
const coupons = require("./coupons");
const { createHash, randomUUID } = require("node:crypto");
const db = require("../config/db");
const addresses = express.Router();
const orders = express.Router();
const adminOrders = express.Router();

const { check, transaction, move, releaseInventory } = require("../inventory");
function fields(body, keys) {
  check(
    body &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      Object.keys(body).every((key) => keys.includes(key)),
  );
}
function string(value, max, optional = false) {
  check(
    typeof value === "string" &&
      value.length <= max &&
      (optional || value.trim()) &&
      !/\p{Cc}/u.test(value.replace(/[\r\n]/g, "")),
  );
  return value.trim();
}
const validId = (id) => Number.isSafeInteger(id) && id > 0 && id <= 4294967295;
function number(value) {
  check(
    typeof value === "string" && /^[1-9]\d*$/.test(value) && validId(+value),
  );
  return Number(value);
}
function customerOnly(req, res, next) {
  if (req.user.role !== "customer")
    return res.status(403).json({ message: "Customer account required" });
  next();
}
const addressFields = {
  fullName: 100,
  phone: 24,
  line1: 150,
  line2: 150,
  city: 80,
  state: 80,
  postalCode: 20,
  country: 80,
};
function address(body) {
  fields(body, Object.keys(addressFields));
  const data = {};
  for (const [key, max] of Object.entries(addressFields)) {
    check(
      typeof body[key] !== "string" || !/[\r\n]/.test(body[key]),
      "Use one line per address field",
    );
    data[key] = string(
      key === "line2" ? (body[key] ?? "") : body[key],
      max,
      key === "line2",
    );
  }
  check(
    /^\+?[\d ()-]+$/.test(data.phone) &&
      /^\d{7,15}$/.test(data.phone.replace(/\D/g, "")),
    "Enter a valid phone number",
  );
  check(
    /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u.test(data.postalCode),
    "Enter a valid postal code",
  );
  return data;
}
async function saved(conn, owner, locking = false) {
  const [rows] = await conn.execute(
    "SELECT id,address,is_default FROM customer_addresses WHERE customer_id=? ORDER BY is_default DESC,id" +
      (locking ? " FOR UPDATE" : ""),
    [owner],
  );
  return rows;
}
addresses.get("/", async (req, res) => res.json(await saved(db, req.user.id)));
async function changeAddress(req, res) {
  const owner = req.user.id;
  const method = req.method;
  const id = method === "POST" ? null : number(req.params.id);
  const rows = await transaction(async (conn) => {
    const all = await saved(conn, owner, true);
    const current = all.find((row) => row.id === id);
    if (id) check(current, "Address not found", 404);
    if (method === "DELETE") {
      await conn.execute(
        "DELETE FROM customer_addresses WHERE customer_id=? AND id=?",
        [owner, id],
      );
      if (current.is_default && all.length > 1) {
        await conn.execute(
          "UPDATE customer_addresses SET is_default=1 WHERE customer_id=? AND id=?",
          [owner, all[1].id],
        );
      }
    } else {
      const makeDefault =
        method === "PATCH" || !all.length || current?.is_default;
      if (method === "PATCH") fields(req.body, []);
      const data = method === "PATCH" ? current.address : address(req.body);
      if (method === "PATCH")
        await conn.execute(
          "UPDATE customer_addresses SET is_default=0 WHERE customer_id=? AND is_default=1",
          [owner],
        );
      if (id)
        await conn.execute(
          "UPDATE customer_addresses SET address=?,is_default=? WHERE customer_id=? AND id=?",
          [JSON.stringify(data), Number(!!makeDefault), owner, id],
        );
      else
        await conn.execute(
          "INSERT INTO customer_addresses (address,is_default,customer_id) VALUES (?,?,?)",
          [JSON.stringify(data), Number(!!makeDefault), owner],
        );
    }
    return saved(conn, owner, true);
  }, owner);
  res.status(id ? 200 : 201).json(rows);
}
addresses.post("/", changeAddress);
addresses.put("/:id", changeAddress);
addresses.patch("/:id/default", changeAddress);
addresses.delete("/:id", changeAddress);

function liveCod() {
  const e = process.env;
  return e.VERCEL === "1" && e.VERCEL_ENV === "production" &&
    e.NODE_ENV === "production" && e.ENABLE_LIVE_COD === "true" &&
    e.DB_NAME === "ecom" && /\.tidbcloud\.com$/i.test(e.DB_HOST || "") &&
    e.ENABLE_TEST_ORDERS !== "true" && e.ENABLE_TEST_PAYMENTS !== "true";
}
function enabled(req) {
  return (
    !process.env.VERCEL &&
    ["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST) &&
    ["development", "test"].includes(process.env.NODE_ENV) &&
    process.env.ENABLE_TEST_ORDERS === "true" &&
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
      req.socket.remoteAddress,
    ) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(req.hostname) &&
    /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(
      req.get("Origin") || "",
    )
  );
}
const digest = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
function cart(items) {
  check(
    Array.isArray(items) && items.length && items.length <= 100,
    "Invalid cart",
  );
  const counts = new Map();
  for (const item of items) {
    fields(item, ["productId", "quantity"]);
    const { productId, quantity } = item;
    check(
      validId(productId) && validId(quantity),
      "Invalid product or quantity",
    );
    const count = (counts.get(productId) || 0) + quantity;
    check(count <= 9999, "Quantity too large");
    counts.set(productId, count);
  }
  return [...counts].sort(([a], [b]) => a - b);
}
const money = (cents) =>
  cents / 100n + "." + String(cents % 100n).padStart(2, "0");
async function quote(conn, owner, body, items, placing = false) {
  let shippingAddress, billingAddress;
  if (!placing && body.country !== undefined) {
    check(
      body.shippingId === undefined &&
        body.billingId === undefined &&
        body.couponCode !== undefined,
      "Invalid cart preview.",
    );
    shippingAddress = { country: string(body.country, 80) };
  } else {
    check(
      validId(body.shippingId) && validId(body.billingId),
      "Choose shipping and billing addresses",
    );
    const book = await saved(conn, owner, placing);
    shippingAddress = book.find((a) => a.id === body.shippingId)?.address;
    billingAddress = book.find((a) => a.id === body.billingId)?.address;
    check(shippingAddress && billingAddress, "Address not found", 404);
    shippingAddress = address(shippingAddress);
    billingAddress = address(billingAddress);
  }
  const coupon = await coupons.lookup(conn, body.couponCode, placing);
  const [products] = await conn.execute(
    "SELECT id,name,image,price,stock FROM products FORCE INDEX (PRIMARY) WHERE id IN (" +
      items.map(() => "?").join(",") +
      ") ORDER BY id" +
      (placing ? " FOR UPDATE" : ""),
    items.map(([id]) => id),
  );
  let subtotal = 0n;
  const lines = items.map(([id, quantity]) => {
    const p = products.find((row) => row.id === id);
    check(
      p && p.stock >= quantity && p.price != null && Number(p.price) > 0,
      "Product unavailable or insufficient stock",
      409,
    );
    const [whole, fraction = ""] = String(p.price).split(".");
    const cents =
      (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))) *
      BigInt(quantity);
    subtotal += cents;
    return {
      id,
      name: p.name,
      image: p.image,
      unit_price: p.price,
      quantity,
      line_total: money(cents),
    };
  });
  const discount = await coupons.discountFor(
    conn,
    coupon,
    owner,
    subtotal,
    placing,
  );
  const discounted = subtotal - discount;
  const shipping =
    shippingAddress.country.toLowerCase() === "united kingdom"
      ? 0n
      : (discounted + 10n) / 20n;
  check(subtotal + shipping < 10000000000000000n, "Cart total too large");
  const result = {
    shippingAddress,
    billingAddress,
    lines,
    subtotal: money(subtotal),
    shipping: money(shipping),
    discount: money(discount),
    couponCode: coupon?.code ?? null,
    total: money(discounted + shipping),
  };
  const version = digest([result, coupon?.id, coupon?.revision]);
  if (placing) result.coupon = coupon;
  if (placing) result.products = products;
  return { ...result, version };
}
const quoteFields = ["items", "shippingId", "billingId", "couponCode"];
orders.post("/quote", async (req, res) => {
  fields(req.body, [...quoteFields, "country"]);
  const items = cart(req.body.items);
  const result = await transaction((conn) =>
    quote(conn, req.user.id, req.body, items),
  );
  const live = liveCod();
  // Older clients label every submission as a test. Keep their button disabled.
  res.json({ ...result, liveCod: live, enabled: enabled(req), online: enabled(req) && payments.provider.configured() });
});
orders.post("/", async (req, res) => {
  const live = liveCod();
  check(live || enabled(req), "Order placement is disabled", 403);
  fields(req.body, [...quoteFields, "key", "notes", "version", "method", "liveCod"]);
  check(live ? req.body.liveCod === true && req.body.method === "cod"
    : req.body.liveCod === undefined, "Refresh checkout to confirm the order type.", 403);
  const online = req.body.method === "online";
  check(online || req.body.method === undefined || req.body.method === "cod");
  if (online) check(payments.provider.configured(), "Test payments disabled", 403);
  const { key, version, shippingId, billingId } = req.body;
  check(
    typeof key === "string" &&
      /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/.test(key),
  );
  check(typeof version === "string" && /^[a-f\d]{64}$/.test(version));
  const notes = string(req.body.notes ?? "", 500, true);
  const owner = req.user.id;
  const items = cart(req.body.items);
  const identity = [items, shippingId, billingId, notes, version];
  if (live) identity.push({ liveCod: true });
  if (req.body.couponCode !== undefined)
    identity.push(coupons.code(req.body.couponCode));
  if (online) identity.push({method:"online"});
  const hash = digest(identity);
  const submit = async (conn) => {
    const [[prior]] = await conn.execute(
      "SELECT id,request_hash FROM orders WHERE customer_id=? AND request_key=? FOR UPDATE",
      [owner, key],
    );
    if (prior) {
      check(
        prior.request_hash === hash,
        "This checkout key was already used",
        409,
      );
      return { id: prior.id, replayed: true };
    }
    const q = await quote(conn, owner, req.body, items, true);
    check(
      version === q.version,
      "Checkout details changed. Refresh the order review.",
      409,
    );
    const [order] = await conn.execute(
      "INSERT INTO orders (order_number,customer_id,request_key,request_hash,subtotal,shipping,discount,total,shipping_address,billing_address,notes,is_test) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
      [
        "EC-" + randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase(),
        owner,
        key,
        hash,
        q.subtotal,
        q.shipping,
        q.discount,
        q.total,
        JSON.stringify(q.shippingAddress),
        JSON.stringify(q.billingAddress),
        notes,
        live ? 0 : 1,
      ],
    );
    for (const line of q.lines) {
      const product = q.products.find((row) => row.id === line.id);
      await move(
        conn,
        owner,
        product,
        product.stock - line.quantity,
        "deduct",
        order.insertId,
      );
      await conn.execute(
        "INSERT INTO order_items (order_id,product_id,name,image,unit_price,quantity,line_total) VALUES (?,?,?,?,?,?,?)",
        [
          order.insertId,
          line.id,
          line.name,
          line.image,
          line.unit_price,
          line.quantity,
          line.line_total,
        ],
      );
    }
    await coupons.redeem(conn, q.coupon, owner, order.insertId, q.discount);
    if (online) {
      await conn.execute("UPDATE orders SET payment_method=? WHERE id=?", [payments.method,order.insertId]);
      await payments.insert(conn,order.insertId,owner,q.total,key);
    }
    return { id: order.insertId };
  };
  // Concurrent missing-key locks can deadlock with a coupon or stock lock.
  // Retry only a database-declared deadlock, once, with the same request key.
  const result = await transaction(submit, owner).catch((error) => {
    if (error.code !== "ER_LOCK_DEADLOCK") throw error;
    return transaction(submit, owner);
  });
  res.status(result.replayed ? 200 : 201).json(result);
});
const transitions = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};
const columns =
  "o.id,o.order_number,o.created_at,o.updated_at,o.subtotal,o.shipping,o.discount,r.code AS couponCode,o.total,o.payment_method,o.payment_status,o.status,o.is_test,u.full_name";
const from =
  " FROM orders o JOIN users u ON u.id=o.customer_id LEFT JOIN coupon_redemptions r ON r.order_id=o.id";
function list(admin) {
  return async (req, res) => {
    const query = req.query;
    fields(
      query,
      admin
        ? ["page", "limit", "search", "status", "payment", "customer"]
        : ["page", "limit"],
    );
    const page = number(query.page ?? "1");
    const limit = number(query.limit ?? "10");
    check(limit <= 100);
    const args = [];
    let where = " WHERE 1=1";
    if (!admin || query.customer !== undefined) {
      where += " AND o.customer_id=?";
      args.push(admin ? number(query.customer) : req.user.id);
    }
    if (query.search !== undefined) {
      const term = string(query.search, 254, true).replace(/^#/, "");
      where +=
        " AND (LOCATE(?,o.order_number) OR LOCATE(?,u.full_name) OR LOCATE(?,u.email))";
      args.push(term, term, term);
    }
    if (query.status !== undefined) {
      check(
        typeof query.status === "string" &&
          Object.hasOwn(transitions, query.status),
      );
      where += " AND o.status=?";
      args.push(query.status);
    }
    if (query.payment !== undefined) {
      check(["Paid", "Unpaid", "Refunded"].includes(query.payment));
      where += " AND o.payment_status=?";
      args.push(query.payment);
    }
    const [[{ total }]] = await db.execute(
      "SELECT COUNT(*) AS total" + from + where,
      args,
    );
    // mysql2 binds JS numbers as doubles, which TiDB can reject in LIMIT.
    // Both values come from bounded positive integers parsed by number().
    const offset = (page - 1) * limit;
    const [rows] = await db.execute(
      "SELECT " +
        columns +
        from +
        where +
        ` ORDER BY o.id DESC LIMIT ${limit} OFFSET ${offset}`,
      args,
    );
    res.json({ orders: rows, total });
  };
}
function detail(admin) {
  return async (req, res) => {
    const args = [number(req.params.id)];
    if (!admin) args.push(req.user.id);
    const [[order]] = await db.execute(
      "SELECT " +
        columns +
        ",o.tax,o.shipping_address,o.billing_address,o.notes,u.email,u.phone,u.id AS customer_id" +
        from +
        " WHERE o.id=?" +
        (admin ? "" : " AND o.customer_id=?"),
      args,
    );
    check(order, "Order not found", 404);
    const [lines] = await db.execute(
      "SELECT id,product_id,name,image,unit_price,quantity,line_total FROM order_items WHERE order_id=? ORDER BY id",
      [order.id],
    );
    res.json({ ...order, lines, next: admin ? transitions[order.status] : [] });
  };
}
orders.get("/", list(false));
orders.get("/:id", detail(false));
adminOrders.get("/", list(true));
adminOrders.get("/summary", async (req, res) => {
  const days = number(req.query.days ?? "30");
  check([7, 30].includes(days));
  res.json(await require("../analytics").orderGroups(db,null,days));
});
adminOrders.get("/:id", detail(true));
adminOrders.patch("/:id/status", async (req, res) => {
  const live = liveCod();
  check(live || enabled(req), "Order management is disabled", 403);
  const id = number(req.params.id);
  fields(req.body, ["status"]);
  const { status } = req.body;
  check(
    typeof status === "string" && Object.hasOwn(transitions, status),
    "Invalid status",
  );
  await transaction(async (conn) => {
    const [[order]] = await conn.execute(
      "SELECT status,is_test,payment_method,payment_status FROM orders WHERE id=? FOR UPDATE",
      [id],
    );
    check(order, "Order not found", 404);
    check(
      transitions[order.status].includes(status),
      "Invalid order status transition",
      409,
    );
    // Status changes never initiate payment or fulfillment.
    check(live ? order.is_test === 0 && order.payment_method === "Cash on Delivery"
      : order.is_test === 1, "Order management is disabled for this order", 403);
    await payments.guardOrder(conn, id, order, status);
    if (status === "Cancelled") await coupons.restore(conn, id);
    if (status === "Cancelled" || status === "Shipped") {
      await releaseInventory(conn, id, req.user.id, status === "Cancelled");
    }
    await conn.execute("UPDATE orders SET status=? WHERE id=?", [status, id]);
  });
  res.json({ status });
});

module.exports = { fields, number, enabled, liveCod, addresses, orders, adminOrders, customerOnly, saved };
