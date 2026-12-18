import DiscountBadge from "../DiscountBadge";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronRight, FiHeart, FiShoppingCart } from "react-icons/fi";
import { formatProductPrice, stockLabel } from "../../data/product";
import useProducts from "../../hooks/useProducts";

function ProductSection({ product, saved, toggleFavorite, addToCart }) {
  const products = useProducts();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const { id, name, brand, category, image, price, oldPrice, description, features } = product;
  const hasPrice = Number.isFinite(price);
  const productFeatures = features.filter((feature) => typeof feature === "string" && feature.trim());
  const related = category
    ? products.filter((item) => item.id !== id && item.category === category).slice(0, 4)
    : [];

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
        <div className="product-photo position-relative">
          <DiscountBadge product={product} />
          {image && <img src={image} alt={name} />}
        </div>
        <div className="product-details">
          {(brand || category) && <p className="product-brand">{[brand, category].filter(Boolean).join(" / ")}</p>}
          <h1 id="product-title">{name}</h1>
          <div className="product-prices">
            <strong>{hasPrice ? formatProductPrice(price) : "Price unavailable"}</strong>
            <p>{stockLabel(product.stock)}</p>
          {hasPrice && oldPrice > price && <del>{formatProductPrice(oldPrice)}</del>}
          </div>

          {hasPrice && <div className="product-buy">
            <div className="product-quantity" role="group" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" disabled={quantity === 1} onClick={() => setQuantity((current) => current - 1)}>−</button>
              <output aria-label="Selected quantity">{quantity}</output>
              <button type="button" aria-label="Increase quantity" disabled={quantity >= Math.min(99, product.remaining)} onClick={() => setQuantity((current) => current + 1)}>+</button>
            </div>
            <button className="product-add" disabled={quantity > product.remaining} type="button" onClick={() => {
              addToCart(id, quantity);
              setQuantity(1);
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
          {(brand || category) && (
            <dl className="product-specs">
              {brand && <><dt>Brand</dt><dd>{brand}</dd></>}
              {category && <><dt>Category</dt><dd>{category}</dd></>}
            </dl>
          )}
          {description && <p className="mt-3">{description}</p>}
          {productFeatures.length > 0 && (
            <ul className="mt-3 ps-3">
              {productFeatures.map((feature, index) => <li key={index}>{feature}</li>)}
            </ul>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="product-related" aria-labelledby="related-title">
          <h2 id="related-title">Related products</h2>
          <ul>
            {related.map((item) => (
              <li key={item.id}>
                <Link className="position-relative" to={`/shop/product/${item.id}`}>
                  <DiscountBadge product={item} className="deal-product-discount" />
                  {item.image && <img src={item.image} alt="" loading="lazy" />}
                  <strong>{item.name}</strong>
                  <span>{formatProductPrice(item.price)}</span>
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
