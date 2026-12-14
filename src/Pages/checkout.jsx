import { Link, useLocation } from "react-router-dom";
import ProductLink from "../Component/ProductPageData/product-link";
import { catalogProducts } from "../Component/ProductPageData/product-catalog";
import { formatProductPrice } from "../Component/ShopPageData/shop-products";
import "../Css/navigation-pages.css";

function Checkout({ cart }) {
  const { state } = useLocation();
  const country = state?.country ?? "United Kingdom";
  const items = catalogProducts.filter((product) => cart.includes(product.id)).map((product) => {
    const quantity = cart.filter((id) => id === product.id).length;
    return { ...product, quantity, cents: Math.round(product.price * 100) * quantity };
  });
  const subtotal = items.reduce((sum, item) => sum + item.cents, 0);
  const shipping = country === "United Kingdom" ? 0 : Math.round(subtotal * 0.05);

  return (
    <main className="container navigation-page">
      <h1>Checkout</h1>
      {items.length ? (
        <section className="navigation-panel checkout-review">
          <h2>Order review</h2>
          <ul>
            {items.map(({ id, name, quantity, cents }) => (
              <li key={id}><ProductLink id={id}>{name} × {quantity}</ProductLink><strong>{formatProductPrice(cents / 100)}</strong></li>
            ))}
          </ul>
          <p>Shipping estimate for {country}: {formatProductPrice(shipping / 100)}</p>
          <p><strong>Estimated total: {formatProductPrice((subtotal + shipping) / 100)}</strong></p>
          <p>Online payment is currently unavailable.</p>
          <Link className="wishlist-cart-button" to="/contact-us#contact-form">Contact us</Link>
          <Link to="/cart">Back to cart</Link>
        </section>
      ) : (
        <div className="navigation-panel">
          <p>Your cart is empty.</p>
          <Link to="/shop">Go to shop</Link>
        </div>
      )}
    </main>
  );
}

export default Checkout;
