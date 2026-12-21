import test from "node:test";
import assert from "node:assert/strict";
import { addCartUnits, canBuy, cartSummary, formatProductPrice, normalizeProduct, stockLabel } from "../src/data/product.js";

// In-memory fixtures only. These checks do not connect to MySQL.
const item = normalizeProduct({ id: "901", price: "12.50", stock: "2" });

test("missing and invalid prices never become zero", () => {
  for (const price of [null, undefined, "", " ", "invalid", -1]) {
    const product = normalizeProduct({ ...item, price });
    assert.equal(formatProductPrice(product.price), "Price unavailable");
    assert.equal(canBuy(product), false);
    assert.equal(cartSummary([product], [901]).subtotal, null);
  }
  assert.equal(formatProductPrice(0), "$0.00");
});

test("stock and quantity checks apply to the whole cart", () => {
  assert.equal(stockLabel(0), "Out of stock");
  assert.equal(stockLabel(null), "Stock unavailable");
  for (const stock of [0, null, -1, ""]) {
    assert.equal(canBuy(normalizeProduct({ ...item, stock })), false);
  }
  assert.equal(cartSummary([item], [901, 901]).subtotal, 2500);
  assert.equal(cartSummary([item], [901, 901, 901]).blocked, true);
  assert.equal(cartSummary([item], [901, 902]).blocked, true);
  assert.equal(cartSummary([], []).items.length, 0);
});

test("both review count fields preserve zero and missing values", () => {
  assert.equal(normalizeProduct({ reviews: "8" }).reviewCount, 8);
  assert.equal(normalizeProduct({ reviewCount: 0, reviews: 8 }).reviewCount, 0);
  assert.equal(normalizeProduct({}).reviewCount, null);
});

test("discount follows refreshed prices and ignores stale labels", () => {
  const product = { id: 901, old_price: "1600.00", discount: 17, tag: "-17%" };
  assert.equal(normalizeProduct({ ...product, price: "1100.00" }).discount, 31);
  assert.equal(normalizeProduct({ ...product, price: "800.00" }).discount, 50);
  assert.equal(normalizeProduct({ oldPrice: 100, price: 75 }).discount, 25);
  for (const price of [null, undefined, "", "invalid", -1, 0, 1599, 1600, 1700]) {
    assert.equal(normalizeProduct({ ...product, price }).discount, 0);
  }
  for (const old_price of [null, undefined, "", "invalid", -1, 0]) {
    assert.equal(normalizeProduct({ ...product, old_price, price: 100 }).discount, 0);
  }
});

test("cart additions reject invalid increments and cumulative overstock", () => {
  const cart = addCartUnits([], item, 1);
  for (const n of [0,-1,0.5,"1",NaN,Infinity,2,100]) {
    assert.equal(addCartUnits(cart,item,n),cart);
  }
  const full = addCartUnits(cart,item,1);
  assert.equal(full.length,2);
  assert.equal(addCartUnits(full,item,1),full);
  assert.equal(cartSummary([{...item,stock:1}],full).blocked,true);
  assert.equal(addCartUnits(cart,{...item,stock:0},1),cart);
  assert.equal(stockLabel(2),"Low stock (2)");
  assert.equal(stockLabel(6),"In stock (6)");
});
