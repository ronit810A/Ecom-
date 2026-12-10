import { Link } from "react-router-dom";
import introImage from "../../assets/img.png";

function AboutIntro() {
  return (
    <>
      <div className="about-breadcrumb">
        <div className="container">
          <div className="row">
            <div className="col-lg-10 mx-auto">
              <Link to="/">Home</Link>
              <span>›</span>
              <span aria-current="page">About us</span>
            </div>
          </div>
        </div>
      </div>
      <section className="container about-intro">
        <div className="row">
          <div className="col-lg-10 mx-auto about-intro-inner">
            <div className="about-intro-copy">
              <span className="about-eyebrow">ABOUT US</span>
              <h1>
                Global Leading
                <br />
                Online Shop
              </h1>
              <p className="about-lead">
                Ecom expands global footprint, delivering entertaining
                experiences customised to each user. Branches are expanding both
                in size and number.
              </p>
              <p>
                Nunc vel risus commodo viverra maecenas accumsan lacus vel
                facilisis. Lacus vel facilisis volutpat est velit. Urna neque
                viverra justo nec. Suspendisse faucibus interdum posuere lorem
                ipsum dolor.
              </p>
              <p>
                Tempus iaculis urna id volutpat lacus laoreet. Id neque aliquam
                vestibulum morbi blandit. Lacinia quis vel eros donec ac odio
                tempor orci.
              </p>
              <ul className="about-benefits">
                <li>We provide qualified &amp; expert</li>
                <li>Modern tools &amp; technology use</li>
                <li>Neat &amp; cleaning top Services</li>
                <li>We Develop Digital Future</li>
              </ul>
            </div>
            <div className="about-intro-image">
              <img src={introImage} alt="Ecom team working together" />
              <span>Shopping made simple, wherever you are.</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default AboutIntro;
