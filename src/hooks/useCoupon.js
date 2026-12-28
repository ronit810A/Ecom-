import { useState } from "react";
import { useRemote } from "./useOrders";

// The cart and checkout both remount their forms when the customer changes.
export function useCoupon(customer, items, params, blocked = false) {
  const storage = "coupon-" + customer;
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
    needsQuote ? "/orders/quote" : null,
    body,
    0,
    productState,
  );
  return { ...result, code, update, body, customer, blocked };
}
