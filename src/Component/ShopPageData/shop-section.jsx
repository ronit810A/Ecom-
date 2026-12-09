import { useMemo, useState } from "react";
import {
  FiHeart,
  FiShoppingCart,
  FiSliders,
  FiGrid,
  FiList,
  FiSearch,
} from "react-icons/fi";
import { FaStar } from "react-icons/fa";
import img1 from "../../assets/featured01.png";
import img2 from "../../assets/featured02.png";
import img3 from "../../assets/featured03.png";
import img4 from "../../assets/featured04.png";
import img5 from "../../assets/featured05.png";
import img6 from "../../assets/featured06.png";
import img8 from "../../assets/featured08.png";
import phone from "../../assets/phone.png";
import airpod from "../../assets/airpod.png";
import camera from "../../assets/camera.png";
import controller from "../../assets/controller.png";
import "../../Css/shop.css";

const products = [
  {
    id: 1,
    name: "Dell Optiplex 9020 Small Form Business Desktop",
    brand: "Dell",
    category: "Computers",
    price: 2856,
    oldPrice: 3225,
    image: img1,
    tag: "-17%",
  },
  {
    id: 2,
    name: "HP 24 All-in-One PC, Intel Core i3",
    brand: "HP",
    category: "Computers",
    price: 749,
    oldPrice: 899,
    image: img2,
    tag: "-17%",
  },
  {
    id: 3,
    name: 'Gateway 23.8" All-in-one Desktop',
    brand: "Gateway",
    category: "Computers",
    price: 629,
    oldPrice: 749,
    image: img3,
    tag: "-16%",
  },
  {
    id: 4,
    name: "HP 22 All-in-One PC, Intel Pentium Silver",
    brand: "HP",
    category: "Computers",
    price: 539,
    oldPrice: 649,
    image: img4,
    tag: "-17%",
  },
  {
    id: 5,
    name: "HP Slim Desktop, Intel Celeron, 4GB RAM",
    brand: "HP",
    category: "Computers",
    price: 399,
    oldPrice: 479,
    image: img1,
    tag: "-17%",
  },
  {
    id: 6,
    name: "Class 4K UHD LED Roku Smart TV HDR",
    brand: "Samsung",
    category: "TV & Audio",
    price: 529,
    oldPrice: 629,
    image: img6,
    tag: "-16%",
  },
  {
    id: 7,
    name: 'Galaxy Tab S7 Plus 12.4" Mystic Black',
    brand: "Samsung",
    category: "Phones & Tablets",
    price: 699,
    oldPrice: 829,
    image: img8,
    tag: "-16%",
  },
  {
    id: 8,
    name: 'HP 11.6" Chromebook, 4GB RAM, 32GB Storage',
    brand: "HP",
    category: "Computers",
    price: 249,
    oldPrice: 299,
    image: img3,
    tag: "-17%",
  },
  {
    id: 9,
    name: 'MSI Optix G272 27" Full HD Gaming Monitor',
    brand: "MSI",
    category: "Computers",
    price: 319,
    oldPrice: 379,
    image: img4,
    tag: "-16%",
  },
  {
    id: 10,
    name: 'RCA 43" Class 4K Ultra HD Roku Smart TV',
    brand: "RCA",
    category: "TV & Audio",
    price: 399,
    oldPrice: 479,
    image: img6,
    tag: "-17%",
  },
  {
    id: 11,
    name: "Bose Sport Earbuds True Wireless Headphones",
    brand: "Bose",
    category: "TV & Audio",
    price: 179,
    oldPrice: 219,
    image: airpod,
    tag: "-18%",
  },
  {
    id: 12,
    name: 'ASUS VivoBook 15.6" Laptop, Intel Core i3',
    brand: "ASUS",
    category: "Computers",
    price: 549,
    oldPrice: 649,
    image: img1,
    tag: "-15%",
  },
  {
    id: 13,
    name: "Apple Watch Series 7 GPS + Cellular",
    brand: "Apple",
    category: "Wearables",
    price: 399,
    oldPrice: 479,
    image: img5,
    tag: "-17%",
  },
  {
    id: 14,
    name: "2022 Apple 10.9-inch iPad Air Wi-Fi 64GB",
    brand: "Apple",
    category: "Phones & Tablets",
    price: 599,
    oldPrice: 699,
    image: img8,
    tag: "-14%",
  },
  {
    id: 15,
    name: "Razer Power Up Gaming Bundle V2",
    brand: "Razer",
    category: "Gaming",
    price: 89,
    oldPrice: 109,
    image: controller,
    tag: "-18%",
  },
  {
    id: 16,
    name: "Apple AirPods Pro with MagSafe Charging Case",
    brand: "Apple",
    category: "TV & Audio",
    price: 199,
    oldPrice: 249,
    image: airpod,
    tag: "-20%",
  },
  {
    id: 17,
    name: "Smartphone Pro Max with 128GB Storage",
    brand: "Apple",
    category: "Phones & Tablets",
    price: 899,
    oldPrice: 999,
    image: phone,
    tag: "-10%",
  },
  {
    id: 18,
    name: "Compact Digital Camera with 4K Video",
    brand: "Canon",
    category: "Cameras",
    price: 449,
    oldPrice: 529,
    image: camera,
    tag: "-15%",
  },
];

const categories = [
  "Computers",
  "Phones & Tablets",
  "TV & Audio",
  "Wearables",
  "Gaming",
  "Cameras",
];
const brands = ["Apple", "ASUS", "Bose", "Dell", "HP", "Samsung"];

function ShopSection() {
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("latest");
  const [layout, setLayout] = useState("grid");
  const [page, setPage] = useState(1);
  const [favorites, setFavorites] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const filteredProducts = useMemo(() => {
    const list = products.filter(
      (product) =>
        (!category || product.category === category) &&
        (!brand || product.brand === brand) &&
        product.name.toLowerCase().includes(query.toLowerCase()),
    );
    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [category, brand, query, sort]);
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / 16));
  const pageProducts = filteredProducts.slice((page - 1) * 16, page * 16);

  const toggleFavorite = (id) =>
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  const goToPage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="shop-page-section">
      <div className="container">
        <div className="shop-page-title-row">
          <div>
            <span className="shop-eyebrow">DISCOVER OUR COLLECTION</span>
            <h1>Shop</h1>
            <p>Find the right tech for every part of your life.</p>
          </div>
          <div className="shop-quick-stats">
            <span>
              <FiHeart /> {favorites.length} saved
            </span>
            <span>
              <FiShoppingCart /> {cartCount} in cart
            </span>
          </div>
        </div>

        <div className="shop-toolbar d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="shop-results-count">
            Showing{" "}
            <strong>
              {filteredProducts.length ? (page - 1) * 16 + 1 : 0}–
              {Math.min(page * 16, filteredProducts.length)}
            </strong>{" "}
            of <strong>{filteredProducts.length}</strong> results
          </div>
          <div className="shop-toolbar-controls">
            <label className="shop-sort-control">
              Sort by:
              <select
                className="form-select"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="Sort products"
              >
                <option value="latest">Latest products</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </label>
            <button
              className={`shop-view-button ${layout === "grid" ? "active" : ""}`}
              onClick={() => setLayout("grid")}
              aria-label="Grid view"
            >
              <FiGrid />
            </button>
            <button
              className={`shop-view-button ${layout === "list" ? "active" : ""}`}
              onClick={() => setLayout("list")}
              aria-label="List view"
            >
              <FiList />
            </button>
          </div>
        </div>

        <div className="row g-4 shop-main-row">
          <aside className="col-lg-3 shop-sidebar">
            <div className="shop-filter-panel">
              <div className="shop-filter-heading">
                <h2>
                  <FiSliders /> Filters
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setBrand("");
                    setQuery("");
                    setPage(1);
                  }}
                >
                  Clear all
                </button>
              </div>
              <label className="shop-search">
                <FiSearch />
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search products"
                />
              </label>
              <div className="shop-filter-group">
                <h3>Categories</h3>
                {categories.map((item) => (
                  <label className="shop-check-row" key={item}>
                    <input
                      type="radio"
                      name="category"
                      checked={category === item}
                      onChange={() => {
                        setCategory(category === item ? "" : item);
                        setPage(1);
                      }}
                    />
                    <span>{item}</span>
                    <small>
                      {
                        products.filter((product) => product.category === item)
                          .length
                      }
                    </small>
                  </label>
                ))}
              </div>
              <div className="shop-filter-group">
                <h3>Popular brands</h3>
                {brands.map((item) => (
                  <label className="shop-check-row" key={item}>
                    <input
                      type="radio"
                      name="brand"
                      checked={brand === item}
                      onChange={() => {
                        setBrand(brand === item ? "" : item);
                        setPage(1);
                      }}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
              <div className="shop-filter-promo">
                <span>WEEKLY OFFER</span>
                <h3>Upgrade your setup</h3>
                <p>Save up to 20% on selected tech.</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setBrand("");
                  }}
                >
                  Explore deals <span>→</span>
                </button>
              </div>
            </div>
          </aside>

          <div className="col-lg-9">
            <div
              className={`row g-3 shop-product-grid ${layout === "list" ? "shop-list-view" : ""}`}
            >
              {pageProducts.map((product) => (
                <div
                  className={
                    layout === "grid" ? "col-6 col-md-4 col-xl-3" : "col-12"
                  }
                  key={product.id}
                >
                  <article className="shop-product-card">
                    <div className="shop-product-image">
                      <span className="shop-product-sale">{product.tag}</span>
                      <button
                        className={`shop-favorite ${favorites.includes(product.id) ? "is-favorite" : ""}`}
                        onClick={() => toggleFavorite(product.id)}
                        aria-label={`Save ${product.name}`}
                      >
                        <FiHeart />
                      </button>
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                      />
                    </div>
                    <div className="shop-product-info">
                      <span className="shop-product-brand">
                        {product.brand}
                      </span>
                      <h3>{product.name}</h3>
                      <div className="shop-product-rating">
                        <span>
                          <FaStar />
                          <FaStar />
                          <FaStar />
                          <FaStar />
                          <FaStar />
                        </span>
                        <small>(65)</small>
                      </div>
                      <div className="shop-product-bottom">
                        <div className="shop-product-price">
                          <strong>${product.price.toLocaleString()}.00</strong>
                          <del>${product.oldPrice.toLocaleString()}.00</del>
                        </div>
                        <button
                          className="shop-add-cart"
                          onClick={() => setCartCount((count) => count + 1)}
                          aria-label={`Add ${product.name} to cart`}
                        >
                          <FiShoppingCart />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <div className="col-12">
                  <div className="shop-empty-state">
                    <h3>No products found</h3>
                    <p>Try another search or clear your filters.</p>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setCategory("");
                        setBrand("");
                        setQuery("");
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                </div>
              )}
            </div>
            {filteredProducts.length > 0 && pageCount > 1 && (
              <nav className="shop-pagination" aria-label="Product pages">
                <button
                  disabled={page === 1}
                  onClick={() => goToPage(Math.max(1, page - 1))}
                >
                  ‹
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <button
                      className={page === pageNumber ? "current" : ""}
                      key={pageNumber}
                      onClick={() => goToPage(pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ),
                )}
                <button
                  disabled={page === pageCount}
                  onClick={() => goToPage(Math.min(pageCount, page + 1))}
                >
                  ›
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ShopSection;
