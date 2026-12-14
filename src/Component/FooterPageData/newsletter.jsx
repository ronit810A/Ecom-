import { useState } from "react";

function NewsletterSection() {
  const [message, setMessage] = useState("");
  return (
    <section className="newsletter-section">
      <div className="container">
        <div className="row align-items-center newsletter-container">
          <div className="col-lg-6">
            <div className="newsletter-content">
              <h3>
                Subscribe &amp; Get <span>10%</span> Discount
              </h3>
              <p>
                Get E-mail updates about our latest shop and special offers.
              </p>
            </div>
          </div>

          <div className="col-lg-4">
            <form className="newsletter-form" onSubmit={(event) => {
              event.preventDefault();
              setMessage("Newsletter signup is currently unavailable.");
            }}>
              <label className="visually-hidden" htmlFor="newsletter-email">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="Your Email Address"
                required
              />
              <button type="submit">Sign Up</button>
            </form>
            <p role="status">{message}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default NewsletterSection;
