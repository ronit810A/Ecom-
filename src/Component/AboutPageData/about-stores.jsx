const stores = [
  "Melbourne",
  "San Francisco",
  "Byron Bay",
  "Sydney",
  "Sweden",
  "Ha Noi",
  "Bangkok",
  "Seoul",
  "Paris",
];

function AboutStores() {
  return (
    <section className="about-section about-stores" id="stores">
      <div className="container">
        <div className="row">
          <div className="col-lg-10 mx-auto">
            <div className="heading about-section-heading about-stores-heading">
              <div>
                <h2>Visit our stores</h2>
                <p>Find us at these locations</p>
              </div>
            </div>
            <div className="about-store-grid">
              {stores.map((city) => (
                <article className="about-store-card" key={city}>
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

export default AboutStores;
