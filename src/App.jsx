import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import "./App.css";
// Components
import Header from "./layout/header.jsx";
import Footer from "./layout/footer.jsx";

// Pages
import Home from "./Pages/home";
import Shop from "./Pages/shop";
import Vendors from "./Pages/vendors";

function App() {
  return (
    <BrowserRouter>
      <Header />

      <Routes>
        {/* Home Page */}
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/vendors" element={<Vendors />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
