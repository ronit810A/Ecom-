import { FaEnvelope, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";
import { Link } from "react-router-dom";

const channels = [
  {
    icon: FaEnvelope,
    title: "Chat to sales",
    text: "Speak to our team.",
    detail: "hello@ecom.com",
    href: "mailto:hello@ecom.com",
  },
  {
    icon: FaPhoneAlt,
    title: "Call us",
    text: "Mon-Fri from 8am to 5pm",
    detail: "+1 (555) 000-0000",
    href: "tel:+15550000000",
  },
  {
    icon: FaMapMarkerAlt,
    title: "Visit us",
    text: "Visit our office",
    detail: "205 North Michigan Avenue, Suite 810, Chicago, USA",
    href: "#stores",
  },
];

function AboutContact() {
  return (
    <section className="about-contact">
      <div className="container">
        <div className="row">
          <div className="col-lg-10 mx-auto">
            <div className="heading about-contact-heading">
              <div>
                <span className="about-eyebrow">GET IN TOUCH</span>
                <h2>We'd love to hear from you</h2>
                <p>Chat with our friendly team</p>
              </div>
              <Link to="/contact-us">
                Contact us <span>↗</span>
              </Link>
            </div>
            <div className="about-contact-grid">
              {channels.map(({ icon: Icon, title, text, detail, href }) => (
                <a className="about-contact-card" href={href} key={title}>
                  <span className="about-contact-icon">
                    <Icon />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <strong>{detail}</strong>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutContact;
