import {
  FaBars,
  FaChevronDown,
  FaHeart,
  FaShoppingCart,
  FaSyncAlt,
  FaTimes,
  FaUser,
} from "react-icons/fa";
import { useRef, useState } from "react";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef(null);

  function closeMenu() {
    setPagesOpen(false);
    setMenuOpen(false);
  }

  return (
    <header
      className="store-header-nav"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menuOpen) return;
        closeMenu();
        menuToggle.current.focus();
      }}
    >
      <Link className="store-header-brand" to="/" aria-label="Ecom home" onClick={closeMenu}>
        <img src={logo} alt="Ecom" />
      </Link>
      <button
        className="store-header-menu-toggle"
        type="button"
        ref={menuToggle}
        aria-expanded={menuOpen}
        aria-controls="store-main-navigation"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        onClick={() => menuOpen ? closeMenu() : setMenuOpen(true)}
      >
        {menuOpen ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />}
      </button>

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

      <nav
        id="store-main-navigation"
        className={`store-header-links ${menuOpen ? "is-open" : ""}`}
        aria-label="Main navigation"
      >
        {navigationLinks.slice(0, 3).map(({ label, href }) => (
          <Link to={href} key={label} onClick={closeMenu}>
            {label}
          </Link>
        ))}
        <div className={`store-header-page-menu ${pagesOpen ? "is-open" : ""}`}>
          <button
            className="store-header-page-trigger"
            type="button"
            aria-expanded={pagesOpen}
            aria-controls="store-page-navigation"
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
          <div id="store-page-navigation" className="store-header-page-dropdown">
            {pageLinks.map(({ label, to }) => (
              <Link key={to} to={to} onClick={closeMenu}>
                {label}
              </Link>
            ))}
          </div>
        </div>
        {navigationLinks.slice(3).map(({ label, href }) => (
          <Link to={href} key={label} onClick={closeMenu}>
            {label}
          </Link>
        ))}
      </nav>

      <nav className="store-header-actions" aria-label="Account and shopping">
        <Link to="/login" aria-label="Account" onClick={closeMenu}>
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
