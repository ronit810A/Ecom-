import AboutIntro from "../Component/AboutPageData/about-intro";
import AboutStats from "../Component/AboutPageData/about-stats";
import AboutTeam from "../Component/AboutPageData/about-team";
import AboutPartners from "../Component/AboutPageData/about-partners";
import AboutStores from "../Component/AboutPageData/about-stores";
import AboutContact from "../Component/AboutPageData/about-contact";
import ShopBreadcrumb from "../Component/ShopPageData/shop-breadcrumb";
import "../Css/about-us.css";

function AboutUs() {
  return (
    <main className="about-page">
      <ShopBreadcrumb currentPage="About Us" />
      <AboutIntro />
      <AboutStats />
      <AboutTeam />
      <AboutPartners />
      <AboutStores />
      <AboutContact />
    </main>
  );
}

export default AboutUs;
