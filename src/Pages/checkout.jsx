import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ProductLink from "../Component/ProductPageData/product-link";
import AddressBook from "../Component/AddressBook";
import useProducts from "../hooks/useProducts";
import { useAuth } from "../hooks/auth";
import { mutate, useRemote } from "../hooks/useOrders";
import { cartSummary } from "../data/product";
import "../Css/navigation-pages.css";

function Review({ body, clearCart, customer }) {
  const { data, error, reload } = useRemote("/orders/quote", body);
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const navigate = useNavigate();
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={reload}>Retry</button>
      </p>
    );
  if (!data) return <p role="status">Checking prices and stock...</p>;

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
      });
      sessionStorage.removeItem(storage);
      clearCart();
      navigate("/orders/" + order.id, {
        replace: true,
        state: { confirmation: true },
      });
    } catch (err) {
      setMessage(err.message);
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <>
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
        Subtotal ${data.subtotal} &middot; Shipping ${data.shipping}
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
      <p>
        Cash on Delivery &middot; Test only. No payment or delivery will take
        place.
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
        disabled={!data.enabled || busy}
        onClick={place}
      >
        {busy ? "Submitting..." : "Place test order"}
      </button>
    </>
  );
}

export default function Checkout({ cart, clearCart }) {
  const products = useProducts();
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
            Some items are unavailable or exceed current stock.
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
                body={{
                  ...ids,
                  items: items.map(({ id, quantity }) => ({
                    productId: id,
                    quantity,
                  })),
                }}
              />
            )}
          </AddressBook>
        )}
        <Link to="/cart">Back to cart</Link>
      </section>
    </main>
  );
}
