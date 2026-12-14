import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaStar, FaStore } from "react-icons/fa";
import {
  FiArrowRight,
  FiMapPin,
  FiPhone,
  FiSearch,
  FiSliders,
} from "react-icons/fi";
import acerLogo from "../../assets/acer.svg";
import asusLogo from "../../assets/assus.svg";
import dellLogo from "../../assets/dell.svg";
import nokiaLogo from "../../assets/nokia.svg";
import vaioLogo from "../../assets/vaio.svg";
import casioLogo from "../../assets/casio.svg";
import samsungLogo from "../../assets/samsung.png";
import "../../Css/vendors.css";

const vendors = [
  {
    name: "360 Products",
    logo: dellLogo,
    since: 2012,
    products: 360,
    location: "5171 W Campbell Ave, Kent, Utah 53127",
    phone: "+1 (540) 025-1245",
    category: "Computers & Laptop",
    rating: 4.8,
    reviews: 65,
  },
  {
    name: "Tech Haven",
    logo: samsungLogo,
    since: 2015,
    products: 248,
    location: "18 Market Street, San Francisco, CA",
    phone: "+1 (415) 555-0182",
    category: "Phones & Electronics",
    rating: 4.7,
    reviews: 48,
  },
  {
    name: "Digital World",
    logo: acerLogo,
    since: 2018,
    products: 195,
    location: "240 Lakeview Road, Austin, TX",
    phone: "+1 (512) 555-0146",
    category: "Computers & Laptop",
    rating: 4.9,
    reviews: 92,
  },
  {
    name: "Smart Choice",
    logo: asusLogo,
    since: 2016,
    products: 152,
    location: "75 King Street, Seattle, WA",
    phone: "+1 (206) 555-0131",
    category: "Phones & Electronics",
    rating: 4.6,
    reviews: 37,
  },
  {
    name: "Gadget Central",
    logo: nokiaLogo,
    since: 2014,
    products: 421,
    location: "901 Broadway, New York, NY",
    phone: "+1 (212) 555-0190",
    category: "Gaming & Accessories",
    rating: 4.8,
    reviews: 73,
  },
  {
    name: "NextWave Electronics",
    logo: vaioLogo,
    since: 2020,
    products: 118,
    location: "36 Ocean Avenue, San Diego, CA",
    phone: "+1 (619) 555-0124",
    category: "Phones & Electronics",
    rating: 4.5,
    reviews: 26,
  },
  {
    name: "Prime Tech Store",
    logo: casioLogo,
    since: 2013,
    products: 287,
    location: "1200 Central Ave, Denver, CO",
    phone: "+1 (303) 555-0118",
    category: "Computers & Laptop",
    rating: 4.9,
    reviews: 81,
  },
  {
    name: "Urban Gadgets",
    logo: samsungLogo,
    since: 2019,
    products: 94,
    location: "62 Pine Street, Portland, OR",
    phone: "+1 (503) 555-0162",
    category: "Gaming & Accessories",
    rating: 4.6,
    reviews: 31,
  },
  {
    name: "Bright Devices",
    logo: dellLogo,
    since: 2017,
    products: 203,
    location: "804 Grand Avenue, Chicago, IL",
    phone: "+1 (312) 555-0175",
    category: "Phones & Electronics",
    rating: 4.7,
    reviews: 54,
  },
  {
    name: "The Laptop Lab",
    logo: acerLogo,
    since: 2011,
    products: 314,
    location: "44 Hillcrest Drive, Boston, MA",
    phone: "+1 (617) 555-0143",
    category: "Computers & Laptop",
    rating: 4.9,
    reviews: 106,
  },
  {
    name: "PlayPoint",
    logo: asusLogo,
    since: 2021,
    products: 76,
    location: "19 River Road, Miami, FL",
    phone: "+1 (305) 555-0126",
    category: "Gaming & Accessories",
    rating: 4.5,
    reviews: 19,
  },
  {
    name: "Everyday Electronics",
    logo: nokiaLogo,
    since: 2016,
    products: 167,
    location: "225 Sunset Blvd, Los Angeles, CA",
    phone: "+1 (323) 555-0199",
    category: "Phones & Electronics",
    rating: 4.8,
    reviews: 68,
  },
];

const categories = [
  "All vendors",
  "Computers & Laptop",
  "Phones & Electronics",
  "Gaming & Accessories",
];

function VendorSection() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All vendors");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const [followedVendors, setFollowedVendors] = useState([]);

  const filteredVendors = useMemo(() => {
    const results = vendors.filter(
      (vendor) =>
        (category === "All vendors" || vendor.category === category) &&
        `${vendor.name} ${vendor.category} ${vendor.location}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
    if (sort === "name") results.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "products") results.sort((a, b) => b.products - a.products);
    if (sort === "rating") results.sort((a, b) => b.rating - a.rating);
    return results;
  }, [category, query, sort]);

  const pageSize = 9;
  const pageCount = Math.max(1, Math.ceil(filteredVendors.length / pageSize));
  const pageVendors = filteredVendors.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const toggleFollow = (name) =>
    setFollowedVendors((current) =>
      current.includes(name)
        ? current.filter((vendor) => vendor !== name)
        : [...current, name],
    );

  const goToPage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="vendors-page">
      <div className="vendors-breadcrumb">
        <div className="container">
          <Link to="/">Home</Link>
          <span>›</span>
          <span aria-current="page">Vendors</span>
        </div>
      </div>
      <div className="container vendors-container">
        <header className="vendors-heading">
          <div>
            <span className="vendors-kicker">OUR MARKETPLACE</span>
            <h1>Vendors Listing</h1>
            <p>Meet the independent shops bringing you the best in tech.</p>
          </div>
          <div className="vendors-total">
            <FaStore />
            <span>
              <strong>780</strong>
              <small>trusted vendors</small>
            </span>
          </div>
        </header>

        <div className="vendors-cta-row">
          <p>Find your favorite store and explore its latest collection.</p>
          <div className="vendors-cta-actions">
            <Link to="/contact-us#contact-form">Support ticket</Link>
            <Link to="/contact-us#contact-form">Become an affiliate</Link>
            <Link id="open-shop" className="vendors-open-shop" to="/contact-us#contact-form">
              Open a shop <FiArrowRight />
            </Link>
          </div>
        </div>

        <div className="vendors-toolbar">
          <div className="vendors-result-count">
            Showing{" "}
            <strong>
              {filteredVendors.length ? (page - 1) * pageSize + 1 : 0}–
              {Math.min(page * pageSize, filteredVendors.length)}
            </strong>{" "}
            of <strong>{filteredVendors.length}</strong> vendors
          </div>
          <div className="vendors-controls">
            <label className="vendors-search">
              <FiSearch />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search vendors"
                aria-label="Search vendors"
              />
            </label>
            <label className="vendors-category">
              <FiSliders />
              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter vendors by category"
              >
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="vendors-sort">
              Sort by{" "}
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="Sort vendors"
              >
                <option value="featured">Featured</option>
                <option value="name">Name: A to Z</option>
                <option value="products">Most products</option>
                <option value="rating">Top rated</option>
              </select>
            </label>
          </div>
        </div>

        <div className="row g-4 vendors-grid">
          {pageVendors.map((vendor, index) => (
            <div className="col-md-6 col-xl-4" key={vendor.name}>
              <article className="vendor-card">
                <div className={`vendor-card-cover vendor-cover-${index % 4}`}>
                  <span>{vendor.category}</span>
                  <button
                    type="button"
                    className={
                      followedVendors.includes(vendor.name)
                        ? "is-following"
                        : ""
                    }
                    onClick={() => toggleFollow(vendor.name)}
                  >
                    {followedVendors.includes(vendor.name)
                      ? "Following"
                      : "+ Follow"}
                  </button>
                </div>
                <div className="vendor-card-body">
                  <div className="vendor-logo-wrap">
                    <img src={vendor.logo} alt={`${vendor.name} logo`} />
                  </div>
                  <div className="vendor-name-row">
                    <div>
                      <h2>{vendor.name}</h2>
                      <span className="vendor-member">
                        Member since {vendor.since}
                      </span>
                    </div>
                    <div className="vendor-rating">
                      <FaStar />
                      <strong>{vendor.rating}</strong>
                      <small>({vendor.reviews})</small>
                    </div>
                  </div>
                  <div className="vendor-products-count">
                    <strong>{vendor.products}</strong> products available
                  </div>
                  <div className="vendor-contact">
                    <span>
                      <FiMapPin />
                      {vendor.location}
                    </span>
                    <a href={`tel:${vendor.phone.replace(/[^+\d]/g, "")}`}>
                      <FiPhone />
                      {vendor.phone}
                    </a>
                  </div>
                  <Link className="vendor-view-shop" to="/shop">
                    Visit shop <FiArrowRight />
                  </Link>
                </div>
              </article>
            </div>
          ))}
          {pageVendors.length === 0 && (
            <div className="col-12">
              <div className="vendors-empty">
                <h2>No vendors found</h2>
                <p>Try another search or choose a different category.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("All vendors");
                    setPage(1);
                  }}
                >
                  Reset filters
                </button>
              </div>
            </div>
          )}
        </div>

        {pageCount > 1 && (
          <nav className="vendors-pagination" aria-label="Vendor pages">
            <button disabled={page === 1} onClick={() => goToPage(page - 1)}>
              ‹
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map(
              (number) => (
                <button
                  className={page === number ? "active" : ""}
                  key={number}
                  onClick={() => goToPage(number)}
                >
                  {number}
                </button>
              ),
            )}
            <button
              disabled={page === pageCount}
              onClick={() => goToPage(page + 1)}
            >
              ›
            </button>
          </nav>
        )}

        <div className="vendors-bottom-note">
          <span>SELL WITH US</span>
          <h2>Have a shop of your own?</h2>
          <p>
            Join our growing community of independent sellers and reach more
            customers.
          </p>
          <Link to="/contact-us#contact-form">
            Become a vendor <FiArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default VendorSection;
