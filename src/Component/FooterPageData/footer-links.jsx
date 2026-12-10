import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowUp,
  FaChevronRight,
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaTwitter,
} from "react-icons/fa";
import appStoreImage from "../../assets/appstore.png";
import googlePlayImage from "../../assets/google-play.png";

const footerColumns = [
  {
    title: "Make Money with Us",
    links: [
      "Mission & Vision",
      "Our Team",
      "Careers",
      "Press & Media",
      "Advertising",
      "Testimonials",
    ],
  },
  {
    title: "Company",
    links: [
      "Our Blog",
      "Plans & Pricing",
      "Knowledge Base",
      "Cookie Policy",
      "Office Center",
      "News & Events",
    ],
  },
  {
    title: "My account",
    links: [
      "FAQs",
      "Editor Help",
      "Community",
      "Live Chatting",
      "Contact Us",
      "Support Center",
    ],
  },
];

function FooterLinksSection() {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const updateBackToTopVisibility = () => {
      const banner = document.querySelector(".banner-section");
      const bannerBottom = banner
        ? banner.offsetTop + banner.offsetHeight
        : window.innerHeight;

      setShowBackToTop(window.scrollY >= bannerBottom);
    };

    updateBackToTopVisibility();
    window.addEventListener("scroll", updateBackToTopVisibility, {
      passive: true,
    });
    window.addEventListener("resize", updateBackToTopVisibility);

    return () => {
      window.removeEventListener("scroll", updateBackToTopVisibility);
      window.removeEventListener("resize", updateBackToTopVisibility);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="footer-links-section">
      <div className="container">
        <div className="row footer-links-container">
          <div className="col-12 col-md-6 col-lg-3 footer-contact-column">
            <h3>Contact</h3>
            <address>
              <p>
                <strong>Address:</strong> 502 New Design Str, Melbourne,
                <br />
                San Francisco, CA 94110, United States
              </p>
              <p>
                <strong>Phone:</strong> (+91) 8219606863
              </p>
              <p>
                <strong>E-mail:</strong> ronit810a@gmail.com
              </p>
              <p>
                <strong>Hours:</strong> 8:00 - 17:00, Mon - Sat
              </p>
            </address>
            <div
              className="footer-social-links"
              aria-label="Social media links"
            >
              <a href="#facebook" aria-label="Facebook">
                <FaFacebookF />
              </a>
              <a href="#instagram" aria-label="Instagram">
                <FaInstagram />
              </a>
              <a href="#twitter" aria-label="Twitter">
                <FaTwitter />
              </a>
              <a href="#linkedin" aria-label="LinkedIn">
                <FaLinkedinIn />
              </a>
            </div>
          </div>

          {footerColumns.map((column) => (
            <div
              className="col-6 col-md-4 col-lg-2 footer-link-column"
              key={column.title}
            >
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link}>
                    {link === "Careers" ? (
                      <Link to="/careers">
                        <FaChevronRight aria-hidden="true" />
                        {link}
                      </Link>
                    ) : (
                      <a href={`#${link.toLowerCase().replaceAll(" ", "-")}`}>
                        <FaChevronRight aria-hidden="true" />
                        {link}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-12 col-md-6 col-lg-3 footer-app-column">
            <h3>App &amp; Payment</h3>
            <p>
              Download our Apps and get extra 15%
              <br />
              Discount on your first Order..!
            </p>
            <div className="footer-app-links">
              <a href="#app-store" aria-label="Download on the App Store">
                <img src={appStoreImage} alt="Available on the App Store" />
              </a>
              <a href="#google-play" aria-label="Get it on Google Play">
                <img src={googlePlayImage} alt="Get it on Google Play" />
              </a>
            </div>
            <h4>Secured Payment Gateways</h4>
            <div
              className="footer-payment-gateways"
              aria-label="Payment methods"
            >
              <span className="payment visa">VISA</span>
              <span className="payment mastercard">MC</span>
              <span className="payment maestro">Maestro</span>
              <span className="payment amex">AMEX</span>
            </div>
          </div>
        </div>
      </div>

      <button
        className={`back-to-top${showBackToTop ? " back-to-top--visible" : ""}`}
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top"
      >
        <FaArrowUp />
      </button>
    </section>
  );
}

export default FooterLinksSection;
