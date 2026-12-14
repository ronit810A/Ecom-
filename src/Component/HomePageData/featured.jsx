import { Link } from "react-router-dom";
import acerLogo from "../../assets/acer.svg";
import nokiaLogo from "../../assets/nokia.svg";
import asusLogo from "../../assets/assus.svg";
import casioLogo from "../../assets/casio.svg";
import dellLogo from "../../assets/dell.svg";
import vaioLogo from "../../assets/vaio.svg";
import SliderModule from "react-slick";
import laptopImage from "../../assets/featured01.png";
import controllerImage from "../../assets/featured02.png";
import phoneImage from "../../assets/featured03.png";
import cameraImage from "../../assets/featured04.png";
import watchImage from "../../assets/featured05.png";
import televisionImage from "../../assets/featured06.png";
import headphoneImage from "../../assets/featured07.png";
import tabletImage from "../../assets/featured08.png";

const Slider = SliderModule.default;
const brands = [
  { name: "Dell", logo: dellLogo },
  { name: "Panasonic" },
  { name: "VAIO", logo: vaioLogo },
  { name: "Acer", logo: acerLogo },
  { name: "Nokia", logo: nokiaLogo },
  { name: "ASUS", logo: asusLogo },
  { name: "Casio", logo: casioLogo },
];
const featuredCategories = [
  {
    name: "Laptop & PC",
    shopCategory: "Computers",
    image: laptopImage,
    backgroundColor: "#fff8f2",
  },
  {
    name: "Smart Phone",
    shopCategory: "Phones & Tablets",
    image: phoneImage,
    backgroundColor: "#f7f8f4",
  },
  {
    name: "Tablets",
    shopCategory: "Phones & Tablets",
    image: tabletImage,
    backgroundColor: "#f4f8fa",
  },
  {
    name: "Headphone",
    shopCategory: "TV & Audio",
    image: headphoneImage,
    backgroundColor: "#fbf5f2",
  },
  {
    name: "TV & Home Cinema",
    shopCategory: "TV & Audio",
    image: televisionImage,
    backgroundColor: "#f5f7f5",
  },
  {
    name: "Smartwatch",
    shopCategory: "Wearables",
    image: watchImage,
    backgroundColor: "#f8f6ef",
  },
  {
    name: "Smart Cameras",
    shopCategory: "Cameras",
    image: cameraImage,
    backgroundColor: "#f3f7f8",
  },
  {
    name: "Game Controller",
    shopCategory: "Gaming",
    image: controllerImage,
    backgroundColor: "#f8f4f2",
  },
];
const brandSliderSettings = {
  arrows: false,
  dots: false,
  infinite: true,
  autoplay: true,
  autoplaySpeed: 0,
  pauseOnHover: false,
  pauseOnFocus: false,
  speed: 5000,
  slidesToShow: 6,
  slidesToScroll: 1,
  swipeToSlide: true,
  cssEase: "linear",
  responsive: [
    { breakpoint: 1200, settings: { slidesToShow: 6 } },
    { breakpoint: 992, settings: { slidesToShow: 5 } },
    { breakpoint: 768, settings: { slidesToShow: 4 } },
    { breakpoint: 576, settings: { slidesToShow: 3 } },
  ],
};

function FeaturedSection() {
  return (
    <section className="featured-section">
      <div className="container">
        <div className="featured-container">
          <div className="row align-items-center">
            <div className="col-lg-5">
              <div className="featured-heading heading">
                <h3>Featured Categories</h3>
                <p>
                  Choose your necessary products from this feature categories.
                </p>
              </div>
            </div>

            <div className="col-lg-7">
              <div
                className="featured-brand-strip"
                role="region"
                aria-label="Featured brands"
              >
                <Slider {...brandSliderSettings}>
                  {brands.map(({ name, logo }) => (
                    <div className="featured-brand-slide" key={name}>
                      {logo ? (
                        <img
                          className="featured-brand-logo"
                          src={logo}
                          alt={name}
                        />
                      ) : (
                        <span className="featured-brand">{name}</span>
                      )}
                    </div>
                  ))}
                </Slider>
              </div>
            </div>
          </div>
        </div>

        <div className="row featured-category-grid">
          {featuredCategories.map((category) => (
            <div
              className="col-6 col-lg-3 featured-category-col"
              key={category.name}
            >
              <article
                className="featured-category-card"
                style={{ backgroundColor: category.backgroundColor }}
              >
                <div className="featured-category-image">
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                  />
                </div>
                <h4>{category.name}</h4>
                <Link className="featured-category-button" to={`/shop?category=${encodeURIComponent(category.shopCategory)}`}>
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
