import DiscountBadge from "../DiscountBadge";
import useProducts from "../../hooks/useProducts";
import { formatProductPrice } from "../../data/product";
import ProductLink from "../ProductPageData/product-link";
import { useEffect, useRef, useState } from "react";
import SliderModule from "react-slick";
import { FaArrowRight, FaStar } from "react-icons/fa";

const Slider = SliderModule.default;

const featureSettings = {
  arrows: false,
  dots: true,
  infinite: true,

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

function DealProductCard({ product, isSelected, addToCart }) {
  return (
    <article
      className={`deal-product-card${isSelected ? " deal-product-card--selected" : ""}`}
      aria-current={isSelected ? "true" : undefined}
    >
      <div className="deal-product-image">
        <DiscountBadge product={product} className="deal-product-discount" />
        <ProductLink id={product.id} className="home-product-image-link">
          <img src={product.image} alt={product.name} loading="lazy" />
        </ProductLink>
      </div>
      <div className="deal-product-info">
        <span className="deal-product-brand">{product.brand}</span>
        <h3><ProductLink id={product.id}>{product.name}</ProductLink></h3>
        <div className="deal-product-rating">
          <span aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <FaStar key={index} />
            ))}
          </span>
          {product.reviewCount != null && <small>({product.reviewCount})</small>}
        </div>
        <div className="deal-product-prices">
          <strong>{formatProductPrice(product.price)}</strong>
          {product.price != null && product.oldPrice > product.price && <del>{formatProductPrice(product.oldPrice)}</del>}
        </div>
        <button className="deal-add-to-cart" type="button" disabled={product.price == null || !product.remaining} onClick={() => addToCart(product.id)}>
          {product.stock == null ? "Stock unavailable" : !product.stock ? "Out of stock" : "Add To Cart"}
        </button>
        <ul className="deal-product-features">
          <li>Quality design and reliable performance</li>
          <li>Special price for a limited time</li>
        </ul>
      </div>
    </article>
  );
}

function DealsSection({ addToCart }) {
  const products = useProducts();
  const dealProducts = products.filter((product) => product.section === "dealProducts");
  const [remainingSeconds, setRemainingSeconds] = useState(86400);
  const [selectedDealIndex, setSelectedDealIndex] = useState(0);
  const featureSliderRef = useRef(null);
  const dealsByPrice = [...dealProducts].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  const selectedProduct = dealsByPrice[Math.min(selectedDealIndex, Math.max(0, dealsByPrice.length - 1))];
  const selectedPriceProgress =
    (selectedDealIndex / Math.max(1, dealsByPrice.length - 1)) * 100;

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

  if (!selectedProduct) return null;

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
                  <div className="deal-feature-slide position-relative" key={product.name}>
                    <DiscountBadge product={product} className="deal-product-discount" />
                    <ProductLink id={product.id} className="home-product-image-link">
                      <img src={product.image} alt={product.name} />
                    </ProductLink>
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
              <h4><ProductLink id={selectedProduct.id}>{selectedProduct.name}</ProductLink></h4>
              <div
                className="deal-product-rating"
              >
                <span aria-hidden="true">
                  {Array.from({ length: 5 }, (_, index) => (
                    <FaStar key={index} />
                  ))}
                </span>
                {selectedProduct.reviewCount != null && <small>({selectedProduct.reviewCount})</small>}
              </div>
              <div className="deal-feature-price">
                <strong>{formatProductPrice(selectedProduct.price)}</strong>
                {selectedProduct.price != null && selectedProduct.oldPrice > selectedProduct.price && <del>{formatProductPrice(selectedProduct.oldPrice)}</del>}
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
                  aria-valuetext={`${selectedProduct.name}, ${formatProductPrice(selectedProduct.price)}`}
                  onChange={handlePriceChange}
                />
                <div className="deal-price-range-labels">
                  <span>{formatProductPrice(dealsByPrice[0].price)}</span>
                  <span>{formatProductPrice(dealsByPrice[dealsByPrice.length - 1].price)}</span>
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
                addToCart={addToCart}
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
