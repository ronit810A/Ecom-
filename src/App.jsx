import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";

import "./App.css";
// Components
import Header from "./layout/header.jsx";
import Footer from "./layout/footer.jsx";

// Pages
import Home from "./Pages/home";
import Shop from "./Pages/shop";
import Vendors from "./Pages/vendors";
import UtilityPage from "./Pages/utility-page";
import AboutUs from "./Pages/about-us";
import ContactUs from "./Pages/contact-us";
import Careers from "./Pages/careers";
import Register from "./Pages/register";
import Login from "./Pages/login";
import TermsAndConditions from "./Pages/terms-and-conditions";
import Blog from "./Pages/blog";

const pagePaths = [
  "/",
  "/shop",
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
  const pageClass = pagePaths.includes(normalizedPath)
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
    if (hash) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? "instant" : "smooth" });
  }, [key, hash]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <BodyPageClass />
      <ScrollToHeader />
      <Header />

      <div className="store-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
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
