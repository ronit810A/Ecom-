import HeaderTop from "../Component/HeaderData/top-bar-header";
import HeaderNav from "../Component/HeaderData/header-nav";
import SideBarHeader from "../Component/HeaderData/side-bar-header";

function Header({ wishlistCount, cartCount }) {
  return (
    <>
      <SideBarHeader />
      <div className="store-header-sticky">
        <HeaderTop />
        <HeaderNav wishlistCount={wishlistCount} cartCount={cartCount} />
      </div>
    </>
  );
}

export default Header;
