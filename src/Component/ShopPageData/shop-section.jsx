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
import { Link } from "react-router-dom";
import { formatProductPrice, products } from "./shop-products";
import "../../Css/shop.css";

const categories = [
  "Computers",
  "Phones & Tablets",
  "TV & Audio",
  "Wearables",
  "Gaming",
  "Cameras",
];
const brands = ["Apple", "ASUS", "Bose", "Dell", "HP", "Samsung"];

function ShopSection({ initialCategory, initialBrand, initialQuery, favorites, toggleFavorite, cartCount, addToCart }) {
  const [category, setCategory] = useState(categories.includes(initialCategory) ? initialCategory : "");
  const [brand, setBrand] = useState(brands.includes(initialBrand) ? initialBrand : "");
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState("latest");
  const [layout, setLayout] = useState("grid");
  const [page, setPage] = useState(1);
  const filteredProducts = useMemo(() => {
    const list = products.filter(
      (product) =>
        (!category || product.category === category) &&
        (!brand || product.brand === brand) &&
        `${product.name} ${product.brand} ${product.category}`.toLowerCase().includes(query.trim().toLowerCase()),
    );
    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [category, brand, query, sort]);
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / 16));
  const pageProducts = filteredProducts.slice((page - 1) * 16, page * 16);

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
            <Link className="shop-stat-link" to="/wishlist">
              <FiHeart /> {favorites.length} saved
            </Link>
            <Link className="shop-stat-link" to="/cart">
              <FiShoppingCart /> {cartCount} in cart
            </Link>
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
                        aria-pressed={favorites.includes(product.id)}
                        aria-label={`Save ${product.name}`}
                      >
                        <FiHeart />
                      </button>
                      <Link className="product-card-photo-link" to={`/shop/product/${product.id}`}>
                        <img src={product.image} alt={product.name} loading="lazy" />
                      </Link>
                    </div>
                    <div className="shop-product-info">
                      <span className="shop-product-brand">
                        {product.brand}
                      </span>
                      <h3><Link className="product-name-link" to={`/shop/product/${product.id}`}>{product.name}</Link></h3>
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
                          <strong>{formatProductPrice(product.price)}</strong>
                          <del>{formatProductPrice(product.oldPrice)}</del>
                        </div>
                        <button
                          className="shop-add-cart"
                          onClick={() => addToCart(product.id)}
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
