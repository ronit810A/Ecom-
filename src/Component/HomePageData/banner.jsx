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
  },
  {
    subtitle: "Trending Now",
    title: "Big Sale 25%",
    heading: "Laptop & PC",
    description:
      "Curabitur id lectus in felis hendrerit efficitur quis quis lectus. Donec sollicitudin elit eu ipsum maximus blandit. Curabitur blandit tempus consectetur.",
    slideClass: "hero-slide-b",
  },
  {
    subtitle: "Top Sale This Month",
    title: "Hot Collection",
    heading: "Virtual glasses",
    description:
      "Curabitur id lectus in felis hendrerit efficitur quis quis lectus. Donec sollicitudin elit eu ipsum maximus blandit. Curabitur blandit tempus consectetur.",
    slideClass: "hero-slide-c",
  },
];
function BannerSection() {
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
                  {slides.map((item, index) => (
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
                            <button className="shop-btn">Shop now</button>

                            <button className="learn-btn">Learn more</button>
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
                    <h3>Apple Watch Serial 7</h3>
                    <p>
                      Don&apos;t miss the last<br></br> opportunity.
                    </p>
                    <button className="promo-card-button" type="button">
                      Shop now <span aria-hidden="true">&rsaquo;</span>
                    </button>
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
                    <button className="promo-card-button" type="button">
                      Shop now <span aria-hidden="true">&rsaquo;</span>
                    </button>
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
