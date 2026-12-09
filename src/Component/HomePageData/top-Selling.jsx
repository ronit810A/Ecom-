import { useRef } from "react";
import SliderModule from "react-slick";
import { FaStar } from "react-icons/fa";
import watchImage from "../../assets/imgsp6.png";
import headphonesImage from "../../assets/imgsp4.png";
import playstationImage from "../../assets/imgsp1.png";
import macbookImage from "../../assets/imgsp5.png";
import cameraImage from "../../assets/imgsp7.png";
import imacImage from "../../assets/imgsp3.png";
import laptopImage from "../../assets/featured01.png";
import controllerImage from "../../assets/controller.png";
import phoneImage from "../../assets/featured03.png";
import televisionImage from "../../assets/featured06.png";
import audioImage from "../../assets/featured07.png";
import tabletImage from "../../assets/featured08.png";
import sellingBannerImage from "../../assets/bg-topsell.png";

const Slider = SliderModule.default;

const topSellingProducts = [
  {
    brand: "Apple",
    name: "Apple Watch Series 8 GPS Smart Watch",
    image: watchImage,
    price: "$530.30",
    oldPrice: "$560.60",
    reviews: 65,
  },
  {
    brand: "Philips",
    name: "H4205 On-Ear Wireless Headphones with 32mm",
    image: headphonesImage,
    price: "$154.03",
    oldPrice: "$162.50",
    reviews: 82,
  },
  {
    brand: "Sony",
    name: "PlayStation 4 Console with Wireless Controller",
    image: playstationImage,
    price: "$299.99",
    oldPrice: "$349.99",
    reviews: 76,
  },
  {
    brand: "Apple",
    name: "MacBook Air Laptop with Apple M1 Chip",
    image: macbookImage,
    price: "$999.00",
    oldPrice: "$1199.00",
    reviews: 54,
  },
  {
    brand: "Kami Tech",
    name: "Kami by YI 1080p Home Security Camera",
    image: cameraImage,
    price: "$156.30",
    oldPrice: "$250.60",
    reviews: 43,
  },
  {
    brand: "Apple",
    name: "iMac Retina 5K Desktop with 256GB SSD",
    image: imacImage,
    price: "$2856.30",
    oldPrice: "$3225.60",
    reviews: 65,
  },
  {
    brand: "Microsoft",
    name: "Surface Laptop 5 with 16GB RAM",
    image: laptopImage,
    price: "$1299.00",
    oldPrice: "$1499.00",
    reviews: 48,
  },
  {
    brand: "Microsoft",
    name: "Xbox Wireless Controller - Aqua Shift",
    image: controllerImage,
    price: "$69.99",
    oldPrice: "$79.99",
    reviews: 88,
  },
  {
    brand: "Samsung",
    name: "Galaxy S24 Smartphone with AMOLED Display",
    image: phoneImage,
    price: "$799.00",
    oldPrice: "$899.00",
    reviews: 71,
  },
  {
    brand: "Samsung",
    name: "55-inch 4K UHD Smart TV with HDR",
    image: televisionImage,
    price: "$499.00",
    oldPrice: "$599.00",
    reviews: 39,
  },
  {
    brand: "Sony",
    name: "Wireless Noise Cancelling Over-Ear Headphones",
    image: audioImage,
    price: "$229.00",
    oldPrice: "$279.00",
    reviews: 56,
  },
  {
    brand: "Lenovo",
    name: "Tab P12 Pro 12.6-inch Android Tablet",
    image: tabletImage,
    price: "$449.00",
    oldPrice: "$529.00",
    reviews: 31,
  },
];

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
        <img src={product.image} alt={product.name} loading="lazy" />
      </div>
      <div className="top-selling-product-info">
        <span className="top-selling-product-brand">{product.brand}</span>
        <h4>{product.name}</h4>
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
          <strong>{product.price}</strong>
          <del>{product.oldPrice}</del>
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
