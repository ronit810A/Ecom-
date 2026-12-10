import { FiMap, FiMessageSquare, FiPhone } from "react-icons/fi";

const contactOptions = [
  {
    icon: FiMessageSquare,
    title: "Chat to sales",
    description: "Speak to our team.",
    value: "sales@ecom.com",
    href: "mailto:sales@ecom.com",
  },
  {
    icon: FiPhone,
    title: "Call us",
    description: "Mon-Fri from 8am to 5pm",
    value: "+1(555)000-0000",
    href: "tel:+15550000000",
  },
  {
    icon: FiMap,
    title: "Visit us",
    description: "Visit our office",
    value: "205 North Michigan Avenue, Suite 810, Chicago, 60601, USA",
    href: "https://maps.google.com/?q=205+North+Michigan+Avenue,+Chicago,+IL",
  },
];

function ContactCards() {
  return (
    <section className="contact-options-section">
      <div className="container">
        <div className="row contact-options-row">
          <div className="col-lg-3">
            <header className="heading contact-options-heading">
              <h2>
                We’d love to here
                <br />
                from you
              </h2>
              <p>Chat with our friendly team</p>
            </header>
          </div>
          {contactOptions.map(
            ({ icon: Icon, title, description, value, href }) => (
              <div className="col-lg-3 contact-option-column" key={title}>
                <a
                  className="contact-option-card"
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel={href.startsWith("http") ? "noreferrer" : undefined}
                >
                  <Icon className="contact-option-icon" aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <strong>{value}</strong>
                </a>
              </div>
            ),
          )}
        </div>
      </div>
    </section>
  );
}

export default ContactCards;
