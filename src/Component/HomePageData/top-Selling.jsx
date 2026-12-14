import { topSellingProducts } from "./home-products";
import ProductLink from "../ProductPageData/product-link";
import { formatProductPrice } from "../ShopPageData/shop-products";
import { useRef } from "react";
import SliderModule from "react-slick";
import { FaStar } from "react-icons/fa";
import sellingBannerImage from "../../assets/bg-topsell.png";

const Slider = SliderModule.default;

const productSlides = Array.from(
  { length: Math.ceil(topSellingProducts.length / 6) },
  (_, index) => topSellingProducts.slice(index * 6, index * 6 + 6),
);

const sliderSettings = {
  accessibility: true,
  arrows: false,
  dots: false,
  infinite: productSlides.length > 1,
  autoplay: productSlides.length > 1,
  autoplaySpeed: 4000,
  pauseOnHover: true,
  pauseOnFocus: true,
  swipe: true,
  draggable: true,
  touchMove: true,
  slidesToShow: 1,
  slidesToScroll: 1,
  speed: 500,
  adaptiveHeight: true,
};

function TopSellingProduct({ product }) {
  return (
    <article className="top-selling-product">
      <div className="top-selling-product-image">
        <ProductLink id={product.id} className="home-product-image-link">
          <img src={product.image} alt={product.name} loading="lazy" />
        </ProductLink>
      </div>
      <div className="top-selling-product-info">
        <span className="top-selling-product-brand">{product.brand}</span>
        <h4><ProductLink id={product.id}>{product.name}</ProductLink></h4>
        <div
          className="top-selling-product-rating"
          aria-label="Rated 5 out of 5"
        >
          <span aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <FaStar key={index} />
            ))}
          </span>
          <small>({product.reviews})</small>
        </div>
        <div className="top-selling-product-prices">
          <strong>{formatProductPrice(product.price)}</strong>
          <del>{formatProductPrice(product.oldPrice)}</del>
        </div>
      </div>
    </article>
  );
}

function TopSellingSection() {
  const sliderRef = useRef(null);

  const showPreviousSlide = () => {
    if (sliderRef.current) {
      sliderRef.current.slickPrev();
    }
  };

  const showNextSlide = () => {
    if (sliderRef.current) {
      sliderRef.current.slickNext();
    }
  };

  return (
    <section className="top-selling-section">
      <div className="container">
        <div className="row top-selling-layout">
          <div className="col-12 col-lg-8 top-selling-list">
            <header className="top-selling-header">
              <div className="top-selling-heading heading">
                <h3>Top Selling Products</h3>
                <p>Popular picks customers love this month.</p>
              </div>
              <div className="top-selling-controls">
                <button
                  type="button"
                  aria-label="Previous products"
                  onClick={showPreviousSlide}
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  aria-label="Next products"
                  onClick={showNextSlide}
                >
                  &rsaquo;
                </button>
              </div>
            </header>

            <div
              className="top-selling-slider"
              aria-label="Top selling products"
            >
              <Slider {...sliderSettings} ref={sliderRef}>
                {productSlides.map((products, slideIndex) => (
                  <div className="top-selling-slide" key={slideIndex}>
                    <div className="top-selling-product-grid">
                      {products.map((product) => (
                        <TopSellingProduct
                          key={product.name}
                          product={product}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </Slider>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <aside
              className="top-selling-promo"
              style={{ backgroundImage: `url(${sellingBannerImage})` }}
            >
              <span className="top-selling-promo-badge">Editor's pick</span>
              <h3>
                Smartwatch made
                <br />
                for every day
              </h3>
              <p>Stay active, connected and in control.</p>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TopSellingSection;
