import { IoMdArrowDropright } from "react-icons/io";

function CategorySection() {
  return (
    <section className="category-promo-section">
      <div className="container">
        <div className="category-promo-grid">
          <article className="category-promo-card category-promo-card--xbox">
            <div className="category-promo-copy category-promo-copy--xbox">
              <span className="category-promo-eyebrow">FLAT 20% OFF</span>
              <h3>Microsoft</h3>
              <h2>
                Xbox
                <br />
                Series S
              </h2>
              <p>From $3500.00</p>
              <button className="category-promo-button" type="button">
                Shop Now <IoMdArrowDropright aria-hidden="true" />
              </button>
            </div>
          </article>

          <div className="category-promo-cards">
            <article className="category-promo-card category-promo-card--controller">
              <div className="category-promo-copy category-promo-copy--controller">
                <h2>
                  Xbox Core Wireless
                  <br />
                  Controller
                </h2>
                <p>Aqua Shift Special Edition</p>
                <button
                  className="category-promo-button category-promo-button--teal"
                  type="button"
                >
                  Shop Now <IoMdArrowDropright aria-hidden="true" />
                </button>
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
                <button className="category-promo-text-button" type="button">
                  LEARN MORE <IoMdArrowDropright aria-hidden="true" />
                </button>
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
                <button className="category-promo-button" type="button">
                  Shop Now <IoMdArrowDropright aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CategorySection;
