import { useState } from "react";
import { FaBolt, FaExchangeAlt, FaEye, FaHeart, FaStar } from "react-icons/fa";
import imacImage from "../../assets/imgsp3.png";
import headphonesImage from "../../assets/imgsp4.png";
import macbookImage from "../../assets/imgsp5.png";
import watchImage from "../../assets/imgsp6.png";
import cameraImage from "../../assets/imgsp7.png";

const products = [
  {
    brand: "Apple",
    name: "2022 Apple iMac with Retina 5K Display 8GB RAM, 256GB",
    image: imacImage,
    price: "$2856.3",
    oldPrice: "$3225.6",
    bestSeller: true,
    views: 1350,
    topBrand: true,
  },
  {
    brand: "Philips",
    name: "Philips H4205 On-Ear Wireless Headphones with 32mm",
    image: headphonesImage,
    price: "$154.03",
    oldPrice: "$162.5",
    bestSeller: true,
    views: 980,
    topBrand: true,
  },
  {
    brand: "Apple",
    name: "2020 Apple MacBook Air Laptop: Apple M1 Chip, 13-inch",
    image: macbookImage,
    price: "$2325.3",
    oldPrice: "$2225.6",
    bestSeller: false,
    views: 1820,
    topBrand: true,
  },
  {
    brand: "Apple",
    name: "Apple Watch Series 8 [GPS 45mm] Smart Watch",
    image: watchImage,
    price: "$530.3",
    oldPrice: "$560.6",
    bestSeller: true,
    views: 1600,
    topBrand: true,
  },
  {
    brand: "Kami Tech",
    name: "Kami by YI 4pc 1080p Home Security Cameras",
    image: cameraImage,
    price: "$156.3",
    oldPrice: "$250.6",
    bestSeller: false,
    views: 640,
    topBrand: false,
  },
];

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

function SellerSection() {
  const [activeFilter, setActiveFilter] = useState("all");

  const visibleProducts =
    activeFilter === "bestSeller"
      ? products.filter((product) => product.bestSeller)
      : activeFilter === "mostViewed"
        ? [...products].sort((first, second) => second.views - first.views)
        : activeFilter === "topBrands"
          ? products.filter((product) => product.topBrand)
          : products;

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
                <span className="seller-product-discount">-17%</span>
                <div className="seller-product-actions">
                  {productActions.map(({ label, Icon }) => (
                    <button
                      className="seller-product-action"
                      type="button"
                      aria-label={label}
                      key={label}
                    >
                      <Icon aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                />
              </div>

              <div className="seller-product-details">
                <span className="seller-product-brand">{product.brand}</span>
                <h4>{product.name}</h4>
                <div className="seller-product-rating" aria-label="Rated 5 out of 5">
                  <span aria-hidden="true">
                    {Array.from({ length: 5 }, (_, index) => (
                      <FaStar key={index} />
                    ))}
                  </span>
                  <span className="seller-product-reviews">(65)</span>
                </div>
                <div className="seller-product-prices">
                  <span className="seller-product-price">{product.price}</span>
                  <del>{product.oldPrice}</del>
                </div>
                <button className="seller-add-to-cart" type="button">
                  Add To Cart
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
