const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const db = require("../config/db");
const fixture = require("./inventoryFixture");
module.exports = async function setup(t) {
  Object.assign(process.env, {
    ENABLE_TEST_PAYMENTS: "true",
    PAYMENT_MODE: "test",
    PAYMENT_PROVIDER: "mock",
    PAYMENT_CURRENCY: "USD",
  });
  const { a, b, admin, addresses, add, origin } = await fixture(t);
  const productId = await add("Mock");
  const time = (d) =>
    new Date(Date.now() + d * 86400000).toISOString().slice(0, 19) + "Z";
  await admin(
    "admin/coupons",
    "POST",
    {
      code: "SAVE10",
      name: "Spring",
      discount_type: "percentage",
      discount_value: 10,
      minimum: 1,
      maximum: 50,
      total_limit: 100,
      customer_limit: 10,
      starts_at: time(-2),
      expires_at: time(2),
      active: true,
    },
    201,
  );
  const base = {
    items: [{ productId, quantity: 1 }],
    shippingId: addresses.get(a),
    billingId: addresses.get(a),
    couponCode: "SAVE10",
  };
  const quote = await a("orders/quote", "POST", base);
  assert.equal(quote.online, true);
  const body = {
    ...base,
    method: "online",
    version: quote.version,
    key: randomUUID(),
  };
  const place = async () =>
    (await a("orders", "POST", { ...body, key: randomUUID() }, 201)).id;
  const history = (id) => "orders/" + id + "/payments";
  const latest = async (id) => (await a(history(id)))[0];
  const simulate = (id, status, expected = 200) =>
    admin("admin/payments/" + id + "/simulate", "POST", { status }, expected);
  const snapshot = async (stock, used) => {
    assert.equal(
      (await db.query("SELECT stock FROM products"))[0][0].stock,
      stock,
    );
    assert.equal(
      (
        await db.query(
          "SELECT * FROM coupon_redemptions WHERE restored_at IS NULL",
        )
      )[0].length,
      used,
    );
  };
  return { a, b, admin, origin, body, place, history, latest, simulate, snapshot };
};
