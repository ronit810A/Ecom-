import HeaderTop from "../Component/HeaderData/top-bar-header";
import HeaderNav from "../Component/HeaderData/header-nav";
import SideBarHeader from "../Component/HeaderData/side-bar-header";

function Header() {
  return (
    <>
      <SideBarHeader />
      <HeaderTop />
      <HeaderNav />
    </>
  );
}

export default Header;
