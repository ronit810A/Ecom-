import { useEffect, useRef, useState } from "react";
import "@fontsource-variable/inter";
import "bootstrap/dist/css/bootstrap.min.css";
import "./admin.css";
import {
  FiBarChart2,
  FiBell,
  FiBox,
  FiChevronDown,
  FiExternalLink,
  FiGrid,
  FiLayers,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiPlusSquare,
  FiSearch,
  FiSettings,
  FiShoppingBag,
  FiTag,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { LuTicketPercent } from "react-icons/lu";
import { profile } from "./sample";
import useProducts, { useProductsStatus, useProductsUpdate } from "../hooks/useProducts";
import { Avatar, IconButton } from "./ui";
import Coupons from "./Coupons";
import Customers from "./Customers";
import { Overview, Activity, Collection } from "./Overview";
import { ProductList, ProductForm } from "./Products";

import { useAuth, request } from "../hooks/auth";
const groups = [
  ["Overview", [["Dashboard", FiGrid]]],
  [
    "Catalog",
    [
      ["All Products", FiBox],
      ["Add Product", FiPlusSquare],
      ["Categories", FiLayers],
      ["Brands", FiTag],
      ["Inventory", FiPackage],
    ],
  ],
  [
    "Business",
    [
      ["Orders", FiShoppingBag],
      ["Customers", FiUsers],
      ["Coupons", LuTicketPercent],
      ["Sales Reports", FiBarChart2],
    ],
  ],
  [
    "System",
    [
      ["Settings", FiSettings],
      ["Logout", FiLogOut],
    ],
  ],
];

function Sidebar({ page, go, toggle }) {
  return (
    <aside>
      <div className="logo">
        <svg viewBox="0 0 40 40" width="36" aria-hidden="true">
          <path d="M20 1 38 11 20 21 2 11Z" fill="#7babff" />
          <path d="M2 14 18.5 23.5V39L2 29.5Z" fill="#3775ff" />
          <path d="M38 14 21.5 23.5V39L38 29.5Z" fill="#568dff" />
          <path d="m12 6 16.5 10v6.5l-4 2.3V18L8 8.4Z" fill="#e5eeff" />
        </svg>
        <span>
          Ecom <b>Admin</b>
        </span>
        <IconButton label="Close sidebar" onClick={toggle}>
          <FiX />
        </IconButton>
      </div>
      <nav aria-label="Admin navigation">
        {groups.map(([label, links]) => (
          <div key={label}>
            <small>{label}</small>
            {links.map(([name, Icon]) => (
              <button
                key={name}
                title={name}
                aria-label={name}
                aria-current={page === name ? "page" : undefined}
                onClick={() => go(name)}
              >
                <Icon />
                <span>{name}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}

function Header({ toggle, go, notify }) {
  const { user } = useAuth();
  const [menu, setMenu] = useState("");
  const [query, setQuery] = useState("");
  const input = useRef(null);
  const header = useRef(null);
  useEffect(() => {
    function outside(e) {
      if (!header.current.contains(e.target)) setMenu("");
    }
    function key(e) {
      if (e.key === "Escape") setMenu("");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, []);
  function open(name) {
    setMenu(menu === name ? "" : name);
  }
  return (
    <header ref={header}>
      <IconButton
        label="Toggle sidebar"
        onClick={() => {
          setMenu("");
          toggle();
        }}
      >
        <FiMenu />
      </IconButton>
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim())
            go(
              /^#?(ec-|\d)/i.test(query) ? "Orders" : "All Products",
              query.trim(),
            );
          setQuery("");
          setMenu("");
        }}
      >
        <FiSearch />
        <input
          ref={input}
          value={query}
          onFocus={() => setMenu("")}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products, orders..."
          aria-label="Search products or order IDs"
          type="search"
        />
        <kbd>⌘ K</kbd>
      </form>
      <a
        className="website"
        href="/"
        target="_blank"
        rel="noreferrer"
        aria-label="View Website"
      >
        <FiExternalLink />
        <span>View Website</span>
      </a>
      <div className="menu-wrap">
        <IconButton
          label="Notifications"
          aria-expanded={menu === "notifications"}
          onClick={() => open("notifications")}
        >
          <FiBell />
        </IconButton>
        {menu === "notifications" && (
          <div className="popover-panel notices">
            <h2>Notifications</h2>
            <Activity />
          </div>
        )}
      </div>
      <div className="menu-wrap">
        <button
          className="profile"
          aria-expanded={menu === "profile"}
          aria-label="Admin profile"
          onClick={() => open("profile")}
        >
          <Avatar id={profile.avatar} />
          <span>
            {user?.fullName || "Admin"}
            <small>Administrator</small>
          </span>
          <FiChevronDown />
        </button>
        {menu === "profile" && (
          <div className="popover-panel">
            <button
              onClick={() => {
                go("Settings");
                setMenu("");
              }}
            >
              Settings
            </button>
            <button
              onClick={() => {
                notify();
                setMenu("");
              }}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default function AdminPreview() {
  const { logout } = useAuth();
  const [page, setPage] = useState(() => {
    return sessionStorage.getItem("adminCurrentPage") || "Dashboard";
  });
  useEffect(() => {
    sessionStorage.setItem("adminCurrentPage", page);
  }, [page]);

  const items = useProducts();
  const { notifyInventoryChange } = useProductsUpdate();
  const productsStatus = useProductsStatus();

  const [edit, setEdit] = useState(null);
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      alert("Logout failed. Please try again.");
    }
  }
  function toggle() {
    if (window.matchMedia("(max-width: 991px)").matches) setDrawer((v) => !v);
    else setCollapsed((v) => !v);
  }
  function go(next, query = "") {
    setDrawer(false);
    if (next === "Logout") {
      handleLogout();
      return;
    }
    setEdit(null);
    setSearch(next === "Orders" && /^\d/.test(query) ? "#EC-" + query : query);
    setPage(next);
    window.scrollTo(0, 0);
  }

  // Delete Product
  async function deleteProduct(item) {
    try {
      const { csrfToken } = await request("/auth/csrf");

      const result = await request(`/admin/products/${item.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({}),
      });

      alert(result.message);
      notifyInventoryChange();
    } catch (error) {
      alert(error.message);
    }
  }

  async function save(item) {
    try {
      const { csrfToken } = await request("/auth/csrf");

      const endpoint = edit ? `/admin/products/${edit.id}` : "/admin/products";

      const method = edit ? "PUT" : "POST";

      const result = await request(endpoint, {
        method: method,
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({
          name: item.name,
          description: item.description,
          features: item.features,
          image: item.image || null,
          price: item.price,
          sale: item.sale,
          category: item.category,
          brand: item.brand,
          stock: item.stock,
          expectedStock: edit?.stock,
        }),
      });

      alert(result.message);
      notifyInventoryChange();
      go("All Products");
    } catch (error) {
      alert(error.message);
    }
  }
  if (productsStatus === "loading") {
    return <p>Loading products...</p>;
  }

  if (productsStatus === "error") {
    return <p>Failed to load products.</p>;
  }
  return (
    <div
      className={
        "admin-shell" +
        (collapsed ? " collapsed" : "") +
        (drawer ? " open" : "")
      }
      onKeyDown={(e) => {
        if (e.key === "Escape") setDrawer(false);
      }}
    >
      {drawer && (
        <button
          className="shade"
          aria-label="Dismiss menu"
          onClick={() => setDrawer(false)}
        />
      )}
      <Sidebar page={page} go={go} toggle={toggle} />
      <div className="workspace">
        <Header toggle={toggle} go={go} notify={handleLogout} />
        <main key={page + search}>
          {page === "Dashboard" || page === "Sales Reports" ? (
            <Overview go={go} report={page === "Sales Reports"} />
          ) : page === "Coupons" ? (
            <Coupons />
          ) : page === "Customers" ? (
            <Customers />
          ) : page === "All Products" || page === "Inventory" ? (
            <ProductList
              items={items}
              go={go}
              startQuery={search}
              inventory={page === "Inventory"}
              onEdit={(item) => {
                go("Add Product");
                setEdit(item);
              }}
              onDelete={deleteProduct}
            />
          ) : page === "Add Product" ? (
            <ProductForm
              key={edit?.id || "new"}
              initial={edit}
              items={items}
              save={save}
              cancel={() => go("All Products")}
            />
          ) : (
            <Collection page={page} items={items} search={search} />
          )}
        </main>
      </div>
    </div>
  );
}
