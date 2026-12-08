import { useEffect, useRef, useState } from "react";
import SliderModule from "react-slick";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import gamingImage from "../../assets/blog-3.jpg";
import homeImage from "../../assets/blog-4.jpg";
import pcImage from "../../assets/blog-5.jpg";
import healthTechImage from "../../assets/blog-1.jpg";
import aerospaceImage from "../../assets/blog-2.jpg";

const Slider = SliderModule.default;

const articles = [
  {
    category: "Gaming",
    title: "How a thoughtful setup can make gaming more immersive",
    image: gamingImage,
    alt: "A person relaxing in a modern workspace",
    date: "November 18, 2026",
    readTime: "5 Mins read",
  },
  {
    category: "Smart Home",
    title: "Simple technology ideas for a more comfortable home",
    image: homeImage,
    alt: "A calm, modern bedroom interior",
    date: "November 14, 2026",
    readTime: "4 Mins read",
  },
  {
    category: "Development",
    title: "A practical guide to choosing parts for your next PC",
    image: pcImage,
    alt: "A PC builder presenting a desktop computer",
    date: "November 09, 2026",
    readTime: "7 Mins read",
  },
  {
    category: "Technology",
    title: "How digital tools are changing modern health care",
    image: healthTechImage,
    alt: "A digital medical scan showing a pair of lungs",
    date: "November 02, 2026",
    readTime: "6 Mins read",
  },
  {
    category: "Innovation",
    title: "New ideas taking flight in aerospace engineering",
    image: aerospaceImage,
    alt: "A futuristic aircraft concept",
    date: "October 26, 2026",
    readTime: "5 Mins read",
  },
];

function getSlidesToShow() {
  if (window.innerWidth < 576) {
    return 1;
  }
  if (window.innerWidth < 992) {
    return 2;
  }
  if (window.innerWidth < 1200) {
    return 3;
  }
  return 4;
}

function NewsSection() {
  const sliderRef = useRef(null);
  const [slidesToShow, setSlidesToShow] = useState(getSlidesToShow);

  useEffect(() => {
    const updateSlidesToShow = () => setSlidesToShow(getSlidesToShow());
    window.addEventListener("resize", updateSlidesToShow);

    return () => window.removeEventListener("resize", updateSlidesToShow);
  }, []);

  const sliderSettings = {
    arrows: false,
    dots: false,
    infinite: articles.length > slidesToShow,
    autoplay: true,
    autoplaySpeed: 4000,
    slidesToShow,
    slidesToScroll: 1,
    speed: 300,
    touchMove: true,
    swipeToSlide: true,
  };

  const showPrevious = () => {
    if (sliderRef.current) {
      sliderRef.current.slickPrev();
    }
  };

  const showNext = () => {
    if (sliderRef.current) {
      sliderRef.current.slickNext();
    }
  };

  return (
    <section className="news-section">
      <div className="container">
        <header className="news-section-header">
          <div className="news-heading heading">
            <h3>Latest News &amp; Events</h3>
            <p>Fresh ideas, useful guides and stories from our community.</p>
          </div>
          <div className="news-slider-controls">
            <button
              type="button"
              aria-label="Previous articles"
              onClick={showPrevious}
            >
              <FaChevronLeft aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next articles" onClick={showNext}>
              <FaChevronRight aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="news-slider" role="region" aria-label="Latest articles">
          <Slider key={slidesToShow} {...sliderSettings} ref={sliderRef}>
            {articles.map((article) => (
              <div className="news-slide" key={article.title}>
                <article className="news-card">
                  <div className="news-card-image">
                    <img src={article.image} alt={article.alt} loading="lazy" />
                  </div>
                  <span className="news-card-category">{article.category}</span>
                  <h4>{article.title}</h4>
                  <div className="news-card-meta">
                    <time>{article.date}</time>
                    <span>{article.readTime}</span>
                  </div>
                </article>
              </div>
            ))}
          </Slider>
        </div>
      </div>
    </section>
  );
}

export default NewsSection;
