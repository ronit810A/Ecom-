import { useEffect, useRef, useState } from "react";
import SliderModule from "react-slick";
import { FaArrowRight, FaStar } from "react-icons/fa";
import consoleImage from "../../assets/imgsp1.png";
import appleWatchImage from "../../assets/imgsp6.png";
import imacCardImage from "../../assets/imgsp3.png";
import headphonesImage from "../../assets/imgsp4.png";
import macbookImage from "../../assets/imgsp5.png";
import featuredDesktopImage from "../../assets/featured01.png";

const Slider = SliderModule.default;

const dealProducts = [
  {
    brand: "Sony",
    name: "PlayStation Console with Wireless Controller",
    image: consoleImage,
    price: "$499.99",
    oldPrice: "$599.99",
    priceValue: 499.99,
    available: 200,
    sold: 150,
    features: [
      "Wireless controller included",
      "Smooth, responsive gameplay",
      "Made for your entertainment setup",
    ],
  },
  {
    brand: "Apple",
    name: "Apple Watch Series 8 GPS Smart Watch",
    image: appleWatchImage,
    price: "$530.30",
    oldPrice: "$560.60",
    priceValue: 530.3,
    available: 180,
    sold: 80,
    features: [
      "GPS and health monitoring",
      "Track daily activity and workouts",
      "Comfortable all-day fit",
    ],
  },
  {
    brand: "Apple",
    name: "iMac Retina 5K Desktop Computer",
    image: imacCardImage,
    price: "$2856.30",
    oldPrice: "$3225.60",
    priceValue: 2856.3,
    available: 568,
    sold: 289,
    features: [
      "27-inch Retina 5K display",
      "Fast, responsive performance",
      "Designed for work and creativity",
    ],
  },
  {
    brand: "Philips",
    name: "Wireless Over-Ear Headphones",
    image: headphonesImage,
    price: "$154.03",
    oldPrice: "$162.50",
    priceValue: 154.03,
    available: 230,
    sold: 110,
    features: [
      "Wireless Bluetooth listening",
      "Soft, cushioned ear cups",
      "Long-lasting battery",
    ],
  },
  {
    brand: "Apple",
    name: "MacBook Air with M1 Chip",
    image: macbookImage,
    price: "$999.00",
    oldPrice: "$1199.00",
    priceValue: 999,
    available: 130,
    sold: 74,
    features: [
      "Apple M1 performance",
      "Lightweight, portable design",
      "All-day battery life",
    ],
  },
  {
    brand: "Apple",
    name: "Professional Desktop Workstation",
    image: featuredDesktopImage,
    price: "$3999.00",
    oldPrice: "$4299.00",
    priceValue: 3999,
    available: 45,
    sold: 12,
    features: [
      "Powerful desktop performance",
      "High-resolution display",
      "Built for demanding workflows",
    ],
  },
];

const dealsByPrice = [...dealProducts].sort(
  (first, second) => first.priceValue - second.priceValue,
);
const initialDealIndex = dealsByPrice.findIndex(
  (product) => product.name === "iMac Retina 5K Desktop Computer",
);

const featureSettings = {
  arrows: false,
  dots: true,
  infinite: true,
  initialSlide: initialDealIndex,
  slidesToShow: 1,
  slidesToScroll: 1,
};

function DealCountdown({ remainingSeconds }) {
  const countdownParts = [
    { label: "Day", value: Math.floor(remainingSeconds / 86400) },
    { label: "Hour", value: Math.floor((remainingSeconds % 86400) / 3600) },
    { label: "Min", value: Math.floor((remainingSeconds % 3600) / 60) },
    { label: "Sec", value: remainingSeconds % 60 },
  ];

  return (
    <div
      className="deal-countdown"
      role="timer"
      aria-label="Deal time remaining"
    >
      {countdownParts.map(({ label, value }) => (
        <div className="deal-countdown-part" key={label}>
          <span>{String(value).padStart(2, "0")}</span>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}

function DealProductCard({ product, isSelected }) {
  return (
    <article
      className={`deal-product-card${isSelected ? " deal-product-card--selected" : ""}`}
      aria-current={isSelected ? "true" : undefined}
    >
      <div className="deal-product-image">
        <span className="deal-product-discount">-17%</span>
        <img src={product.image} alt={product.name} loading="lazy" />
      </div>
      <div className="deal-product-info">
        <span className="deal-product-brand">{product.brand}</span>
        <h3>{product.name}</h3>
        <div className="deal-product-rating" aria-label="Rated 5 out of 5">
          <span aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <FaStar key={index} />
            ))}
          </span>
          <small>(65)</small>
        </div>
        <div className="deal-product-prices">
          <strong>{product.price}</strong>
          <del>{product.oldPrice}</del>
        </div>
        <button className="deal-add-to-cart" type="button">
          Add To Cart
        </button>
        <ul className="deal-product-features">
          <li>Quality design and reliable performance</li>
          <li>Special price for a limited time</li>
        </ul>
      </div>
    </article>
  );
}

function DealsSection() {
  const [remainingSeconds, setRemainingSeconds] = useState(86400);
  const [selectedDealIndex, setSelectedDealIndex] = useState(initialDealIndex);
  const featureSliderRef = useRef(null);
  const selectedProduct = dealsByPrice[selectedDealIndex];
  const selectedPriceProgress =
    (selectedDealIndex / (dealsByPrice.length - 1)) * 100;

  const handlePriceChange = (event) => {
    const nextIndex = Number(event.target.value);
    setSelectedDealIndex(nextIndex);
    if (featureSliderRef.current) {
      featureSliderRef.current.slickGoTo(nextIndex);
    }
  };

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setRemainingSeconds((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, []);

  return (
    <section className="deals-section">
      <div className="container">
        <header className="deals-section-header">
          <div className="deals-heading heading">
            <h3>Latest Deals</h3>
            <p>Offers on hand-picked tech this week.</p>
          </div>
          <div className="deals-header-actions">
            <div className="deals-header-countdown">
              <strong>Hurry up!</strong>
              <span>Offer ends in:</span>
              <DealCountdown remainingSeconds={remainingSeconds} />
            </div>
            <a className="deals-view-all" href="#deal-products">
              View deals <FaArrowRight aria-hidden="true" />
            </a>
          </div>
        </header>

        <div className="deals-content">
          <article className="deal-feature-card">
            <div className="deal-feature-ribbon">Limited deal</div>
            <div
              className="deal-feature-slider"
              role="region"
              aria-label="Featured deal products"
            >
              <Slider
                {...featureSettings}
                ref={featureSliderRef}
                afterChange={setSelectedDealIndex}
              >
                {dealsByPrice.map((product) => (
                  <div className="deal-feature-slide" key={product.name}>
                    <img src={product.image} alt={product.name} />
                  </div>
                ))}
              </Slider>
            </div>

            <div className="deal-feature-offer">
              <h3>Special Offer</h3>
              <p>Limited-time savings on selected devices</p>
              <DealCountdown remainingSeconds={remainingSeconds} />
            </div>

            <div className="deal-feature-product">
              <span>{selectedProduct.brand}</span>
              <h4>{selectedProduct.name}</h4>
              <div
                className="deal-product-rating"
                aria-label="Rated 5 out of 5"
              >
                <span aria-hidden="true">
                  {Array.from({ length: 5 }, (_, index) => (
                    <FaStar key={index} />
                  ))}
                </span>
                <small>(65)</small>
              </div>
              <div className="deal-feature-price">
                <strong>{selectedProduct.price}</strong>
                <del>{selectedProduct.oldPrice}</del>
              </div>
              <div className="deal-price-range">
                <label htmlFor="deal-price-range">
                  Adjust the slider to choose a deal
                </label>
                <input
                  id="deal-price-range"
                  className="deal-price-range-input"
                  type="range"
                  min="0"
                  max={dealsByPrice.length - 1}
                  step="1"
                  value={selectedDealIndex}
                  style={{ "--range-progress": `${selectedPriceProgress}%` }}
                  aria-label="Select a deal by price"
                  aria-valuetext={`${selectedProduct.name}, ${selectedProduct.price}`}
                  onChange={handlePriceChange}
                />
                <div className="deal-price-range-labels">
                  <span>{dealsByPrice[0].price}</span>
                  <span>{dealsByPrice[dealsByPrice.length - 1].price}</span>
                </div>
              </div>
              <ul className="deal-product-features">
                {selectedProduct.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
          </article>

          <div className="deal-products-grid" id="deal-products">
            {dealProducts.map((product) => (
              <DealProductCard
                key={product.name}
                product={product}
                isSelected={product === selectedProduct}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default DealsSection;
