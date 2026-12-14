import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiChevronRight, FiRefreshCw, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { FaStar } from "react-icons/fa";
import { formatProductPrice } from "../ShopPageData/shop-products";
import { catalogProducts } from "../ProductPageData/product-catalog";

function CartSection({ cart, addToCart, decreaseQuantity, removeFromCart }) {
  const [selected, setSelected] = useState([]);
  const [country, setCountry] = useState("United Kingdom");
  const [message, setMessage] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const quantities = new Map();
  for (const id of cart) {
    quantities.set(id, (quantities.get(id) ?? 0) + 1);
  }

  const items = catalogProducts.filter(({ id }) => quantities.has(id)).map((product) => {
    const quantity = quantities.get(product.id);
    const unitPriceCents = Math.round(product.price * 100);
    return { ...product, quantity, lineSubtotalCents: unitPriceCents * quantity };
  });
  const subtotalCents = items.reduce((sum, item) => sum + item.lineSubtotalCents, 0);
  const shippingCents = country === "United Kingdom" ? 0 : Math.round(subtotalCents * 0.05);
  const allSelected = items.length > 0 && items.every(({ id }) => selected.includes(id));

  function removeItems(ids) {
    ids.forEach(removeFromCart);
    setSelected((current) => current.filter((id) => !ids.includes(id)));
    setMessage("");
  }

  return (
    <section className="container wishlist-section" aria-labelledby="cart-title">
      <nav className="wishlist-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <FiChevronRight aria-hidden="true" />
        <span aria-current="page">Cart</span>
      </nav>

      <div className="wishlist-heading">
        <div className="wishlist-title-group">
          <span className="wishlist-heart"><FiShoppingCart aria-hidden="true" /></span>
          <div>
            <h1 id="cart-title">Shopping Cart</h1>
            <p aria-live="polite">{cart.length} {cart.length === 1 ? "item" : "items"} in your cart</p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <FiShoppingCart aria-hidden="true" />
          <h2>Your cart is empty</h2>
          <Link className="wishlist-cart-button" to="/shop">Go to shop</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-main">
            <div className="wishlist-table-scroll" role="region" aria-label="Cart products" tabIndex={0}>
              <table className="wishlist-table cart-table">
                <thead>
                  <tr>
                    <th scope="col">
                      <input
                        type="checkbox"
                        aria-label="Select all products"
                        checked={allSelected}
                        ref={(input) => {
                          if (input) input.indeterminate = selected.length > 0 && !allSelected;
                        }}
                        onChange={() => setSelected(allSelected ? [] : items.map(({ id }) => id))}
                      />
                    </th>
                    <th scope="col">Product</th>
                    <th scope="col">Unit Price</th>
                    <th scope="col">Quantity</th>
                    <th scope="col">Subtotal</th>
                    <th scope="col">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(({ id, name, image, price, quantity, lineSubtotalCents }) => {
                    return (
                      <tr key={id}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${name}`}
                            checked={selected.includes(id)}
                            onChange={(event) => setSelected(event.target.checked
                              ? [...selected, id]
                              : selected.filter((item) => item !== id))}
                          />
                        </td>
                        <td>
                          <div className="wishlist-product">
                            <Link to={`/shop/product/${id}`}>
                            <img src={image} alt={name} width="104" height="104" />
                          </Link>
                            <div>
                            <strong><Link className="product-name-link" to={`/shop/product/${id}`}>{name}</Link></strong>
                              <span className="wishlist-product-rating" aria-label="5 stars, 65 ratings">
                                {[1, 2, 3, 4, 5].map((star) => <FaStar key={star} aria-hidden="true" />)}
                                <small aria-hidden="true">(65)</small>
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="wishlist-price">{formatProductPrice(price)}</td>
                        <td>
                          <div className="wishlist-quantity">
                            <button type="button" aria-label={`Decrease quantity of ${name}`} disabled={quantity === 1} onClick={() => decreaseQuantity(id)}>−</button>
                            <output aria-label={`Quantity of ${name}`}>{quantity}</output>
                            <button type="button" aria-label={`Increase quantity of ${name}`} onClick={() => addToCart(id)}>+</button>
                          </div>
                        </td>
                        <td className="wishlist-price">{formatProductPrice(lineSubtotalCents / 100)}</td>
                        <td>
                          <button className="wishlist-remove" type="button" aria-label={`Remove ${name}`} onClick={() => removeItems([id])}>
                            <FiTrash2 aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="cart-toolbar">
              <Link className="wishlist-cart-button" to="/shop">
                <FiArrowLeft aria-hidden="true" /> Continue shopping
              </Link>
              {selected.length > 0 && (
                <button className="wishlist-remove-selected" type="button" onClick={() => removeItems(selected)}>
                  <FiTrash2 aria-hidden="true" /> Remove selected ({selected.length})
                </button>
              )}
              <button className="wishlist-cart-button cart-update" type="button" onClick={() => setMessage("Cart is up to date.")}>
                <FiRefreshCw aria-hidden="true" /> Update cart
              </button>
            </div>

            <div className="cart-forms">
              <form className="cart-form cart-shipping" onSubmit={(event) => {
                event.preventDefault();
                setCountry(new FormData(event.currentTarget).get("country"));
                setMessage("Shipping estimate updated.");
              }}>
                <h2>Calculate Shipping</h2>
                <p>Free for the United Kingdom. Other destinations use a 5% estimate.</p>
                <label className="visually-hidden" htmlFor="cart-country">Country</label>
                <select id="cart-country" name="country" defaultValue={country}>
                  <option>United Kingdom</option>
                  <option>United States</option>
                  <option>India</option>
                  <option>Canada</option>
                  <option>Australia</option>
                </select>
                <button className="wishlist-cart-button" type="submit">Calculate shipping</button>
              </form>

              <form className="cart-form" onSubmit={(event) => {
                event.preventDefault();
                setCouponMessage("There are no active coupon codes.");
              }}>
                <h2>Apply Coupon</h2>
                <label htmlFor="cart-coupon">Using a promo code?</label>
                <div className="cart-coupon-fields">
                  <input id="cart-coupon" placeholder="Enter your coupon" required onChange={() => setCouponMessage("")} />
                  <button className="wishlist-cart-button" type="submit">Apply</button>
                </div>
                <p role="status">{couponMessage}</p>
              </form>
            </div>
          </div>

          <aside className="cart-summary" aria-label="Order summary">
            <dl>
              <div><dt>Subtotal</dt><dd>{formatProductPrice(subtotalCents / 100)}</dd></div>
              <div><dt>Shipping</dt><dd>{shippingCents ? formatProductPrice(shippingCents / 100) : "Free"}</dd></div>
              <div><dt>Estimate for</dt><dd className="cart-summary-country">{country}</dd></div>
              <div><dt>Total</dt><dd>{formatProductPrice((subtotalCents + shippingCents) / 100)}</dd></div>
            </dl>
            <Link className="wishlist-cart-button" to="/checkout" state={{ country }}>
              Proceed to Checkout
            </Link>
            <p role="status">{message}</p>
          </aside>
        </div>
      )}
    </section>
  );
}

export default CartSection;
