import { useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronRight, FiHeart, FiShoppingCart } from "react-icons/fi";
import { formatProductPrice } from "../ShopPageData/shop-products";
import { catalogProducts } from "./product-catalog";

function ProductSection({ product, saved, toggleFavorite, addToCart }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const { id, name, brand, category, image, price, oldPrice } = product;
  const related = catalogProducts.filter((item) => item.id !== id && item.category === category).slice(0, 4);

  return (
    <div className="container product-section">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <FiChevronRight aria-hidden="true" />
        <Link to="/shop">Shop</Link>
        <FiChevronRight aria-hidden="true" />
        <span aria-current="page">{name}</span>
      </nav>

      <section className="product-overview" aria-labelledby="product-title">
        <div className="product-photo">
          <img src={image} alt={name} />
        </div>
        <div className="product-details">
          <p className="product-brand">{brand} / {category}</p>
          <h1 id="product-title">{name}</h1>
          <div className="product-prices">
            <strong>{price === undefined ? "Price unavailable" : formatProductPrice(price)}</strong>
            {oldPrice > price && <del>{formatProductPrice(oldPrice)}</del>}
          </div>

          {price !== undefined && <div className="product-buy">
            <div className="product-quantity" role="group" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" disabled={quantity === 1} onClick={() => setQuantity((current) => current - 1)}>−</button>
              <output aria-label="Selected quantity">{quantity}</output>
              <button type="button" aria-label="Increase quantity" disabled={quantity === 99} onClick={() => setQuantity((current) => current + 1)}>+</button>
            </div>
            <button className="product-add" type="button" onClick={() => {
              addToCart(id, quantity);
              setAdded((current) => current + quantity);
            }}>
              <FiShoppingCart aria-hidden="true" /> Add to cart
            </button>
            <button className="product-save" type="button" aria-label="Save to wishlist" aria-pressed={saved} onClick={() => toggleFavorite(id)}>
              <FiHeart aria-hidden="true" />
            </button>
          </div>}
          {added > 0 && (
            <div className="product-feedback">
              <p role="status">{added} {added === 1 ? "unit" : "units"} added to cart.</p>
              <Link to="/cart">View cart</Link>
            </div>
          )}

          <h2>Product details</h2>
          <dl className="product-specs">
            <dt>Brand</dt><dd>{brand}</dd>
            <dt>Category</dt><dd>{category}</dd>
          </dl>
        </div>
      </section>

      {related.length > 0 && (
        <section className="product-related" aria-labelledby="related-title">
          <h2 id="related-title">Related products</h2>
          <ul>
            {related.map((item) => (
              <li key={item.id}>
                <Link to={`/shop/product/${item.id}`}>
                  <img src={item.image} alt="" loading="lazy" />
                  <strong>{item.name}</strong>
                  {item.price !== undefined && <span>{formatProductPrice(item.price)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default ProductSection;
