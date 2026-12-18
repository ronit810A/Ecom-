import DiscountBadge from "../DiscountBadge";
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

import { formatProductPrice, stockLabel } from "../../data/product";

import useProducts from "../../hooks/useProducts";
import useCategories from "../../hooks/useCategories";
import useBrands from "../../hooks/useBrands";

import "../../Css/shop.css";

function ShopSection({
  initialCategory,
  initialBrand,
  initialQuery,
  favorites,
  toggleFavorite,
  cartCount,
  addToCart,
}) {
  // ========================================
  // Fetch Products
  // ========================================

  const allProducts = useProducts();

  const products = useMemo(
    () => allProducts.filter((product) => product.section === "products"),
    [allProducts],
  );

  // ========================================
  // Fetch Dynamic Categories
  // ========================================

  const {
    categories: databaseCategories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useCategories();

  const categories = databaseCategories.map((item) => item.name);

  // ========================================
  // Fetch Dynamic Brands
  // ========================================

  const {
    brands: databaseBrands,
    loading: brandsLoading,
    error: brandsError,
  } = useBrands();

  const brands = databaseBrands.map((item) => item.name);

  // ========================================
  // Filter States
  // ========================================

  const [category, setCategory] = useState(initialCategory ?? "");

  const [brand, setBrand] = useState(initialBrand ?? "");

  const [query, setQuery] = useState(initialQuery ?? "");

  const [sort, setSort] = useState("latest");

  const [layout, setLayout] = useState("grid");

  const [page, setPage] = useState(1);

  // ========================================
  // Filter and Sort Products
  // ========================================

  const filteredProducts = useMemo(() => {
    const list = products.filter(
      (product) =>
        (!category || product.category === category) &&
        (!brand || product.brand === brand) &&
        `${product.name} ${product.brand} ${product.category}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );

    if (sort === "price-low") {
      list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    }

    if (sort === "price-high") {
      list.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    }

    if (sort === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, category, brand, query, sort]);

  // ========================================
  // Pagination
  // ========================================

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / 16));

  const currentPage = Math.min(page, pageCount);

  const pageProducts = filteredProducts.slice(
    (currentPage - 1) * 16,
    currentPage * 16,
  );

  const goToPage = (nextPage) => {
    setPage(nextPage);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <section className="shop-page-section">
      <div className="container">
        {/* ========================================
            Shop Page Title
        ======================================== */}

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

        {/* ========================================
            Shop Toolbar
        ======================================== */}

        <div className="shop-toolbar d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="shop-results-count">
            Showing{" "}
            <strong>
              {filteredProducts.length ? (currentPage - 1) * 16 + 1 : 0}–
              {Math.min(currentPage * 16, filteredProducts.length)}
            </strong>{" "}
            of <strong>{filteredProducts.length}</strong> results
          </div>

          <div className="shop-toolbar-controls">
            {/* Sort Products */}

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

            {/* Grid View */}

            <button
              className={`shop-view-button ${
                layout === "grid" ? "active" : ""
              }`}
              onClick={() => setLayout("grid")}
              aria-label="Grid view"
            >
              <FiGrid />
            </button>

            {/* List View */}

            <button
              className={`shop-view-button ${
                layout === "list" ? "active" : ""
              }`}
              onClick={() => setLayout("list")}
              aria-label="List view"
            >
              <FiList />
            </button>
          </div>
        </div>

        {/* ========================================
            Shop Main Row
        ======================================== */}

        <div className="row g-4 shop-main-row">
          {/* ========================================
              Shop Sidebar
          ======================================== */}

          <aside className="col-lg-3 shop-sidebar">
            <div className="shop-filter-panel">
              {/* Filter Heading */}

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

              {/* Search Products */}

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

              {/* ========================================
                  Dynamic Category Filter
              ======================================== */}

              <div className="shop-filter-group">
                <h3>Categories</h3>

                {/* Category Loading */}

                {categoriesLoading && (
                  <small className="text-muted">Loading categories...</small>
                )}

                {/* Category Error */}

                {categoriesError && (
                  <small className="text-danger">
                    Failed to load categories.
                  </small>
                )}

                {/* Empty Categories */}

                {!categoriesLoading &&
                  !categoriesError &&
                  categories.length === 0 && (
                    <small>No categories available.</small>
                  )}

                {/* Category List */}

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

              {/* ========================================
                  Dynamic Brand Filter
              ======================================== */}

              <div className="shop-filter-group">
                <h3>Popular brands</h3>

                {/* Brand Loading */}

                {brandsLoading && (
                  <small className="text-muted">Loading brands...</small>
                )}

                {/* Brand Error */}

                {brandsError && (
                  <small className="text-danger">Failed to load brands.</small>
                )}

                {/* Empty Brands */}

                {!brandsLoading && !brandsError && brands.length === 0 && (
                  <small>No brands available.</small>
                )}

                {/* Dynamic Brand List */}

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

                    {/* Brand Product Count */}

                    <small>
                      {
                        products.filter((product) => product.brand === item)
                          .length
                      }
                    </small>
                  </label>
                ))}
              </div>

              {/* ========================================
                  Shop Promotional Banner
              ======================================== */}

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

          {/* ========================================
              Product Listing
          ======================================== */}

          <div className="col-lg-9">
            <div
              className={`row g-3 shop-product-grid ${
                layout === "list" ? "shop-list-view" : ""
              }`}
            >
              {/* Product Cards */}

              {pageProducts.map((product) => (
                <div
                  className={
                    layout === "grid" ? "col-6 col-md-4 col-xl-3" : "col-12"
                  }
                  key={product.id}
                >
                  <article className="shop-product-card">
                    {/* Product Image */}

                    <div className="shop-product-image">
                      {/* Discount Badge */}

                      <DiscountBadge
                        product={product}
                        className="shop-product-sale"
                      />

                      {/* Wishlist Button */}

                      <button
                        className={`shop-favorite ${
                          favorites.includes(product.id) ? "is-favorite" : ""
                        }`}
                        onClick={() => toggleFavorite(product.id)}
                        aria-pressed={favorites.includes(product.id)}
                        aria-label={`Save ${product.name}`}
                      >
                        <FiHeart />
                      </button>

                      {/* Product Details Link */}

                      <Link
                        className="product-card-photo-link"
                        to={`/shop/product/${product.id}`}
                      >
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                          />
                        ) : (
                          <span>{product.name}</span>
                        )}
                      </Link>
                    </div>

                    {/* Product Information */}

                    <div className="shop-product-info">
                      {/* Product Brand */}

                      <span className="shop-product-brand">
                        {product.brand}
                      </span>

                      {/* Product Name */}

                      <h3>
                        <Link
                          className="product-name-link"
                          to={`/shop/product/${product.id}`}
                        >
                          {product.name}
                        </Link>
                      </h3>

                      {/* Product Rating */}

                      <div className="shop-product-rating">
                        <span>
                          <FaStar />
                          <FaStar />
                          <FaStar />
                          <FaStar />
                          <FaStar />
                        </span>

                        {product.reviewCount != null && (
                          <small>({product.reviewCount})</small>
                        )}

                        <small>{stockLabel(product.stock)}</small>
                      </div>

                      {/* Product Bottom */}

                      <div className="shop-product-bottom">
                        {/* Product Price */}

                        <div className="shop-product-price">
                          <strong>{formatProductPrice(product.price)}</strong>

                          {product.price != null &&
                            product.oldPrice > product.price && (
                              <del>{formatProductPrice(product.oldPrice)}</del>
                            )}
                        </div>

                        {/* Add to Cart */}

                        <button
                          className="shop-add-cart"
                          disabled={product.price == null || !product.remaining}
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

              {/* ========================================
                  Empty Product State
              ======================================== */}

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

            {/* ========================================
                Product Pagination
            ======================================== */}

            {filteredProducts.length > 0 && pageCount > 1 && (
              <nav className="shop-pagination" aria-label="Product pages">
                {/* Previous Page */}

                <button
                  disabled={currentPage === 1}
                  onClick={() => goToPage(Math.max(1, currentPage - 1))}
                >
                  ‹
                </button>

                {/* Page Numbers */}

                {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <button
                      className={currentPage === pageNumber ? "current" : ""}
                      key={pageNumber}
                      onClick={() => goToPage(pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ),
                )}

                {/* Next Page */}

                <button
                  disabled={currentPage === pageCount}
                  onClick={() => goToPage(Math.min(pageCount, currentPage + 1))}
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
