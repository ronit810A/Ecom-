import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ProductLink from "../Component/ProductPageData/product-link";
import AddressBook from "../Component/AddressBook";
import useProducts, { useProductsUpdate } from "../hooks/useProducts";
import { useAuth } from "../hooks/auth";
import CouponForm from "../Component/CouponForm";
import { useCoupon } from "../hooks/useCoupon";
import { mutate } from "../hooks/useOrders";
import { cartSummary } from "../data/product";
import "../Css/navigation-pages.css";

function Review({ ids, items, clearCart, customer }) {
  const coupon = useCoupon(customer, items, ids);
  const { data, error, reload, body } = coupon;
  const [method, setMethod] = useState("cod");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { notifyInventoryChange, refreshProducts } = useProductsUpdate();
  const lock = useRef(false);
  const navigate = useNavigate();
  const form = <CouponForm coupon={coupon} busy={busy} />;
  if (error && coupon.code) return form;
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={reload}>Retry</button>
      </p>
    );
  if (!data)
    return (
      <>
        {form}
        <p role="status">Checking prices and stock...</p>
      </>
    );

  async function place() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    const storage = "checkout-" + customer + "-" + data.version;
    let key, order;
    try {
      key = sessionStorage.getItem(storage) || crypto.randomUUID();
      sessionStorage.setItem(storage, key);
    } catch {
      setMessage("Order not sent. Checkout requires secure browser storage.");
      lock.current = false;
      setBusy(false);
      return;
    }
    try {
      order = await mutate("/orders", "POST", {
        ...body,
        version: data.version,
        key,
        notes,
        method,
        liveCod: data.liveCod || undefined,
      });
      if (!Number.isSafeInteger(order?.id) || order.id <= 0) throw new Error();
    } catch (err) {
      if (err.status === 409) refreshProducts();
      if (err.status === 422) reload();
      setMessage(
        err.status >= 400 && err.status < 500
          ? err.message
          : "Order status unknown. Check your orders before retrying. Keep this tab open and retry with the same details.",
      );
      lock.current = false;
      setBusy(false);
      return;
    }
    try {
      sessionStorage.removeItem(storage);
    } catch {
      // A confirmed order remains valid if storage becomes unavailable.
    }
    coupon.update("");
    clearCart();
    notifyInventoryChange();
    navigate("/orders/" + order.id, {
      replace: true,
      state: { confirmation: true, liveCod: data.liveCod },
    });
  }

  return (
    <>
      {form}
      <h2>Order review</h2>
      <ul>
        {data.lines.map((line) => (
          <li key={line.id}>
            <ProductLink id={line.id}>
              {line.name} &times; {line.quantity}
            </ProductLink>
            <strong>${line.line_total}</strong>
          </li>
        ))}
      </ul>
      <p>
        Subtotal ${data.subtotal}{" "}
        {data.couponCode && (
          <span className="text-break">
            &middot; Coupon {data.couponCode} -${data.discount}
          </span>
        )}{" "}
        &middot; Shipping ${data.shipping}
      </p>
      <strong>Total ${data.total}</strong>
      <label>
        Order notes (optional)
        <textarea
          className="form-control"
          maxLength={500}
          disabled={busy}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      {data.liveCod ? (
        <p>Cash on Delivery &middot; Pay ${data.total} USD on delivery.</p>
      ) : data.online ? (
        <label>
          Payment method (test mode)
          <select
            aria-label="Test payment method"
            className="form-select"
            value={method}
            disabled={busy}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="cod">Test Cash on Delivery</option>
            <option value="online" disabled={Number(data.total) === 0}>
              Online Payment &mdash; Test Mode
            </option>
          </select>
        </label>
      ) : (
        <p>Cash on Delivery &middot; Test only.</p>
      )}
      {!data.liveCod && <p>
        No money or delivery. This changes inventory.
        {method === "online" &&
          " A local admin simulates the result. Stock and coupons are reserved for 15 minutes."}
      </p>}
      {!data.enabled && !data.liveCod && (
        <p role="status">
          Order placement is disabled outside local test mode.
        </p>
      )}
      {message && (
        <p role="alert">
          {message} <Link to="/account">My orders</Link>{" "}
          <button onClick={reload}>Refresh review</button>
        </p>
      )}
      <button
        className="wishlist-cart-button"
        disabled={
          (!data.enabled && !data.liveCod) ||
          busy ||
          (method === "online" && (!data.online || Number(data.total) === 0))
        }
        onClick={place}
      >
        {busy ? "Submitting..." : data.liveCod ? "Place COD order" : "Place test order"}
      </button>
    </>
  );
}

export default function Checkout({ cart, clearCart }) {
  const products = useProducts();
  const { refreshProducts } = useProductsUpdate();
  const { state } = useLocation();
  const { user, loading, error } = useAuth();
  const { items, blocked } = cartSummary(products, cart);
  return (
    <main className="container navigation-page">
      <h1>Checkout</h1>
      <section className="navigation-panel checkout-review">
        {loading || error ? (
          <p role="status">{error || "Checking session..."}</p>
        ) : !user ? (
          <Link to="/login">Sign in to checkout</Link>
        ) : user.role !== "customer" ? (
          <p>A customer account is required.</p>
        ) : blocked ? (
          <p role="alert">
            Some items are unavailable or have insufficient stock.{" "}
            <button onClick={refreshProducts}>Refresh stock</button>
          </p>
        ) : !items.length ? (
          <p>
            Your cart is empty. <Link to="/shop">Go to shop</Link>
          </p>
        ) : (
          <AddressBook
            key={user.id}
            country={state?.country ?? "United Kingdom"}
          >
            {(ids) => (
              <Review
                customer={user.id}
                clearCart={clearCart}
                ids={ids}
                items={items}
              />
            )}
          </AddressBook>
        )}
        <Link to="/cart">Back to cart</Link>
      </section>
    </main>
  );
}
