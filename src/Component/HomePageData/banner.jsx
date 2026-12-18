import useProducts from "../../hooks/useProducts";
import { Link } from "react-router-dom";
import ProductLink from "../ProductPageData/product-link";
import React from "react";
import SliderModule from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

import "bootstrap/dist/css/bootstrap.min.css";

const Slider = SliderModule.default;

const slides = [
  {
    subtitle: "Hot Right Now",
    title: "Sale Up to 50% Off",
    heading: "Mobile Devices",
    description:
      "Curabitur id lectus in felis hendrerit efficitur quis quis lectus. Donec sollicitudin elit eu ipsum maximus blandit. Curabitur blandit tempus consectetur.",
    slideClass: "hero-slide-a",
    productId: 506,
  },
  {
    subtitle: "Trending Now",
    title: "Big Sale 25%",
    heading: "Laptop & PC",
    description:
      "Curabitur id lectus in felis hendrerit efficitur quis quis lectus. Donec sollicitudin elit eu ipsum maximus blandit. Curabitur blandit tempus consectetur.",
    slideClass: "hero-slide-b",
    productId: 201,
  },
  {
    subtitle: "Top Sale This Month",
    title: "Hot Collection",
    heading: "Virtual glasses",
    description:
      "Curabitur id lectus in felis hendrerit efficitur quis quis lectus. Donec sollicitudin elit eu ipsum maximus blandit. Curabitur blandit tempus consectetur.",
    slideClass: "hero-slide-c",
    productId: 509,
  },
];
function BannerSection() {
  const products = useProducts();
  const dynamicSlides = slides.map((slide) => {
    const product = products.find(
      (product) => Number(product.id) === slide.productId,
    );

    return {
      ...slide,
      category: product?.category || "",
    };
  });
  const p501 = products.find((product) => Number(product.id) === 501);
  const settings = {
    dots: true,
    infinite: true,
    speed: 800,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 9000,
    pauseOnHover: false,
    arrows: false,
    fade: true,
    cssEase: "ease-in-out",
  };
  return (
    <section className="banner-section">
      <div className="container">
        <div className="banner-container">
          <div className="row">
            <div className="col-lg-8">
              <div className="hero-slider-section">
                <Slider {...settings}>
                  {dynamicSlides.map((item, index) => (
                    <div key={index}>
                      <div className={`hero-slide ${item.slideClass}`}>
                        <div className="hero-content">
                          <span className="hero-subtitle">{item.subtitle}</span>

                          <h2>{item.title}</h2>

                          <h1>{item.heading}</h1>
                          <div className="row">
                            <div className="col-lg-5">
                              <p>{item.description}</p>
                            </div>
                          </div>
                          <div className="hero-buttons">
                            <Link
                              className="shop-btn"
                              to={
                                item.category
                                  ? `/shop?category=${encodeURIComponent(item.category)}`
                                  : "/shop"
                              }
                            >
                              Shop now
                            </Link> 

                            <Link className="learn-btn" to="/about-us">
                              Learn more
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </Slider>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="promo-cards">
                <article className="promo-card promo-card--watch">
                  <div className="promo-card-content">
                    <span className="promo-card-kicker">
                      <span>10%</span> SALE OFF
                    </span>
                    <h3>
                      <ProductLink id={501} className="home-promo-product-link">
                        {p501?.name ?? <> Apple Watch Series 7 </>}
                      </ProductLink>
                    </h3>
                    <p>
                      Don&apos;t miss the last<br></br> opportunity.
                    </p>
                    <ProductLink id={501} className="promo-card-button">
                      Shop now <span aria-hidden="true">&rsaquo;</span>
                    </ProductLink>
                  </div>
                </article>

                <article className="promo-card promo-card--devices">
                  <div className="promo-card-content-b">
                    <span className="promo-card-kicker-b">
                      LATEST COLLECTION
                    </span>
                    <h3>Apple Devices &amp; Software</h3>
                    <p>
                      Don&apos;t miss the last <br></br>opportunity.
                    </p>
                    <Link className="promo-card-button" to="/shop?brand=Apple">
                      Shop now <span aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default BannerSection;
