import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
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
import { catalogProducts } from "./Component/ProductPageData/product-catalog";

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
  const pageClass = /^\/shop\/product\/\d+$/.test(normalizedPath)
    ? "product"
    : pagePaths.includes(normalizedPath)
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

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? "instant" : "smooth" });
  }, [key, hash]);

  return null;
}

function readWishlist(saved) {
  if (Array.isArray(saved)) {
    // The previous version populated this exact list on first use.
    if (saved.join(",") === "1,6,7,16,18") return {};
    return Object.fromEntries(catalogProducts.filter(({ id }) => saved.includes(id)).map(({ id }) => [id, 1]));
  }

  return Object.fromEntries(catalogProducts.flatMap(({ id }) => {
    const quantity = saved?.[id];
    return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= 99
      ? [[id, quantity]]
      : [];
  }));
}

function readCart(saved) {
  return Array.isArray(saved)
    ? saved.filter((id) => catalogProducts.some((product) => product.id === id))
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

  return [value, setValue];
}

function App() {
  const [wishlist, setWishlist] = useSavedProducts("ecom-wishlist", readWishlist);
  const [cart, setCart] = useSavedProducts("ecom-cart", readCart);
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
    setWishlist((current) => current[id]
      ? { ...current, [id]: Math.max(1, Math.min(99, current[id] + change)) }
      : current);
  }

  function addToCart(id, quantity = 1) {
    setCart((current) => [...current, ...Array(quantity).fill(id)]);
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
    <BrowserRouter>
      <BodyPageClass />
      <ScrollToHeader />
      <Header wishlistCount={favorites.length} cartCount={cart.length} />

      <div className="store-content">
        <Routes>
          <Route path="/" element={<Home favorites={favorites} toggleFavorite={toggleFavorite} addToCart={addToCart} />} />
          <Route path="/shop" element={
            <Shop favorites={favorites} toggleFavorite={toggleFavorite} cartCount={cart.length} addToCart={addToCart} />
          } />
          <Route path="/shop/product/:productId" element={
            <Product favorites={favorites} toggleFavorite={toggleFavorite} addToCart={addToCart} />
          } />
          <Route path="/wishlist" element={
            <Wishlist wishlist={wishlist} removeFavorites={removeFavorites} changeQuantity={changeQuantity} addToCart={addToCart} />
          } />
          <Route path="/cart" element={
            <Cart cart={cart} addToCart={addToCart} decreaseQuantity={decreaseCartQuantity} removeFromCart={removeFromCart} />
          } />
          <Route path="/compare" element={<Compare />} />
          <Route path="/checkout" element={<Checkout cart={cart} />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/contact-us" element={<ContactUs />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/404" element={<UtilityPage page="/404" />} />
          <Route path="*" element={<UtilityPage page="/404" />} />
        </Routes>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
