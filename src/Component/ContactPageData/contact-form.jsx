import { useState } from "react";

function ContactForm() {
  const [message, setMessage] = useState("");
  return (
    <section id="contact-form" className="contact-form-section">
      <div className="container">
        <div className="row contact-main-row">
          <div className="col-lg-6 contact-form-column">
            <header className="heading contact-form-heading">
              <h2>Contact Us</h2>
              <p>Our team would love to hear from you!</p>
            </header>
            <form className="contact-form" onSubmit={(event) => {
              event.preventDefault();
              setMessage("The contact form is currently unavailable. Please use the email link on this page.");
            }}>
              <div className="contact-form-fields">
                <input
                  aria-label="First name"
                  name="firstName"
                  placeholder="First name"
                  required
                />
                <input
                  aria-label="Last name"
                  name="lastName"
                  placeholder="Last name"
                  required
                />
                <input
                  aria-label="Email"
                  name="email"
                  type="email"
                  placeholder="Email"
                  required
                />
                <input
                  aria-label="Phone number"
                  name="phone"
                  type="tel"
                  placeholder="Phone number"
                />
                <textarea
                  aria-label="Message"
                  className="contact-message-field"
                  name="message"
                  rows="5"
                  placeholder="Message"
                  required
                />
              </div>
              <button className="contact-send-button" type="submit">
                Send message
              </button>
              <p role="status">{message}</p>
            </form>
          </div>
          <div className="col-lg-6 contact-map-column">
            <div className="contact-map-wrap">
              <iframe
                title="Map of New York City"
                src="https://maps.google.com/maps?q=New%20York%20City&t=&z=11&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactForm;
