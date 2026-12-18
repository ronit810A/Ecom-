import { Link } from "react-router-dom";
import useCategories from "../../hooks/useCategories";
import { useEffect, useRef, useState } from "react";
import allCategoriesIcon from "../../assets/open.svg";
import computerIcon from "../../assets/computer.svg";
import cellPhoneIcon from "../../assets/cell-phone.svg";
import gamingIcon from "../../assets/gaming.svg";
import smartwatchIcon from "../../assets/smartwatch.svg";
import wiredHeadphonesIcon from "../../assets/wired-headphones.svg";
import mouseKeyboardIcon from "../../assets/mouse-keyboard.svg";
import headphonesIcon from "../../assets/headphones.svg";
import bluetoothIcon from "../../assets/bluetooth.svg";
import cloudIcon from "../../assets/cloud.svg";
import plugIcon from "../../assets/plug.svg";
import cpuIcon from "../../assets/cpu.svg";
import desktopPcIcon from "../../assets/desktop-pc.svg";
import speakerIcon from "../../assets/speaker.svg";
import bluetoothHeadphonesIcon from "../../assets/bluetooth-headphones.svg";
import computerDecorIcon from "../../assets/computer-decor.svg";
import cameraIcon from "../../assets/camera.svg";

import "../../Css/header.css";

const staticCategories = [
  {
    label: "All categories",
    icon: allCategoriesIcon,
  },
  {
    label: "Computers & Accessories",
    icon: computerIcon,
    options: [
      "Computer Accessories",
      "Computer Cases",
      "Laptop",
      "Hard Drives",
      "RAM",
      "Computer Headphones",
    ],
  },
  {
    label: "Cell Phones",
    icon: cellPhoneIcon,
    options: [
      "Phone Accessories",
      "Phone Cases",
      "Postpaid Phones",
      "Unlocked Phones",
      "Prepaid Phones",
      "Prepaid Plans",
      "Refurbished Phones",
      "iPhone",
      "Samsung Galaxy",
      "Phone Chargers",
    ],
  },
  {
    label: "Gaming Gadgets",
    icon: gamingIcon,
    options: [
      "Gaming Consoles",
      "Game Controllers",
      "Xbox Accessories",
      "PlayStation Accessories",
      "Gaming Headsets",
      "Gaming Keyboards",
    ],
  },
  {
    label: "Smart watches",
    icon: smartwatchIcon,
    options: [
      "Smart Watches",
      "Fashion Smart Watches",
      "Smart Bracelets",
      "Pocket Watches",
      "Smart Rings",
      "Other Watches",
    ],
  },
  {
    label: "Wired Headphone",
    icon: wiredHeadphonesIcon,
    options: [
      "On-Ear Headphones",
      "Earbud & In-Ear",
      "DJ Headphones",
      "PC Headphones",
      "Gaming Headsets",
    ],
  },
  {
    label: "Mouse & Keyboard",
    icon: mouseKeyboardIcon,
    options: [
      "Wireless Mouse",
      "Wired Mouse",
      "Gaming Mouse",
      "Mechanical Keyboards",
      "Wireless Keyboards",
      "Keyboard & Mouse Sets",
    ],
  },
  {
    label: "Headphone",
    icon: headphonesIcon,
    options: [
      "Over-Ear Headphones",
      "Noise-Cancelling Headphones",
      "Wireless Headphones",
      "Bluetooth Headsets",
      "Gaming Headsets",
    ],
  },
  {
    label: "Bluetooth devices",
    icon: bluetoothIcon,
    options: [
      "Bluetooth Speakers",
      "Bluetooth Headsets",
      "Wireless Adapters",
      "Bluetooth Receivers",
      "Wireless Keyboards",
      "Wireless Mouse",
    ],
  },
  {
    label: "Cloud Software",
    icon: cloudIcon,
    options: [
      "Android Software",
      "Linux & Unix",
      "Mac Software",
      "Windows Software",
      "iPhone & iOS Apps",
    ],
  },
  {
    label: "Electric accessories",
    icon: plugIcon,
    options: [
      "Power Adapters",
      "Chargers",
      "Power Strips",
      "Surge Protectors",
      "Cables & Connectors",
    ],
  },
  {
    label: "Mainboard & CPU",
    icon: cpuIcon,
    options: [
      "Computer Processors",
      "Motherboards",
      "Internal Fans & Cooling",
      "Graphics Cards",
      "Network Cards",
      "Internal Memory",
    ],
  },
  {
    label: "Desktop PC",
    icon: desktopPcIcon,
    options: ["Home PC", "Office PC", "Gaming PC", "Workstations", "Servers"],
  },
  {
    label: "Speakers",
    icon: speakerIcon,
    options: [
      "Bluetooth Speakers",
      "Computer Speakers",
      "Smart Speakers",
      "Home Audio",
      "Portable Speakers",
    ],
  },
  {
    label: "Bluetooth Headphone",
    icon: bluetoothHeadphonesIcon,
    options: [
      "On-Ear Headphones",
      "In-Ear Headphones",
      "Wireless Earbuds",
      "Over-Ear Headphones",
      "Sports Headphones",
    ],
  },
  {
    label: "Computer Decor",
    icon: computerDecorIcon,
    options: [
      "Mouse Pads",
      "Desk Accessories",
      "Laptop Stands",
      "Cable Organizers",
      "Computer Lighting",
    ],
  },
];

const categoryMapping = {
  Computers: "Computers & Accessories",
  "Phones & Tablets": "Cell Phones",
  Gaming: "Gaming Gadgets",
  Wearables: "Smart watches",
  "TV & Audio": "Speakers",
};

function SideBarHeader() {
  const {
    categories: databaseCategories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useCategories();

  const categories = [
    staticCategories[0],

    ...databaseCategories.map((category) => {
      const existing = staticCategories.find(
        (item) =>
          item.label === (categoryMapping[category.name] || category.name),
      );

      return {
        id: category.id,
        label: category.name,
        icon:
          category.name === "Cameras"
            ? cameraIcon
            : existing?.icon || computerDecorIcon,
        options: existing?.options || [],
      };
    }),
  ];
  const [activeCategory, setActiveCategory] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [flyoutPosition, setFlyoutPosition] = useState({ left: 66 });
  const sideBarRef = useRef(null);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!sideBarRef.current?.contains(event.target)) {
        setActiveCategory(null);
        setIsExpanded(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setActiveCategory(null);
        setIsExpanded(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function showFlyout(category) {
    const sideBarRight =
      sideBarRef.current?.getBoundingClientRect().right ?? 66;
    const flyoutLeft =
      isExpanded && window.innerWidth > 760 ? 400 : sideBarRight;

    setFlyoutPosition({
      left: flyoutLeft,
    });
    setActiveCategory(category.label);
  }

  function renderFlyout(category) {
    if (activeCategory !== category.label) {
      return null;
    }

    return (
      <div
        className="header-sidebar-flyout"
        role="menu"
        aria-label={`${category.label} subcategories`}
        style={{
          left: `${flyoutPosition.left}px`,
        }}
      >
        <Link
          className="header-sidebar-option"
          to={`/shop?category=${encodeURIComponent(category.label)}`}
          onClick={() => {
            setActiveCategory(null);
            setIsExpanded(false);
          }}
          role="menuitem"
        >
          View all {category.label}
        </Link>

        {category.options.map((option) => (
          <Link
            className="header-sidebar-option"
            to={`/shop?category=${encodeURIComponent(category.label)}&q=${encodeURIComponent(option)}`}
            onClick={() => setActiveCategory(null)}
            role="menuitem"
            key={option}
          >
            {option}
          </Link>
        ))}
      </div>
    );
  }

  function toggleCategories() {
    setActiveCategory(null);
    setIsExpanded((expanded) => !expanded);
  }

  return (
    <aside
      className="header-sidebar"
      aria-label="Product categories"
      onMouseLeave={() => setActiveCategory(null)}
      ref={sideBarRef}
    >
      <button
        className="header-sidebar-link header-sidebar-toggle"
        type="button"
        aria-label="All categories"
        aria-expanded={isExpanded}
        aria-controls="header-sidebar-expanded"
        onClick={toggleCategories}
      >
        <img className="header-sidebar-icon" src={categories[0].icon} alt="" />
      </button>
      {!isExpanded && (
        <nav className="header-sidebar-nav" aria-label="Product categories">
          {categories.slice(1).map((category) => (
            <div className="header-sidebar-item" key={category.label}>
              <button
                className="header-sidebar-link"
                type="button"
                aria-label={category.label}
                aria-haspopup="menu"
                aria-expanded={activeCategory === category.label}
                onMouseEnter={() => showFlyout(category)}
                onFocus={() => showFlyout(category)}
                onClick={() => showFlyout(category)}
              >
                <img
                  className="header-sidebar-icon"
                  src={category.icon}
                  alt=""
                />
              </button>
              {renderFlyout(category)}
            </div>
          ))}
        </nav>
      )}
      {isExpanded && (
        <nav
          className="header-sidebar-expanded-panel"
          id="header-sidebar-expanded"
          aria-label="All categories"
        >
          {categoriesLoading && <p className="p-3">Loading categories...</p>}

          {categoriesError && (
            <p className="p-3 text-danger">Unable to load categories.</p>
          )}
          {categories.slice(1).map((category) => (
            <div className="header-sidebar-expanded-item" key={category.label}>
              <button
                className="header-sidebar-category"
                type="button"
                aria-haspopup="menu"
                aria-expanded={activeCategory === category.label}
                onMouseEnter={() => showFlyout(category)}
                onFocus={() => showFlyout(category)}
                onClick={() => showFlyout(category)}
              >
                <img
                  className="header-sidebar-icon"
                  src={category.icon}
                  alt=""
                />
                <span>{category.label}</span>
                <span
                  className="header-sidebar-category-arrow"
                  aria-hidden="true"
                />
              </button>
              {renderFlyout(category)}
            </div>
          ))}
        </nav>
      )}
    </aside>
  );
}

export default SideBarHeader;
