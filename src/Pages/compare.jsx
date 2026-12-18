import DiscountBadge from "../Component/DiscountBadge";
import { Link, useSearchParams } from "react-router-dom";
import ProductLink from "../Component/ProductPageData/product-link";
import useProducts from "../hooks/useProducts";
import { formatProductPrice, stockLabel } from "../data/product";
import "../Css/navigation-pages.css";

function Compare() {
  const products = useProducts();
  const [params, setParams] = useSearchParams();
  const slots = ["product", "with"];

  function selectProduct(slot, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(slot, value);
    else next.delete(slot);
    setParams(next, { preventScrollReset: true });
  }

  return (
    <main className="container navigation-page">
      <h1>Compare products</h1>
      <div className="comparison-grid">
        {slots.map((slot, index) => {
          const product = products.find(({ id }) => String(id) === params.get(slot));
          return (
            <section className="navigation-panel" key={slot}>
              <label htmlFor={`compare-${slot}`}>Product {index + 1}</label>
              <select id={`compare-${slot}`} value={product?.id ?? ""} onChange={(event) => selectProduct(slot, event.target.value)}>
                <option value="">Choose a product</option>
                {products.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
              {product && (
                <>
                  <ProductLink id={product.id} className="d-block position-relative">
                    <DiscountBadge product={product} />
                    <img src={product.image} alt="" />
                    <h2>{product.name}</h2>
                  </ProductLink>
                  <dl>
                    <dt>Price</dt><dd>{formatProductPrice(product.price)}</dd>
                    <dt>Stock</dt><dd>{stockLabel(product.stock)}</dd>
                    <dt>Brand</dt><dd>{product.brand ?? "Unavailable"}</dd>
                    <dt>Category</dt><dd>{product.category}</dd>
                  </dl>
                </>
              )}
            </section>
          );
        })}
      </div>
      <Link to="/shop">Back to shop</Link>
    </main>
  );
}

export default Compare;
