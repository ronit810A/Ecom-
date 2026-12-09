import { IoMdArrowDropright } from "react-icons/io";

function SaleSection() {
  return (
    <section className="sale-section">
      <div className="container">
        <div className="row sale-container">
          <div className="col-12 col-md-6 col-lg-3 sale-card-column">
            <article className="sale-card sale-card--iphone">
              <span className="sale-card-kicker">Starting from $899</span>
              <h2>
                iPhone 12 Pro
                <br />
                128Gb
              </h2>
              <p>Special Sale</p>
              <button className="sale-card-link" type="button">
                LEARN MORE <IoMdArrowDropright />
              </button>
            </article>
          </div>

          <div className="col-12 col-md-6 col-lg-4 sale-card-column">
            <article className="sale-card sale-card--samsung">
              <span className="sale-card-kicker">New Arrivals</span>
              <h2>
                Samsung
                <br />
                2022 Led TV
              </h2>
              <p>Special Sale</p>
              <button className="sale-card-button" type="button">
                learn more <IoMdArrowDropright />
              </button>
            </article>
          </div>

          <div className="col-12 col-md-12 col-lg-5 sale-card-column">
            <article className="sale-card sale-card--drone">
              <h2>
                Drone Quadcopter
                <br />
                UAV - DJI Air 2S
              </h2>
              <p>Gimbal Camera, 5.4K Video</p>
              <button className="sale-card-button" type="button">
                learn more <IoMdArrowDropright />
              </button>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SaleSection;
