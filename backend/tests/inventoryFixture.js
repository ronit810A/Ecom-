const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const db = require("../config/db");
const createAdmin = require("../scripts/create-admin");
const client = require("./apiClient");

// Real InnoDB tables shared by multiple pool connections. Prefix only this
// run's table identifiers, including foreign key targets. Never copy live rows.
async function fixtures(t) {
  const names = [
    "users",
    "user_sessions",
    "customer_addresses",
    "categories",
    "brands",
    "products",
    "orders",
    "order_items",
    "inventory_movements",
    "coupons",
    "coupon_redemptions",
    "payment_transactions",
    "payment_refunds",
    "payment_reviews",
  ];
  const prefix = "inv_" + randomBytes(8).toString("hex") + "_";
  const created = [];
  const connection = await db.getConnection();
  const acquire = db.getConnection.bind(db);
  t.after(async () => {
    try {
      for (const table of created.reverse()) {
        assert.ok(
          table.startsWith(prefix) &&
            names.includes(table.slice(prefix.length)),
        );
        await connection.query("DROP TABLE ??", [table]);
      }
      const [remaining] = await connection.execute(
        "SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE() AND LEFT(table_name,?)=?",
        [prefix.length, prefix],
      );
      assert.equal(remaining.length, 0);
    } finally {
      connection.release();
      await db.end();
    }
  });
  for (const name of names) {
    const [[definition]] = await connection.query("SHOW CREATE TABLE ??", [
      name,
    ]);
    const ddl = definition["Create Table"]
      .replace(
        /(CREATE TABLE |REFERENCES )\x60(\w+)\x60/g,
        (_, keyword, target) => {
          assert.ok(names.includes(target));
          return keyword + prefix + target;
        },
      )
      .replace(/CONSTRAINT \x60\w+\x60 /g, "")
      .replace(/ AUTO_INCREMENT=\d+/, "");
    assert.ok(
      ddl.startsWith("CREATE TABLE " + prefix + name + " (") &&
        ddl.includes("ENGINE=InnoDB"),
    );
    await connection.query(ddl);
    created.push(prefix + name);
  }
  const pattern = new RegExp("\\b(" + names.join("|") + ")\\b", "g");
  function scoped(sql) {
    const result = sql.replace(pattern, (name) => prefix + name);
    if (/^\s*(INSERT|DELETE|UPDATE|ALTER)/i.test(sql)) {
      assert.ok(
        result
          .match(
            /^\s*(INSERT INTO|DELETE FROM|UPDATE|ALTER TABLE)\s+(\w+)/i,
          )?.[2]
          ?.startsWith(prefix),
      );
    }
    return result;
  }
  for (const method of ["query", "execute"]) {
    const original = db[method].bind(db);
    t.mock.method(db, method, (sql, args) => original(scoped(sql), args));
  }
  t.mock.method(
    db,
    "getConnection",
    async () =>
      new Proxy(await acquire(), {
        get(target, key) {
          if (key === "execute" || key === "query")
            return (sql, args) => target[key](scoped(sql), args);
          return typeof target[key] === "function"
            ? target[key].bind(target)
            : target[key];
        },
      }),
  );
}

module.exports = async function inventoryFixture(t) {
  await fixtures(t);
  process.env.NODE_ENV = "development";
  process.env.ENABLE_TEST_ORDERS = "true";
  process.env.FRONTEND_ORIGINS = "http://127.0.0.1:5173";
  const express = require("express");
  const app = express();
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  process.env.FRONTEND_ORIGINS = origin;
  app.use(require("../server"));
  const admin = client(origin),
    a = client(origin),
    b = client(origin);
  const password = randomBytes(24).toString("hex");
  const account = (username) => ({
    username,
    password,
    confirmPassword: password,
    email: username + "@example.org",
    fullName: "Inventory Tester",
    consent: true,
  });
  await createAdmin(account("manager"));
  await admin("auth/admin/login", "POST", { identifier: "manager", password });
  const addresses = new Map();
  for (const [send, username] of [
    [a, "alice"],
    [b, "bobby"],
  ]) {
    await send("auth/register", "POST", account(username), 201);
    await send("auth/login", "POST", { identifier: username, password });
    const [saved] = await send(
      "addresses",
      "POST",
      {
        fullName: "Customer",
        phone: "1234567890",
        line1: "Example",
        city: "London",
        state: "London",
        postalCode: "SW1A",
        country: "United Kingdom",
      },
      201,
    );
    addresses.set(send, saved.id);
  }
  await admin("admin/categories", "POST", { name: "Accessories" }, 201);
  await admin("admin/brands", "POST", { name: "Studio" }, 201);
  const add = async (name) =>
    (
      await admin(
        "admin/products",
        "POST",
        {
          name,
          category: "Accessories",
          brand: "Studio",
          price: 12,
          stock: 10,
        },
        201,
      )
    ).id;
  return { a, b, admin, addresses, add, origin };
};

module.exports.fixtures = fixtures;
