
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import './App.css'
// Components
import Header from './layout/header.jsx';
import Footer from "./Component/footer.jsx";


// Pages
import Home from "./Pages/home";

function App() {
  return (
     <BrowserRouter>
      <Header />

      <Routes>
        {/* Home Page */}
        <Route path="/" element={<Home />} />
      </Routes>

      <Footer/>

    </BrowserRouter>
  )
}

export default App;