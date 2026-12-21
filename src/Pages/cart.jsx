import { useAuth } from "../hooks/auth";
import CartSection from "../Component/CartPageData/cart-section";
import "../Css/wishlist.css";
import "../Css/cart.css";

function Cart({ cart, addToCart, decreaseQuantity, removeFromCart }) {
  const { user } = useAuth();
  const customer = user?.role === "customer" ? user.id : null;
  return (
    <main className="cart-page">
      <CartSection
        key={customer}
        customer={customer}
        cart={cart}
        addToCart={addToCart}
        decreaseQuantity={decreaseQuantity}
        removeFromCart={removeFromCart}
      />
    </main>
  );
}

export default Cart;
