
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import './App.css'
// Components
import Header from './layout/header.jsx';
import Footer from "./layout/footer.jsx";


// Pages
import Home from "./Pages/home";
import Shop from "./Pages/shop";

function App() {
  return (
     <BrowserRouter>
      <Header />

      <Routes>
        {/* Home Page */}
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
      </Routes>

      <Footer/>

    </BrowserRouter>
  )
}

export default App;