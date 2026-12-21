import { OrderPage } from "./Component/Orders";
import Account from "./Pages/account";
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useMatch,
} from "react-router-dom";
import { useEffect, useState } from "react";

import "./App.css";
// Components
import Header from "./layout/header.jsx";
import Footer from "./layout/footer.jsx";

// Pages
import Home from "./Pages/home";
import Shop from "./Pages/shop";
import Product from "./Pages/product";
import Vendors from "./Pages/vendors";
import UtilityPage from "./Pages/utility-page";
import AboutUs from "./Pages/about-us";
import ContactUs from "./Pages/contact-us";
import Careers from "./Pages/careers";
import Register from "./Pages/register";
import Login from "./Pages/login";
import TermsAndConditions from "./Pages/terms-and-conditions";
import Blog from "./Pages/blog";
import Wishlist from "./Pages/wishlist";
import Cart from "./Pages/cart";
import Compare from "./Pages/compare";
import Checkout from "./Pages/checkout";
import useProducts, {
  ProductsContext,
  useProductsStatus,
} from "./hooks/useProducts";
import { addCartUnits } from "./data/product";

import AdminPreview from "./admin/AdminPreview";
import AdminProtectedRoute from "./admin/AdminProtectedRoute";

const pagePaths = [
  "/",
  "/shop",
  "/wishlist",
  "/cart",
  "/compare",
  "/checkout",
  "/vendors",
  "/about-us",
  "/contact-us",
  "/careers",
  "/terms-and-conditions",
  "/register",
  "/login",
  "/blog",
  "/404",
];

function BodyPageClass() {
  const { pathname } = useLocation();
  const normalizedPath =
    pathname === "/" ? pathname : pathname.replace(/\/+$/, "");
  const pageClass =
    normalizedPath === "/admin/login"
      ? "login"
      : normalizedPath === "/admin" || normalizedPath.startsWith("/admin/")
        ? "admin-page"
        : normalizedPath === "/account"
          ? "login"
          : /^\/shop\/product\/\d+$/.test(normalizedPath)
            ? "product"
            : /^\/orders\/\d+$/.test(normalizedPath) ? "checkout" : pagePaths.includes(normalizedPath)
              ? normalizedPath === "/"
                ? "home"
                : normalizedPath.slice(1)
              : "404";
  useEffect(() => {
    const previousPageClass = document.body.dataset.pageClass;
    if (previousPageClass) {
      document.body.classList.remove(previousPageClass);
    }

    document.body.classList.add(pageClass);
    document.body.dataset.pageClass = pageClass;

    return () => {
      document.body.classList.remove(pageClass);
      delete document.body.dataset.pageClass;
    };
  }, [pageClass]);

  return null;
}

function ScrollToHeader() {
  const { key, hash } = useLocation();

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }, [key, hash]);

  return null;
}

function readWishlist(saved) {
  if (Array.isArray(saved)) {
    return Object.fromEntries(readCart(saved).map((id) => [id, 1]));
  }

  return Object.fromEntries(
    Object.keys(saved ?? {}).flatMap((key) => {
      const id = Number(key);
      if (!Number.isSafeInteger(id) || id <= 0) return [];
      const quantity = saved?.[id];
      return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= 99
        ? [[id, quantity]]
        : [];
    }),
  );
}

function readCart(saved) {
  return Array.isArray(saved)
    ? saved.filter((id) => Number.isSafeInteger(id) && id > 0)
    : [];
}

function useSavedProducts(key, read) {
  const [value, setValue] = useState(() => {
    try {
      return read(JSON.parse(window.localStorage.getItem(key)));
    } catch {
      // Browser storage can be unavailable.
    }
    return read(null);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep the current session usable without storage.
    }
  }, [value, key]);

  useEffect(() => {
    if (key !== "ecom-cart") return;
    function sync(event) {
      if (event.key !== key) return;
      try {
        const latest = localStorage.getItem(key);
        if (latest === event.newValue) setValue(read(JSON.parse(latest)));
      } catch {
        // Keep the current cart when browser storage is unavailable.
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, read]);

  return [value, setValue];
}

function CatalogState({ children, allowEmpty }) {
  const status = useProductsStatus();
  const products = useProducts();
  if (status === "loading")
    return (
      <p className="container" role="status">
        Loading products...
      </p>
    );
  if (status === "error")
    return (
      <p className="container" role="alert">
        Could not load products.{" "}
        <button type="button" onClick={() => window.location.reload()}>
          Retry
        </button>
      </p>
    );
  if (!allowEmpty && !products.length)
    return (
      <p className="container" role="status">
        No products available.
      </p>
    );
  return children;
}

function StoreLayout({ children }) {
  const { pathname } = useLocation();

  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdmin) {
    return null;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

function AppLayout() {
  const dashboard = useMatch("/admin/dashboard");
  if (dashboard) {
    return (
      <AdminProtectedRoute>
        <AdminPreview />
      </AdminProtectedRoute>
    );
  }

  return <Storefront />;
}

function Storefront() {
  const products = useProducts();
  const [wishlist, setWishlist] = useSavedProducts(
    "ecom-wishlist",
    readWishlist,
  );
  const [cart, setCart] = useSavedProducts("ecom-cart", readCart);
  const quantities = new Map();
  for (const id of cart) quantities.set(id, (quantities.get(id) ?? 0) + 1);
  const catalog = products.map((product) => ({
    ...product,
    remaining: Math.max(0, Math.min(9999, product.stock) - (quantities.get(product.id) ?? 0)),
  }));
  const favorites = Object.keys(wishlist).map(Number);

  function toggleFavorite(id) {
    if (wishlist[id]) {
      removeFavorites([id]);
    } else {
      setWishlist((current) => ({ ...current, [id]: 1 }));
    }
  }

  function removeFavorites(ids) {
    setWishlist((current) => {
      const next = { ...current };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  }

  function changeQuantity(id, change) {
    setWishlist((current) =>
      current[id]
        ? { ...current, [id]: Math.max(1, Math.min(99, current[id] + change)) }
        : current,
    );
  }

  function addToCart(id, quantity = 1) {
    const product = products.find((item) => item.id === id);
    setCart(current => addCartUnits(current, product, quantity));
  }

  function removeFromCart(id) {
    setCart((current) => current.filter((item) => item !== id));
  }

  function decreaseCartQuantity(id) {
    setCart((current) => {
      const index = current.indexOf(id);
      return index !== current.lastIndexOf(id)
        ? current.filter((_, itemIndex) => itemIndex !== index)
        : current;
    });
  }

  return (
    <>
      <BodyPageClass />
      <ScrollToHeader />
      <StoreLayout>
        <Header wishlistCount={favorites.length} cartCount={cart.length} />
      </StoreLayout>

      <div className="store-content">
        <ProductsContext.Provider value={catalog}>
          <Routes>
            <Route
              path="/"
              element={
                <CatalogState>
                  <Home
                    favorites={favorites}
                    toggleFavorite={toggleFavorite}
                    addToCart={addToCart}
                  />
                </CatalogState>
              }
            />
            <Route
              path="/shop"
              element={
                <CatalogState>
                  <Shop
                    favorites={favorites}
                    toggleFavorite={toggleFavorite}
                    cartCount={cart.length}
                    addToCart={addToCart}
                  />
                </CatalogState>
              }
            />
            <Route
              path="/shop/product/:productId"
              element={
                <Product
                  favorites={favorites}
                  toggleFavorite={toggleFavorite}
                  addToCart={addToCart}
                />
              }
            />
            <Route
              path="/wishlist"
              element={
                <CatalogState allowEmpty>
                  <Wishlist
                    wishlist={wishlist}
                    removeFavorites={removeFavorites}
                    changeQuantity={changeQuantity}
                    addToCart={addToCart}
                  />
                </CatalogState>
              }
            />
            <Route
              path="/cart"
              element={
                <CatalogState allowEmpty>
                  <Cart
                    cart={cart}
                    addToCart={addToCart}
                    decreaseQuantity={decreaseCartQuantity}
                    removeFromCart={removeFromCart}
                  />
                </CatalogState>
              }
            />
            <Route
              path="/compare"
              element={
                <CatalogState>
                  <Compare />
                </CatalogState>
              }
            />
            <Route
              path="/checkout"
              element={
                <CatalogState allowEmpty>
                  <Checkout cart={cart} clearCart={() => setCart([])} />
                </CatalogState>
              }
            />
            <Route path="/vendors" element={<Vendors />} />
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/contact-us" element={<ContactUs />} />
            <Route path="/careers" element={<Careers />} />
            <Route
              path="/terms-and-conditions"
              element={<TermsAndConditions />}
            />
            <Route path="/register" element={<Register />} />
            <Route path="/orders/:id" element={<OrderPage />} />
            <Route path="/account" element={<Account />} />
            <Route path="/admin/login" element={<Login key="admin" admin />} />
            <Route path="/admin/*" element={<Account admin />} />
            <Route path="/login" element={<Login />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/404" element={<UtilityPage page="/404" />} />
            <Route path="*" element={<UtilityPage page="/404" />} />
          </Routes>
        </ProductsContext.Provider>
        <StoreLayout>
          <Footer />
        </StoreLayout>
      </div>
    </>
  );
}

export default App;
