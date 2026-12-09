import { Link } from "react-router-dom";
import "../../Css/shop.css";

function ShopBreadcrumb() {
  return (
    <section className="shop-breadcrumb">
      <div className="container">
        <nav aria-label="Breadcrumb">
          <ol className="shop-breadcrumb-list">
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <span aria-current="page">Shop</span>
            </li>
          </ol>
        </nav>
      </div>
    </section>
  );
}

export default ShopBreadcrumb;
