import { useParams } from "react-router-dom";
import ProductSection from "../Component/ProductPageData/product-section";
import { catalogProducts } from "../Component/ProductPageData/product-catalog";
import UtilityPage from "./utility-page";
import "../Css/product.css";

function Product({ favorites, toggleFavorite, addToCart }) {
  const { productId } = useParams();
  const product = catalogProducts.find(({ id }) => String(id) === productId);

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
