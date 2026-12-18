import { Link, useParams } from "react-router-dom";
import ProductSection from "../Component/ProductPageData/product-section";
import useProducts, { useProductsStatus } from "../hooks/useProducts";
import UtilityPage from "./utility-page";
import "../Css/product.css";

function Product({ favorites, toggleFavorite, addToCart }) {
  const products = useProducts();
  const status = useProductsStatus();
  const { productId } = useParams();
  const product = products.find(({ id }) => String(id) === productId);

  if (status === "loading") {
    return <main className="container product-section" role="status">Loading product…</main>;
  }

  if (status === "error") {
    return (
      <main className="container product-section">
        <p role="status">Product details could not be loaded. Refresh the page to try again.</p>
        <Link to="/shop">Back to shop</Link>
      </main>
    );
  }

  if (!product) return <UtilityPage />;

  return (
    <main className="product-page">
      <ProductSection
        key={product.id}
        product={product}
        saved={favorites.includes(product.id)}
        toggleFavorite={toggleFavorite}
        addToCart={addToCart}
      />
    </main>
  );
}

export default Product;
