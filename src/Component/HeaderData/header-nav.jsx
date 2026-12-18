import { useAuth } from "../../hooks/auth";
import useCategories from "../../hooks/useCategories";
import {
  FaBars,
  FaChevronDown,
  FaHeart,
  FaShoppingCart,
  FaSyncAlt,
  FaTimes,
  FaUser,
} from "react-icons/fa";
import { FiSearch } from "react-icons/fi";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../assets/logo.svg";
import "../../Css/header.css";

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

function HeaderNav({ wishlistCount, cartCount }) {
  const { user } = useAuth();
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useCategories();
  const accountPath = user?.role === "admin" ? "/admin" : "/account";
  const links = user
    ? pageLinks
        .filter((link) => link.to !== "/register")
        .map((link) =>
          link.to === "/login"
            ? { label: "My account", to: accountPath }
            : link,
        )
    : pageLinks;
  const navigate = useNavigate();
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
      <Link
        className="store-header-brand"
        to="/"
        aria-label="Ecom home"
        onClick={closeMenu}
      >
        <img src={logo} alt="Ecom" />
      </Link>
      <button
        className="store-header-menu-toggle"
        type="button"
        ref={menuToggle}
        aria-expanded={menuOpen}
        aria-controls="store-main-navigation"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
      >
        {menuOpen ? (
          <FaTimes aria-hidden="true" />
        ) : (
          <FaBars aria-hidden="true" />
        )}
      </button>

      <form
        className="store-header-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const params = new URLSearchParams();
          const query = data.get("q").trim();
          if (query) params.set("q", query);
          if (data.get("category"))
            params.set("category", data.get("category"));
          navigate({ pathname: "/shop", search: params.toString() });
          closeMenu();
        }}
      >
        <label className="store-header-search-category">
          <span className="visually-hidden">Search category</span>
          <select name="category" defaultValue="">
            <option value="">All categories</option>

            {categoriesLoading && (
              <option disabled>Loading categories...</option>
            )}

            {categoriesError && (
              <option disabled>Unable to load categories</option>
            )}

            {!categoriesLoading &&
              !categoriesError &&
              categories.map((category) => (
                <option key={category.id} value={category.name}>
                  {category.name}
                </option>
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
        <button
          className="store-header-search-submit"
          type="submit"
          aria-label="Search products"
        >
          <FiSearch aria-hidden="true" />
        </button>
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
          <div
            id="store-page-navigation"
            className="store-header-page-dropdown"
          >
            {links.map(({ label, to }) => (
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
        <Link
          to={user ? accountPath : "/login"}
          aria-label="Account"
          onClick={closeMenu}
        >
          <FaUser aria-hidden="true" />
        </Link>
        <Link
          className="store-header-action-badged"
          to="/wishlist"
          onClick={closeMenu}
          aria-label={`Wishlist, ${wishlistCount} items`}
        >
          <FaHeart aria-hidden="true" />
          <span>{wishlistCount}</span>
        </Link>
        <Link
          className="store-header-action-badged"
          to="/cart"
          onClick={closeMenu}
          aria-label={`Shopping cart, ${cartCount} items`}
        >
          <FaShoppingCart aria-hidden="true" />
          <span>{cartCount}</span>
        </Link>
        <Link to="/compare" aria-label="Compare products" onClick={closeMenu}>
          <FaSyncAlt aria-hidden="true" />
        </Link>
      </nav>
    </header>
  );
}

export default HeaderNav;
