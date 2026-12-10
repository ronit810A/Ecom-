import {
  FaChevronDown,
  FaHeart,
  FaShoppingCart,
  FaSyncAlt,
  FaUser,
} from "react-icons/fa";
import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.svg";
import "../../Css/header.css";

const categories = [
  "All categories",
  "Computers & Accessories",
  "Cell Phones",
  "Gaming Gadgets",
  "Smart watches",
  "Headphones",
];

const navigationLinks = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Vendors", href: "/vendors" },
  { label: "Blog", href: "/blog" },
  { label: "Contact Us", href: "/contact-us" },
];

const pageLinks = [
  { label: "About Us", to: "/about-us" },
  { label: "Contact Us", to: "/contact-us" },
  { label: "Careers", to: "/careers" },
  { label: "Term and Condition", to: "/terms-and-conditions" },
  { label: "Register", to: "/register" },
  { label: "Login", to: "/login" },
  { label: "Error 404", to: "/404" },
];

function HeaderNav() {
  const [pagesOpen, setPagesOpen] = useState(false);

  return (
    <header className="store-header-nav">
      <Link className="store-header-brand" to="/" aria-label="Ecom home">
        <img src={logo} alt="Ecom" />
      </Link>

      <form className="store-header-search" role="search">
        <label className="store-header-search-category">
          <span className="visually-hidden">Search category</span>
          <select defaultValue={categories[0]}>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
          <FaChevronDown aria-hidden="true" />
        </label>
        <input
          type="search"
          name="q"
          aria-label="Search for items"
          placeholder="Search for items"
        />
      </form>

      <nav className="store-header-links" aria-label="Main navigation">
        {navigationLinks.slice(0, 3).map(({ label, href }) => (
          <Link to={href} key={label}>
            {label}
          </Link>
        ))}
        <div className={`store-header-page-menu ${pagesOpen ? "is-open" : ""}`}>
          <button
            className="store-header-page-trigger"
            type="button"
            aria-expanded={pagesOpen}
            aria-haspopup="true"
            onClick={() => setPagesOpen((open) => !open)}
            onBlur={(event) => {
              if (
                !event.currentTarget.parentElement.contains(event.relatedTarget)
              ) {
                setPagesOpen(false);
              }
            }}
          >
            Pages <FaChevronDown aria-hidden="true" />
          </button>
          <div className="store-header-page-dropdown">
            {pageLinks.map(({ label, to }) => (
              <Link key={to} to={to} onClick={() => setPagesOpen(false)}>
                {label}
              </Link>
            ))}
          </div>
        </div>
        {navigationLinks.slice(3).map(({ label, href }) => (
          <Link to={href} key={label}>
            {label}
          </Link>
        ))}
      </nav>

      <nav className="store-header-actions" aria-label="Account and shopping">
        <Link to="/login" aria-label="Account">
          <FaUser aria-hidden="true" />
        </Link>
        <a
          className="store-header-action-badged"
          href="#wishlist"
          aria-label="Wishlist, 5 items"
        >
          <FaHeart aria-hidden="true" />
          <span>5</span>
        </a>
        <a
          className="store-header-action-badged"
          href="#cart"
          aria-label="Shopping cart, 2 items"
        >
          <FaShoppingCart aria-hidden="true" />
          <span>2</span>
        </a>
        <a href="#compare" aria-label="Compare products">
          <FaSyncAlt aria-hidden="true" />
        </a>
      </nav>
    </header>
  );
}

export default HeaderNav;
