const offices = [
  "Melbourne",
  "Sydney",
  "Bangkok",
  "San Francisco",
  "Sweden",
  "Seoul",
  "Byron Bay",
  "Ha Noi",
  "Paris",
];

function ContactOffices() {
  return (
    <section className="contact-offices-section">
      <div className="container">
        <div className="row">
          <div className="col-lg-3 contact-offices-intro">
            <header className="heading contact-offices-heading">
              <h2>Visit our stores</h2>
              <p>Find us at these locations</p>
            </header>
            <a
              className="contact-view-map"
              href="https://maps.google.com/?q=205+North+Michigan+Avenue,+Chicago,+IL"
              target="_blank"
              rel="noreferrer"
            >
              View map
            </a>
          </div>
          <div className="col-lg-9">
            <div className="contact-office-grid">
              {offices.map((city) => (
                <article className="contact-office" key={city}>
                  <h3>{city}</h3>
                  <p>
                    205 North Michigan Avenue, Suite 810
                    <br />
                    Chicago, 60601, USA
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactOffices;
