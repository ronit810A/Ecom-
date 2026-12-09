import { useState } from "react";
import { FaBolt, FaExchangeAlt, FaEye, FaHeart, FaStar } from "react-icons/fa";
import laptopImage from "../../assets/featured01.png";
import playstationImage from "../../assets/imgsp1.png";
import phoneImage from "../../assets/featured03.png";
import televisionImage from "../../assets/featured06.png";
import tabletImage from "../../assets/featured08.png";

const trendingProducts = [
  {
    brand: "Microsoft",
    name: "Surface Laptop 5 15-inch, Intel Core i7, 16GB RAM",
    image: laptopImage,
    price: "$1299.00",
    oldPrice: "$1499.00",
    discount: 17,
    reviewCount: 48,
    bestSeller: true,
    views: 1720,
    topBrand: true,
    features: [
      "15-inch PixelSense touchscreen",
      "Intel Core i7 processor",
      "16GB memory and 512GB SSD",
    ],
  },
  {
    brand: "Sony",
    name: "PlayStation 4 Console with DualShock Wireless Controller",
    image: playstationImage,
    price: "$299.99",
    oldPrice: "$349.99",
    discount: 14,
    reviewCount: 76,
    bestSeller: true,
    views: 2310,
    topBrand: true,
    features: [
      "Wireless DualShock controller included",
      "Play games and stream entertainment",
      "Made for your home gaming setup",
    ],
  },
  {
    brand: "Samsung",
    name: "Galaxy S24 256GB Smartphone with AMOLED Display",
    image: phoneImage,
    price: "$799.00",
    oldPrice: "$899.00",
    discount: 11,
    reviewCount: 67,
    bestSeller: false,
    views: 2950,
    topBrand: true,
    features: [
      "Bright AMOLED display",
      "Advanced multi-lens camera",
      "All-day battery performance",
    ],
  },
  {
    brand: "Samsung",
    name: "55-inch 4K UHD Smart TV with HDR",
    image: televisionImage,
    price: "$499.00",
    oldPrice: "$599.00",
    discount: 17,
    reviewCount: 39,
    bestSeller: true,
    views: 1480,
    topBrand: true,
    features: [
      "Detailed 4K UHD picture",
      "HDR support for vivid color",
      "Built-in streaming apps",
    ],
  },
  {
    brand: "Lenovo",
    name: "Tab P12 Pro 12.6-inch Android Tablet",
    image: tabletImage,
    price: "$449.00",
    oldPrice: "$529.00",
    discount: 15,
    reviewCount: 31,
    bestSeller: false,
    views: 960,
    topBrand: false,
    features: [
      "Large 12.6-inch display",
      "Slim, portable aluminum design",
      "Great for streaming and study",
    ],
  },
];

const trendingFilters = [
  { id: "all", label: "All" },
  { id: "bestSeller", label: "Best seller" },
  { id: "mostViewed", label: "Most viewed" },
  { id: "topBrands", label: "Top Brands" },
];

const productActions = [
  { label: "Quick buy", Icon: FaBolt },
  { label: "Add to wishlist", Icon: FaHeart },
  { label: "Compare product", Icon: FaExchangeAlt },
  { label: "Quick view", Icon: FaEye },
];

function TrendingSection() {
  const [activeFilter, setActiveFilter] = useState("all");

  const visibleProducts =
    activeFilter === "bestSeller"
      ? trendingProducts.filter((product) => product.bestSeller)
      : activeFilter === "mostViewed"
        ? [...trendingProducts].sort(
            (first, second) => second.views - first.views,
          )
        : activeFilter === "topBrands"
          ? trendingProducts.filter((product) => product.topBrand)
          : trendingProducts;

  return (
    <section className="seller-section trending-section">
      <div className="container">
        <div className="seller-section-header">
          <div className="seller-heading heading">
            <h3>Trending This Week</h3>
            <p>Fresh picks customers are loving this month.</p>
          </div>

          <nav className="seller-tabs" aria-label="Trending product lists">
            {trendingFilters.map((filter) => (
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
                <span className="seller-product-discount">
                  -{product.discount}%
                </span>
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
                <img src={product.image} alt={product.name} loading="lazy" />
              </div>

              <div className="seller-product-details">
                <span className="seller-product-brand">{product.brand}</span>
                <h4>{product.name}</h4>
                <div
                  className="seller-product-rating"
                  aria-label="Rated 5 out of 5"
                >
                  <span aria-hidden="true">
                    {Array.from({ length: 5 }, (_, index) => (
                      <FaStar key={index} />
                    ))}
                  </span>
                  <span className="seller-product-reviews">
                    ({product.reviewCount})
                  </span>
                </div>
                <div className="seller-product-prices">
                  <span className="seller-product-price">{product.price}</span>
                  <del>{product.oldPrice}</del>
                </div>
                <button className="seller-add-to-cart" type="button">
                  Add To Cart
                </button>
                <ul className="seller-product-features">
                  {product.features.map((feature) => (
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

export default TrendingSection;
