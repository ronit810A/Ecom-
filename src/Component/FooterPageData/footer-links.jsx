import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowUp, FaChevronRight } from "react-icons/fa";

const footerColumns = [
  {
    title: "Company",
    links: [
      ["About Us", "/about-us"],
      ["Our Team", "/about-us#team"],
      ["Careers", "/careers"],
      ["Our Blog", "/blog"],
      ["Terms and Conditions", "/terms-and-conditions"],
    ],
  },
  {
    title: "Shopping",
    links: [
      ["Shop", "/shop"],
      ["Vendors", "/vendors"],
      ["Compare Products", "/compare"],
      ["Open a Shop", "/vendors#open-shop"],
    ],
  },
  {
    title: "My Account",
    links: [
      ["Sign In", "/login"],
      ["Register", "/register"],
      ["Wishlist", "/wishlist"],
      ["Cart", "/cart"],
      ["Contact Us", "/contact-us"],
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
            <Link to="/contact-us#contact-form">Contact our team</Link>
          </div>

          {footerColumns.map((column) => (
            <div
              className="col-6 col-md-4 col-lg-2 footer-link-column"
              key={column.title}
            >
              <h3>{column.title}</h3>
              <ul>
                {column.links.map(([label, to]) => (
                  <li key={label}>
                    <Link to={to}>
                      <FaChevronRight aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-12 col-md-6 col-lg-3 footer-app-column">
            <h3>Payment Methods</h3>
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
