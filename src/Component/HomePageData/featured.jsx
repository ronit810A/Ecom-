import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import ProductLink from "../ProductPageData/product-link";
import useProducts from "../../hooks/useProducts";
import useBrands from "../../hooks/useBrands";

import acerLogo from "../../assets/acer.svg";
import nokiaLogo from "../../assets/nokia.svg";
import asusLogo from "../../assets/assus.svg";
import casioLogo from "../../assets/casio.svg";
import dellLogo from "../../assets/dell.svg";
import vaioLogo from "../../assets/vaio.svg";

import SliderModule from "react-slick";

const Slider = SliderModule.default || SliderModule;

// ========================================
// Existing Brand Logos
// ========================================

const brandLogos = {
  Dell: dellLogo,
  VAIO: vaioLogo,
  Acer: acerLogo,
  Nokia: nokiaLogo,
  ASUS: asusLogo,
  Casio: casioLogo,
};

// ========================================
// Resolve Brand Logo URL
// ========================================

function getBrandLogo(logo) {
  if (typeof logo !== "string" || !logo.trim()) return null;
  const api = import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "http://" + window.location.hostname + ":5000/api" : "/api");
  try {
    const url = new URL(logo, new URL(api, window.location.origin));
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function BrandLogo({ name, logo }) {
  const [index, setIndex] = useState(0);
  const fallback = Object.hasOwn(brandLogos, name) ? brandLogos[name] : null;
  const src = [getBrandLogo(logo), fallback].filter(Boolean)[index];
  return src ? (
    <img
      className="featured-brand-logo"
      src={src}
      alt={name}
      onError={() => setIndex(index + 1)}
    />
  ) : (
    <span className="featured-brand">{name}</span>
  );
}

// ========================================
// Featured Categories
// ========================================

const featuredCategories = [
  {
    name: "Laptop & PC",
    productId: 201,
    backgroundColor: "#fff8f2",
  },
  {
    name: "Smart Phone",
    productId: 506,
    backgroundColor: "#f7f8f4",
  },
  {
    name: "Tablets",
    productId: 205,
    backgroundColor: "#f4f8fa",
  },
  {
    name: "Headphone",
    productId: 411,
    backgroundColor: "#fbf5f2",
  },
  {
    name: "TV & Home Cinema",
    productId: 204,
    backgroundColor: "#f5f7f5",
  },
  {
    name: "Smartwatch",
    productId: 507,
    backgroundColor: "#f8f6ef",
  },
  {
    name: "Smart Cameras",
    productId: 508,
    backgroundColor: "#f3f7f8",
  },
  {
    name: "Game Controller",
    productId: 509,
    backgroundColor: "#f8f4f2",
  },
];

// ========================================
// Original Brand Slider Settings
// ========================================

const brandSliderSettings = {
  arrows: false,
  dots: false,

  autoplaySpeed: 0,
  pauseOnHover: false,
  pauseOnFocus: false,
  speed: 5000,

  slidesToScroll: 1,
  swipeToSlide: true,
  cssEase: "linear",
};

// Slick only listens for breakpoint changes, so read the initial width too.
function subscribeToWidth(onChange) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function visibleBrands() {
  const width = window.innerWidth;
  if (width <= 576) return 3;
  if (width <= 768) return 4;
  if (width <= 992) return 5;
  return 6;
}

// ========================================
// Featured Section
// ========================================

function FeaturedSection() {
  const products = useProducts();
  const limit = useSyncExternalStore(subscribeToWidth, visibleBrands, () => 6);

  // Fetch Brands From Database

  const {
    brands,
    loading: brandsLoading,
    error: brandsError,
  } = useBrands();

  // Dynamic Featured Categories

  const dynamicCategories = featuredCategories
    .map((category) => {
      const product = products.find(
        (product) =>
          Number(product.id) === category.productId,
      );

      return {
        ...category,
        product,
        shopCategory: product?.category,
      };
    })
    .filter((category) => category.product);

  return (
    <section className="featured-section">
      <div className="container">
        <div className="featured-container">
          <div className="row align-items-center">

            {/* Featured Heading */}

            <div className="col-lg-5">
              <div className="featured-heading heading">
                <h3>Featured Categories</h3>

                <p>
                  Choose your necessary products from this
                  feature categories.
                </p>
              </div>
            </div>

            {/* Dynamic Brand Slider */}

            <div className="col-lg-7">
              <div
                className="featured-brand-strip"
                role="region"
                aria-label="Featured brands"
              >

                {/* Loading State */}

                {brandsLoading && (
                  <small className="text-muted">
                    Loading brands...
                  </small>
                )}

                {/* Error State */}

                {!brandsLoading && brandsError && (
                  <small className="text-danger">
                    Failed to load brands.
                  </small>
                )}

                {/* Empty State */}

                {!brandsLoading &&
                  !brandsError &&
                  brands.length === 0 && (
                    <small>No brands available.</small>
                  )}

                {/* Brand Slider */}

                {!brandsLoading &&
                  !brandsError &&
                  brands.length > 0 && (
                    <Slider
                      {...brandSliderSettings}
                      slidesToShow={Math.min(brands.length, limit)}
                      infinite={brands.length > limit}
                      autoplay={brands.length > limit}
                    >
                      {brands.map(({ id, name, logo }) => (
                        <div
                          className="featured-brand-slide"
                          key={id}
                        >
                          <Link
                            to={`/shop?brand=${encodeURIComponent(name)}`}
                            className="text-decoration-none"
                            aria-label={`Shop ${name} products`}
                          >
                            <BrandLogo name={name} logo={logo} />
                          </Link>
                        </div>
                      ))}
                    </Slider>
                  )}
              </div>
            </div>
          </div>
        </div>

        {/* Featured Category Grid */}

        <div className="row featured-category-grid">
          {dynamicCategories.map((category) => (
            <div
              className="col-6 col-lg-3 featured-category-col"
              key={category.name}
            >
              <article
                className="featured-category-card"
                style={{
                  backgroundColor: category.backgroundColor,
                }}
              >
                <ProductLink
                  id={category.productId}
                  className="featured-category-image"
                >
                  <img
                    src={category.product?.image}
                    alt={category.name}
                    loading="lazy"
                  />
                </ProductLink>

                <h4>
                  <ProductLink id={category.productId}>
                    {category.name}
                  </ProductLink>
                </h4>

                <Link
                  className="featured-category-button"
                  to={
                    category.shopCategory
                      ? `/shop?category=${encodeURIComponent(
                          category.shopCategory,
                        )}`
                      : "/shop"
                  }
                >
                  View More
                </Link>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturedSection;
