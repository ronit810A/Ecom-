import HeaderTop from "../Component/HeaderData/top-bar-header";
import HeaderNav from "../Component/HeaderData/header-nav";
import SideBarHeader from "../Component/HeaderData/side-bar-header";

function Header() {
  return (
    <>
      <SideBarHeader />
      <div className="store-header-sticky">
        <HeaderTop />
        <HeaderNav />
      </div>
    </>
  );
}

export default Header;
