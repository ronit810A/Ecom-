import { useLocation } from "react-router-dom";
import ShopBreadcrumb from "../Component/ShopPageData/shop-breadcrumb";
import ShopSection from "../Component/ShopPageData/shop-section";

function Shop({ favorites, toggleFavorite, cartCount, addToCart }) {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  return (
    <main>
      <ShopBreadcrumb />
      <ShopSection
        key={search}
        initialCategory={params.get("category") ?? ""}
        initialBrand={params.get("brand") ?? ""}
        initialQuery={params.get("q") ?? ""}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        cartCount={cartCount}
        addToCart={addToCart}
      />
    </main>
  );
}

export default Shop;
