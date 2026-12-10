import ShopBreadcrumb from "../Component/ShopPageData/shop-breadcrumb";
import teamImage from "../assets/team-2.png";
import "../Css/careers.css";

function Careers() {
  return (
    <main>
      <ShopBreadcrumb currentPage="Careers" />
      <div className="careers-page container">
        <header className="careers-hero">
          <h1>Work with us</h1>
          <img
            src={teamImage}
            alt="Five colleagues gathered around a laptop"
            width="1200"
            height="429"
          />
        </header>

        <div className="careers-sections">
          <p className="careers-intro">
            Help us build a marketplace where shoppers can discover products
            from independent sellers. There is room for many kinds of work
            behind a good shopping experience, from writing a clear product
            description to making it easier to find the right item. We welcome
            people with different backgrounds, skills, and perspectives.
          </p>
          <section aria-labelledby="programs-and-internships">
            <h2 id="programs-and-internships">Programs and Internships</h2>
            <p>
              An e-commerce internship can give you a look at what happens
              between a seller publishing a listing and a customer placing an
              order. Depending on the program, that could mean reviewing product
              information, exploring where shoppers get stuck, or helping
              sellers prepare their catalogs for launch.
            </p>
            <p>
              Start by thinking about the kind of problem you would like to work
              on. If you enjoy writing, you might be drawn to product content or
              customer guides. If you like working with data, marketplace
              operations can offer questions like which products are difficult
              to find and where listings need more detail. Design and
              engineering offer another way to improve those experiences.
            </p>
            <p>
              When a program is listed, review its eligibility, schedule, and
              application instructions. If it asks for a work sample, choose a
              class project, portfolio piece, or personal project that shows
              your contribution. Briefly explain the problem, what you did, and
              what you learned along the way.
            </p>
          </section>
          <section aria-labelledby="current-openings">
            <h2 id="current-openings">Current Openings</h2>
            <p>
              There are currently no roles listed. When a position is available,
              its listing will include the team, responsibilities, and how to
              apply.
            </p>
            <p>
              Marketplace work spans several areas. Product and engineering
              improve tools like search, browsing, and seller dashboards.
              Catalog operations help keep product details consistent across
              categories. Customer support and seller operations work on
              everyday questions about listings, orders, and returns.
            </p>
            <p>
              When reviewing a role, look at the day-to-day responsibilities and
              check the location, working hours, and experience requirements.
              Use the instructions in the listing to submit your materials. A
              short example that connects your experience to the work described
              can help explain why the role interests you.
            </p>
          </section>
          <section aria-labelledby="behind-the-mission">
            <h2 id="behind-the-mission">Behind the Mission</h2>
            <p>
              We want it to be easier for shoppers to find what they need and
              for independent shops to reach new customers. That means making
              listings easier to browse, helping sellers present their products
              clearly, and supporting customers throughout their purchase.
            </p>
            <p>
              A product page should answer the questions a shopper would ask in
              a store. For an electronics accessory, that might mean showing
              which devices it fits, what comes in the box, and how to return it
              if it is unsuitable. Clear photos and consistent specifications
              make it easier to compare similar products and choose with
              confidence.
            </p>
            <p>
              Independent sellers have their own needs. They need a clear way to
              add products, update stock, and see which orders require
              attention. A straightforward seller tool can save time on
              repetitive tasks so shops can spend more of their day serving
              customers.
            </p>
            <p>
              These parts of the marketplace affect one another. A question that
              comes up repeatedly in customer support might point to a missing
              detail on a product page. Feedback from sellers might reveal that
              a listing form needs clearer instructions. Paying attention to
              those patterns helps us decide where small changes could make the
              biggest difference.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

export default Careers;
