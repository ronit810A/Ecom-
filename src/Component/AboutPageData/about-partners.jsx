import acer from "../../assets/acer.svg";
import asus from "../../assets/assus.svg";
import dell from "../../assets/dell.svg";
import microsoft from "../../assets/microsoft.svg";
import nokia from "../../assets/nokia.svg";
import samsung from "../../assets/samsung.png";
import sony from "../../assets/sony.svg";
import vaio from "../../assets/vaio.svg";

const partners = [
  ["Acer", acer],
  ["Asus", asus],
  ["Dell", dell],
  ["Microsoft", microsoft],
  ["Nokia", nokia],
  ["Samsung", samsung],
  ["Sony", sony],
  ["Vaio", vaio],
];

function AboutPartners() {
  return (
    <section className="about-partners">
      <div className="container">
        <div className="row">
          <div className="col-lg-10 mx-auto">
            <div className="heading about-section-heading">
              <span className="about-eyebrow">OUR PARTNERS</span>
              <h2>Trusted by 18,000+ Vendors</h2>
            </div>
            <div className="about-partner-grid">
              {partners.map(([name, logo]) => (
                <div className="about-partner" key={name}>
                  <img src={logo} alt={name} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutPartners;
