import BannerSection from "../Component/HomePageData/banner";
import FeaturedSection from "../Component/HomePageData/featured";
import SaleSection from "../Component/HomePageData/sale";
import SellerSection from "../Component/HomePageData/seller";
import DealsSection from "../Component/HomePageData/deals";
import CategorySection from "../Component/HomePageData/category";
import TrendingSection from "../Component/HomePageData/treanding";
import TopSellingSection from "../Component/HomePageData/top-Selling";
import NewsSection from "../Component/HomePageData/news";

import "../Css/home.css";

function Home() {
  return (
    <>
      <BannerSection />
      <FeaturedSection />
      <SaleSection />
      <SellerSection />
      <DealsSection />
      <CategorySection />
      <TrendingSection />
      <TopSellingSection />
      <NewsSection />
    </>
  );
}

export default Home;
