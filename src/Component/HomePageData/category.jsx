import { formatProductPrice } from "../../data/product";
import useProducts from "../../hooks/useProducts";
import { Link } from "react-router-dom";
import ProductLink from "../ProductPageData/product-link";
import { IoMdArrowDropright } from "react-icons/io";

function CategorySection() {
  const products = useProducts();
  const p505 = products.find((product) => Number(product.id) === 505);
  const p408 = products.find((product) => Number(product.id) === 408);
  return (
    <section className="category-promo-section">
      <div className="container">
        <div className="category-promo-grid">
          <article className="category-promo-card category-promo-card--xbox">
            <div className="category-promo-copy category-promo-copy--xbox">
              <span className="category-promo-eyebrow">FLAT 20% OFF</span>
              <h3>Microsoft</h3>
              <h2><ProductLink id={505} className="home-promo-product-link">{p505?.name ?? (<>
                Xbox
                <br />
                Series S
               </>)}</ProductLink></h2>
              <p>{p505?.price != null ? "From " + formatProductPrice(p505.price) : "Price unavailable"}</p>
              <ProductLink id={505} className="category-promo-button">
                Shop Now <IoMdArrowDropright aria-hidden="true" />
              </ProductLink>
            </div>
          </article>

          <div className="category-promo-cards">
            <article className="category-promo-card category-promo-card--controller">
              <div className="category-promo-copy category-promo-copy--controller">
                <h2><ProductLink id={408} className="home-promo-product-link">{p408?.name ?? (<>
                  Xbox Core Wireless
                  <br />
                  Controller
                 </>)}</ProductLink></h2>
                <p>Aqua Shift Special Edition</p>
                <ProductLink id={408} className="category-promo-button category-promo-button--teal">
                  Shop Now <IoMdArrowDropright aria-hidden="true" />
                </ProductLink>
              </div>
            </article>

            <article className="category-promo-card category-promo-card--metaverse">
              <div className="category-promo-copy category-promo-copy--metaverse">
                <h2>Metaverse</h2>
                <p>
                  The Future of
                  <br />
                  Creativity
                </p>
                <Link className="category-promo-text-button" to="/shop?category=Gaming">
                  LEARN MORE <IoMdArrowDropright aria-hidden="true" />
                </Link>
              </div>
            </article>

            <article className="category-promo-card category-promo-card--electronics">
              <div className="category-promo-copy category-promo-copy--electronics">
                <h2>Electronic</h2>
                <p>Hot devices, Latest trending</p>
              </div>
            </article>

            <article className="category-promo-card category-promo-card--discount">
              <div className="category-promo-copy category-promo-copy--discount">
                <h2>
                  Super discount for
                  <br />
                  your first purchase
                </h2>
                <p>Use discount code in checkout page</p>
                <Link className="category-promo-button" to="/shop">
                  Shop Now <IoMdArrowDropright aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CategorySection;
