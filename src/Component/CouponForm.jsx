import { Link } from "react-router-dom";
import { demoMode } from "../data/demoCheckout";

export default function CouponForm({ coupon, busy = false }) {
  const { code, customer, blocked, error, data, update, reload } = coupon;
  const pending = code && !error && !data && !blocked;
  return (
    <form
      className="cart-form text-break"
      onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget)
          .get("code")
          .trim()
          .toUpperCase();
        if (value === code) reload();
        else if (value) update(value);
      }}
    >
      <h2>Apply Coupon</h2>
      {demoMode && <p>Simulation only. Use DEMO10 for 10% off.</p>}
      {!customer ? (
        <Link to="/login">Sign in as a customer to use a coupon</Link>
      ) : (
        <>
          <label htmlFor="cart-coupon">Using a promo code?</label>
          <div className="cart-coupon-fields">
            <input
              key={code}
              name="code"
              id="cart-coupon"
              placeholder="Enter your coupon"
              defaultValue={code}
              required
              maxLength={40}
              pattern=" *[A-Za-z0-9_\-]+ *"
              disabled={busy || !!pending}
            />
            <button
              className="wishlist-cart-button"
              disabled={busy || !!pending || blocked}
            >
              Apply
            </button>
          </div>
          {code && (
            <button
              type="button"
              className="btn btn-link p-0"
              disabled={busy}
              onClick={() => update("")}
            >
              Remove coupon
            </button>
          )}
          {code && (
            <p role="status">
              {blocked
                ? "Coupon unavailable until cart quantities are valid."
                : error ||
                  (pending
                    ? "Checking coupon..."
                    : data.couponCode +
                      " applied. You save $" +
                      data.discount +
                      ".")}
            </p>
          )}
        </>
      )}
    </form>
  );
}
