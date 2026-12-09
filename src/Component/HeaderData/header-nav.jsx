import {
  FaChevronDown,
  FaHeart,
  FaShoppingCart,
  FaSyncAlt,
  FaUser,
} from "react-icons/fa";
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
  { label: "Home", href: "#home" },
  { label: "Shop", href: "/shop" },
  { label: "Vendors", href: "/vendors" },
  { label: "Pages", href: "#pages", hasMenu: true },
  { label: "Blog", href: "#blog" },
  { label: "Contact Us", href: "#contact" },
];

function HeaderNav() {
  return (
    <header className="store-header-nav">
      <a className="store-header-brand" href="#home" aria-label="Ecom home">
        <img src={logo} alt="Ecom" />
      </a>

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
        {navigationLinks.map(({ label, href, hasMenu }) => {
          const linkContent = (
            <>
              {label}
              {hasMenu && <FaChevronDown aria-hidden="true" />}
            </>
          );

          return href === "/shop" || href === "/vendors" ? (
            <Link to={href} key={label}>
              {linkContent}
            </Link>
          ) : (
            <a href={href} key={label}>
              {linkContent}
            </a>
          );
        })}
      </nav>

      <nav className="store-header-actions" aria-label="Account and shopping">
        <a href="#account" aria-label="Account">
          <FaUser aria-hidden="true" />
        </a>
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
