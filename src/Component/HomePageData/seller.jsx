import DiscountBadge from "../DiscountBadge";
import useProducts from "../../hooks/useProducts";
import { Link } from "react-router-dom";
import { formatProductPrice } from "../../data/product";
import ProductLink from "../ProductPageData/product-link";
import { useState } from "react";
import { FaBolt, FaExchangeAlt, FaEye, FaHeart, FaStar } from "react-icons/fa";

const productFilters = [
  { id: "all", label: "All" },
  { id: "bestSeller", label: "Best seller" },
  { id: "mostViewed", label: "Most viewed" },
  { id: "topBrands", label: "Top Brands" },
];

const productFeatures = [
  "27-inch (diagonal) Retina 5K display",
  "3.1GHz 6-core 10th-generation Intel Core i5",
  "AMD Radeon Pro 5300 graphics",
];

const productActions = [
  { label: "Quick buy", Icon: FaBolt },
  { label: "Add to wishlist", Icon: FaHeart },
  { label: "Compare product", Icon: FaExchangeAlt },
  { label: "Quick view", Icon: FaEye },
];

function SellerSection({ favorites, toggleFavorite, addToCart }) {
  const products = useProducts();
  const sellerProducts = products.filter((product) => product.section === "sellerProducts");
  const [activeFilter, setActiveFilter] = useState("all");

  const visibleProducts =
    activeFilter === "bestSeller"
      ? sellerProducts.filter((product) => product.bestSeller)
      : activeFilter === "mostViewed"
        ? [...sellerProducts].sort((first, second) => second.views - first.views)
        : activeFilter === "topBrands"
          ? sellerProducts.filter((product) => product.topBrand)
          : sellerProducts;

  return (
    <section className="seller-section">
      <div className="container">
        <div className="seller-section-header">
          <div className="seller-heading heading">
            <h3>Best Sellers</h3>
            <p>Special products in this month.</p>
          </div>

          <nav className="seller-tabs" aria-label="Product lists">
            {productFilters.map((filter) => (
              <button
                className={`seller-tab${activeFilter === filter.id ? " seller-tab--active" : ""}`}
                type="button"
                aria-pressed={activeFilter === filter.id}
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="seller-product-grid">
          {visibleProducts.map((product) => (
            <article className="seller-product-card" key={product.name}>
              <div className="seller-product-visual">
                <DiscountBadge product={product} />
                <div className="seller-product-actions">
                  {productActions.map(({ label, Icon }) => (label === "Quick view" || label === "Quick buy" ? (
                    <ProductLink id={product.id} className="seller-product-action" aria-label={label} key={label}>
                      <Icon aria-hidden="true" />
                    </ProductLink>
                  ) : label === "Compare product" ? (
                    <Link to={`/compare?product=${product.id}`} className="seller-product-action" aria-label={label} key={label}>
                      <Icon aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      className="seller-product-action"
                      type="button"
                      aria-label={label}
                      aria-pressed={label === "Add to wishlist" ? favorites.includes(product.id) : undefined}
                      onClick={() => toggleFavorite(product.id)}
                      key={label}
                    >
                      <Icon aria-hidden="true" />
                    </button>
                  )))}
                </div>
                <ProductLink id={product.id} className="home-product-image-link">
                  <img src={product.image} alt={product.name} loading="lazy" />
                </ProductLink>
              </div>

              <div className="seller-product-details">
                <span className="seller-product-brand">{product.brand}</span>
                <h4><ProductLink id={product.id}>{product.name}</ProductLink></h4>
                <div
                  className="seller-product-rating"
                >
                  <span aria-hidden="true">
                    {Array.from({ length: 5 }, (_, index) => (
                      <FaStar key={index} />
                    ))}
                  </span>
                  {product.reviewCount != null && <span className="seller-product-reviews">({product.reviewCount})</span>}
                </div>
                <div className="seller-product-prices">
                  <span className="seller-product-price">{formatProductPrice(product.price)}</span>
                  {product.price != null && product.oldPrice > product.price && <del>{formatProductPrice(product.oldPrice)}</del>}
                </div>
                <button className="seller-add-to-cart" type="button" disabled={product.price == null || !product.remaining} onClick={() => addToCart(product.id)}>
                  {product.stock == null ? "Stock unavailable" : !product.stock ? "Out of stock" : "Add To Cart"}
                </button>
                <ul className="seller-product-features">
                  {productFeatures.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default SellerSection;
