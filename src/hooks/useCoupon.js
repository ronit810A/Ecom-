import { useState } from "react";
import { useRemote } from "./useOrders";
import { demoMode, demoQuote } from "../data/demoCheckout";

// The cart and checkout both remount their forms when the customer changes.
export function useCoupon(customer, items, params, blocked = false) {
  const storage = (demoMode ? "demo-coupon-" : "coupon-") + customer;
  const [code, setCode] = useState(() => {
    try {
      return customer ? sessionStorage.getItem(storage) || "" : "";
    } catch {
      return "";
    }
  });
  function update(value) {
    setCode(value);
    try {
      if (value) sessionStorage.setItem(storage, value);
      else sessionStorage.removeItem(storage);
    } catch {
      /* Keep the current form usable when storage is unavailable. */
    }
  }
  const body = {
    ...params,
    items: items.map(({ id, quantity }) => ({ productId: id, quantity })),
    couponCode: code || undefined,
  };
  const needsQuote =
    customer && !blocked && items.length && (code || params.shippingId);
  const productState = items.map(({ price, stock }) => [price, stock]);
  const result = useRemote(
    !demoMode && needsQuote ? "/orders/quote" : null,
    body,
    0,
    productState,
  );
  const quote = demoMode && customer && !blocked && items.length
    ? demoQuote(items, code) : result;
  return { reload: result.reload, ...quote, code, update, body, customer, blocked };
}
