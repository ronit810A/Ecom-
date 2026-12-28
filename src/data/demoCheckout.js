// Vite replaces these flags at build time. No server permissions depend on them.
const override = import.meta.env?.VITE_DEMO_CHECKOUT;
export const demoMode = override === "true" ||
  (import.meta.env?.PROD && override !== "false");

const money = (cents) => (cents / 100).toFixed(2);
export function demoQuote(items, code = "") {
  if (code && code !== "DEMO10") return { error: "Use DEMO10 for 10% off this simulation." };
  const subtotal = items.reduce((sum, item) => sum + item.cents, 0);
  if (!items.length || items.some(({ cents }) => !Number.isSafeInteger(cents) || cents < 0)
      || !Number.isSafeInteger(subtotal))
    return { error: "Check your cart quantities and prices." };
  const discount = code ? Math.round(subtotal / 10) : 0;
  return { data: {
    lines: items.map(({ id, name, quantity, cents }) => ({
      id, name, quantity, line_total: money(cents),
    })),
    subtotal: money(subtotal),
    couponCode: code,
    discount: money(discount),
    shipping: "0.00",
    total: money(subtotal - discount),
  } };
}

const historyKey = (customer) => "demo-orders-v1-" + customer;
export function demoHistory(customer) {
  try {
    const orders = JSON.parse(sessionStorage.getItem(historyKey(customer)) || "[]");
    return orders.filter((order) =>
      /^DEMO-[a-f0-9-]{36}$/.test(order?.id) &&
      typeof order.created === "string" &&
      ["subtotal", "discount", "shipping", "total", "couponCode"].every(
        (key) => typeof order[key] === "string",
      ) && Array.isArray(order.lines) && order.lines.every((line) =>
        Number.isSafeInteger(line?.id) && typeof line.name === "string" &&
        Number.isSafeInteger(line.quantity) && typeof line.line_total === "string",
      ),
    );
  } catch {
    return [];
  }
}

export function saveDemo(customer, quote) {
  const id = "DEMO-" + crypto.randomUUID();
  const order = { ...quote, id, created: new Date().toISOString() };
  const orders = [order, ...demoHistory(customer).slice(0, 19)];
  sessionStorage.setItem(historyKey(customer), JSON.stringify(orders));
  return id;
}
