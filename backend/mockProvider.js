const {
  randomBytes,
  randomUUID,
  createHmac,
  timingSafeEqual,
} = require("node:crypto");
const { check } = require("./inventory");
const key = randomBytes(32);
const mac = (body) => createHmac("sha256", key).update(body).digest();
function configured() {
  const e = process.env;
  return (
    !e.VERCEL &&
    ["localhost", "127.0.0.1", "::1"].includes(e.DB_HOST) &&
    ["development", "test"].includes(e.NODE_ENV) &&
    e.ENABLE_TEST_ORDERS === "true" &&
    e.ENABLE_TEST_PAYMENTS === "true" &&
    (e.PAYMENT_PROVIDER ?? "mock") === "mock" &&
    e.PAYMENT_MODE === "test" &&
    e.PAYMENT_CURRENCY === "USD"
  );
}
function references() {
  return ["mock_o_" + randomUUID(), "mock_p_" + randomUUID()];
}
function issue(row, status) {
  const body = Buffer.from(
    JSON.stringify({
      order: row.provider_order,
      payment: row.provider_payment,
      amount: row.amount,
      currency: row.currency,
      status,
    }),
  );
  return { body, signature: mac(body).toString("hex") };
}
function verify(body, signature) {
  check(
    Buffer.isBuffer(body) &&
      typeof signature === "string" &&
      /^[a-f0-9]{64}$/.test(signature) &&
      timingSafeEqual(mac(body), Buffer.from(signature, "hex")),
    "Invalid test signature",
    401,
  );
  let event;
  try {
    event = JSON.parse(body.toString());
  } catch {
    check(false);
  }
  check(
    event &&
      typeof event.payment === "string" &&
      [
        "Processing",
        "Paid",
        "Failed",
        "Cancelled",
        "Expired",
        "Partially Refunded",
        "Refunded",
      ].includes(event.status),
  );
  return event;
}
module.exports = { configured, references, issue, verify };
