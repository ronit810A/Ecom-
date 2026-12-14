import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import usFlag from "../../assets/us-flag.png";
import frFlag from "../../assets/fr-flag.png";
import chFlag from "../../assets/ch-flag.png";
import inFlag from "../../assets/in-flag.png";
import "../../Css/header.css";

import { IoMdArrowDropdown } from "react-icons/io";

const languages = [
  { label: "English", flag: usFlag },
  { label: "Français", flag: frFlag },
  { label: "China", flag: chFlag },
  { label: "India", flag: inFlag },
];

function HeaderTop() {
  const [openMenu, setOpenMenu] = useState(null);
  const [language, setLanguage] = useState(languages[0]);
  const [currency, setCurrency] = useState("USD");
  const regionalSettingsRef = useRef(null);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!regionalSettingsRef.current?.contains(event.target)) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="header-top">
      <nav className="header-left" aria-label="Utility links">
        <Link to="/about-us">About Us</Link>
        <Link to="/careers">Careers</Link>
        <Link to="/vendors#open-shop">Open a shop</Link>
      </nav>

      <p className="header-promo">
        Free shipping for all orders over <strong>$75.00</strong>
      </p>

      <nav
        className="header-right"
        aria-label="Regional settings"
        ref={regionalSettingsRef}
      >
        <span className="header-help">
          Need help? Call Us: <strong>+1800 900</strong>
        </span>
        <div className="header-menu">
          <button
            className="header-select"
            type="button"
            aria-label="Choose language"
            aria-haspopup="menu"
            aria-expanded={openMenu === "language"}
            onClick={() =>
              setOpenMenu(openMenu === "language" ? null : "language")
            }
          >
            <img className="header-flag" src={language.flag} alt="" />
            <span>{language.label}</span>
            <IoMdArrowDropdown
              className="header-select-icon"
              aria-hidden="true"
            />
          </button>
          {openMenu === "language" && (
            <div className="header-dropdown" role="menu" aria-label="Language">
              {languages.map((option) => (
                <button
                  className="header-dropdown-option"
                  type="button"
                  role="menuitemradio"
                  aria-checked={language.label === option.label}
                  key={option.label}
                  onClick={() => {
                    setLanguage(option);
                    setOpenMenu(null);
                  }}
                >
                  <img className="header-flag" src={option.flag} alt="" />
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="header-menu">
          <button
            className="header-select"
            type="button"
            aria-label="Choose currency"
            aria-haspopup="menu"
            aria-expanded={openMenu === "currency"}
            onClick={() =>
              setOpenMenu(openMenu === "currency" ? null : "currency")
            }
          >
            <span>{currency}</span>
            <IoMdArrowDropdown
              className="header-select-icon"
              aria-hidden="true"
            />
          </button>
          {openMenu === "currency" && (
            <div
              className="header-dropdown header-dropdown-currency"
              role="menu"
              aria-label="Currency"
            >
              {["USD", "EUR", "GBP"].map((option) => (
                <button
                  className="header-dropdown-option"
                  type="button"
                  role="menuitemradio"
                  aria-checked={currency === option}
                  key={option}
                  onClick={() => {
                    setCurrency(option);
                    setOpenMenu(null);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}

export default HeaderTop;
