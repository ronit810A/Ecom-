import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import OrderSummary from "../Component/OrderSummary";
import { demoMode, saveDemo } from "../data/demoCheckout";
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

  function simulate() {
    if (lock.current) return;
    lock.current = true;
    let id;
    try {
      id = saveDemo(customer, data);
    } catch {
      lock.current = false;
      setMessage("Unable to save the simulation. Enable browser storage and try again.");
      return;
    }
    coupon.update("");
    clearCart();
    navigate("/orders/" + id, { replace: true, state: { confirmation: true } });
  }

  async function place() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      const storage = "checkout-" + customer + "-" + data.version;
      const key = sessionStorage.getItem(storage) || crypto.randomUUID();
      sessionStorage.setItem(storage, key);
      const order = await mutate("/orders", "POST", {
        ...body,
        version: data.version,
        key,
        notes,
        method,
      });
      sessionStorage.removeItem(storage);
      coupon.update("");
      clearCart();
      notifyInventoryChange();
      navigate("/orders/" + order.id, {
        replace: true,
        state: { confirmation: true },
      });
    } catch (err) {
      if (err.status === 409) refreshProducts();
      if (err.status === 422) reload();
      setMessage(err.message);
      lock.current = false;
      setBusy(false);
    }
  }

  const review = (
    <>
      {form}
      <h2>Order review</h2>
      <OrderSummary data={data} />
    </>
  );
  if (demoMode) {
    return (
      <>
        {review}
        <p>
          Simulation only. No payment, delivery or inventory changes.
          Your demo history stays in this tab.
        </p>
        {message && <p role="alert">{message}</p>}
        <button className="wishlist-cart-button" onClick={simulate}>
          Place order
        </button>
      </>
    );
  }
  return (
    <>
      {review}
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
      {data.online ? (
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
      <p>
        No money or delivery. This changes inventory.
        {method === "online" &&
          " A local admin simulates the result. Stock and coupons are reserved for 15 minutes."}
      </p>
      {!data.enabled && (
        <p role="status">
          Order placement is disabled outside local test mode.
        </p>
      )}
      {message && (
        <p role="alert">
          {message} <button onClick={reload}>Refresh review</button>
        </p>
      )}
      <button
        className="wishlist-cart-button"
        disabled={
          !data.enabled ||
          busy ||
          (method === "online" && (!data.online || Number(data.total) === 0))
        }
        onClick={place}
      >
        {busy ? "Submitting..." : "Place order"}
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
      <h1>{demoMode ? "Demo checkout" : "Checkout"}</h1>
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
        ) : demoMode ? (
          <Review key={user.id} customer={user.id} clearCart={clearCart} items={items} ids={{}} />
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
