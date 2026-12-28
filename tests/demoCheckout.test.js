import test from "node:test";
import assert from "node:assert/strict";
import { demoQuote, demoHistory, saveDemo } from "../src/data/demoCheckout.js";

const items = [{ id: 7, name: "Fixture", quantity: 2, cents: 2510, stock: 5 }];

test("demo coupon uses cents and never changes inventory", () => {
  const before = structuredClone(items);
  assert.equal(demoQuote(items).data.total, "25.10");
  const { data } = demoQuote(items, "DEMO10");
  assert.equal(data.discount, "2.51");
  assert.equal(data.total, "22.59");
  assert.equal(data.shipping, "0.00");
  assert.deepEqual(items, before);
  assert.ok(demoQuote(items, "OTHER").error);
  assert.ok(demoQuote([]).error);
  assert.ok(demoQuote([{ cents: null }]).error);
});

test("demo receipts are customer scoped, bounded and contain no checkout credentials", (t) => {
  const cache = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else delete globalThis.sessionStorage;
  });
  const quote = demoQuote([{ ...items[0], email: "omit", address: "omit" }]).data;
  let id;
  for (let i = 0; i < 21; i++) id = saveDemo(1, quote);
  assert.match(id, /^DEMO-/);
  assert.equal(demoHistory(1).length, 20);
  assert.equal(demoHistory(1)[0].id, id);
  assert.deepEqual(demoHistory(2), []);
  assert.ok(!JSON.stringify(demoHistory(1)).includes("omit"));
  cache.set([...cache.keys()][0], "broken");
  assert.deepEqual(demoHistory(1), []);
  sessionStorage.setItem = () => { throw new Error("blocked"); };
  assert.throws(() => saveDemo(1, quote), /blocked/);
});
