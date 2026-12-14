import CartSection from "../Component/CartPageData/cart-section";
import "../Css/wishlist.css";
import "../Css/cart.css";

function Cart({ cart, addToCart, decreaseQuantity, removeFromCart }) {
  return (
    <main className="cart-page">
      <CartSection
        cart={cart}
        addToCart={addToCart}
        decreaseQuantity={decreaseQuantity}
        removeFromCart={removeFromCart}
      />
    </main>
  );
}

export default Cart;
