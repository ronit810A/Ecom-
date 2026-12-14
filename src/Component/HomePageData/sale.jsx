import ProductLink from "../ProductPageData/product-link";
import { IoMdArrowDropright } from "react-icons/io";

function SaleSection() {
  return (
    <section className="sale-section">
      <div className="container">
        <div className="row sale-container">
          <div className="col-12 col-md-6 col-lg-3 sale-card-column">
            <article className="sale-card sale-card--iphone">
              <span className="sale-card-kicker">Starting from $899</span>
              <h2><ProductLink id={502} className="home-promo-product-link">
                iPhone 12 Pro
                <br />
                128Gb
              </ProductLink></h2>
              <p>Special Sale</p>
              <ProductLink id={502} className="sale-card-link">
                LEARN MORE <IoMdArrowDropright />
              </ProductLink>
            </article>
          </div>

          <div className="col-12 col-md-6 col-lg-4 sale-card-column">
            <article className="sale-card sale-card--samsung">
              <span className="sale-card-kicker">New Arrivals</span>
              <h2><ProductLink id={503} className="home-promo-product-link">
                Samsung
                <br />
                2022 Led TV
              </ProductLink></h2>
              <p>Special Sale</p>
              <ProductLink id={503} className="sale-card-button">
                learn more <IoMdArrowDropright />
              </ProductLink>
            </article>
          </div>

          <div className="col-12 col-md-12 col-lg-5 sale-card-column">
            <article className="sale-card sale-card--drone">
              <h2><ProductLink id={504} className="home-promo-product-link">
                Drone Quadcopter
                <br />
                UAV - DJI Air 2S
              </ProductLink></h2>
              <p>Gimbal Camera, 5.4K Video</p>
              <ProductLink id={504} className="sale-card-button">
                learn more <IoMdArrowDropright />
              </ProductLink>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SaleSection;
