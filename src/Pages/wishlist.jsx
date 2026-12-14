import WishlistSection from "../Component/WishlistPageData/wishlist-section";
import "../Css/wishlist.css";

function Wishlist({ wishlist, removeFavorites, changeQuantity, addToCart }) {
  return (
    <main className="wishlist-page">
      <WishlistSection wishlist={wishlist} removeFavorites={removeFavorites} changeQuantity={changeQuantity} addToCart={addToCart} />
    </main>
  );
}

export default Wishlist;
