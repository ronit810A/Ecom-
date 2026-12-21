import { useRef, useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiEye,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";

import { money } from "./sample";
import { Badge, Dialog, Heading, IconButton, Panel, Thumb } from "./ui";

import { uploadProductImage, request } from "../hooks/auth";
import { useProductsUpdate } from "../hooks/useProducts";
import useCategories from "../hooks/useCategories";
import useBrands from "../hooks/useBrands";

// ========================================
// Stock Status
// ========================================

function getStockStatus(stock) {
  if (!Number.isInteger(stock) || stock < 0) {
    return "Stock unavailable";
  }

  if (stock === 0) {
    return "Out of stock";
  }

  if (stock <= 5) {
    return "Low stock";
  }

  return "In stock";
}

// ========================================
// Product List & Inventory Management
// ========================================

export function ProductList({
  items,
  go,
  startQuery,
  onEdit,
  onDelete,
  inventory,
}) {
  const { updateProductStock, refreshProducts } = useProductsUpdate();

  const [query, setQuery] = useState(startQuery);
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [stockProduct, setStockProduct] = useState(null);
  const [newStock, setNewStock] = useState("");
  const [updatingStock, setUpdatingStock] = useState(false);

  // ========================================
  // Update Product Stock
  // ========================================

  async function updateStock() {
    if (!stockProduct || updatingStock) return;

    const quantity = Number(newStock);

    if (
      String(newStock).trim() === "" ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > 2147483647
    ) {
      alert("Please enter a valid stock quantity.");
      return;
    }

    setUpdatingStock(true);

    try {
      const { csrfToken } = await request("/auth/csrf");

      const result = await request(`/admin/products/${stockProduct.id}/stock`, {
        method: "PUT",

        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },

        body: JSON.stringify({
          stock: quantity,
          expectedStock: stockProduct.stock,
        }),
      });

      updateProductStock(result.id, result.stock);

      alert(result.message);

      setStockProduct(null);
    } catch (error) {
      if (error.status === 409) { setStockProduct(null); refreshProducts(); }
      alert(error.message);
    } finally {
      setUpdatingStock(false);
    }
  }

  // ========================================
  // Dynamic Inventory Summary
  // ========================================

  const inventorySummary = {
    total: items.length,

    inStock: items.filter((p) => p.stock > 5).length,

    lowStock: items.filter((p) => p.stock >= 1 && p.stock <= 5).length,

    outOfStock: items.filter((p) => p.stock === 0).length,

    totalQuantity: items.reduce((total, p) => total + (p.stock ?? 0), 0),
  };

  const dynamicCategories = [
    ...new Set(items.map((p) => p.category).filter(Boolean)),
  ].sort();

  // ========================================
  // Product Filters
  // ========================================

  const filtered = items.filter((p) => {
    const status = getStockStatus(p.stock);

    return (
      (p.name + " " + p.brand)
        .toLowerCase()
        .includes(query.toLowerCase().trim()) &&
      (!category || category === p.category) &&
      (!stock ||
        (stock === "Needs restock" &&
          (status === "Low stock" || status === "Out of stock")) ||
        stock === status)
    );
  });

  // Pagination

  const last = Math.max(1, Math.ceil(filtered.length / 8));

  const active = Math.min(page, last);
  const start = (active - 1) * 8;

  const product = dialog?.item;
  const close = () => setDialog(null);

  return (
    <>
      <Heading
        title={inventory ? "Inventory" : "All Products"}
        subtitle="Manage your product catalog and stock levels."
      >
        <button className="primary" onClick={() => go("Add Product")}>
          <FiPlus /> Add New Product
        </button>
      </Heading>

      {/* Inventory Summary */}

      {inventory && (
        <div className="row g-3 mb-4">
          {[
            ["Total Products", inventorySummary.total, ""],
            ["In Stock", inventorySummary.inStock, "In stock"],
            ["Low Stock", inventorySummary.lowStock, "Low stock"],
            ["Out of Stock", inventorySummary.outOfStock, "Out of stock"],
            ["Total Quantity", inventorySummary.totalQuantity, ""],
          ].map(([label, value, filter]) => (
            <div className="col-6 col-md" key={label}>
              <button
                type="button"
                className="w-100 border-0 bg-transparent p-0 text-start"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setStock(filter);
                  setCategory("");
                  setQuery("");
                  setPage(1);
                }}
              >
                <Panel>
                  <p className="mb-2">{label}</p>

                  <h3 className="mb-0">{value}</h3>
                </Panel>
              </button>
            </div>
          ))}
        </div>
      )}

      <Panel>
        {/* Product Filters */}

        <div className="filters" onChange={() => setPage(1)}>
          <label className="search">
            <FiSearch />

            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>

            {dynamicCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Stock"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          >
            <option value="">All stock</option>

            <option>Needs restock</option>
            <option>In stock</option>
            <option>Low stock</option>
            <option>Out of stock</option>
          </select>
        </div>

        {/* Products Table */}

        <div className="table-responsive">
          <table className="data-table catalog">
            <thead>
              <tr>
                {[
                  "Product",
                  "Category",
                  "Brand",
                  "Price",
                  "Stock",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.slice(start, start + 8).map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="identity">
                      <Thumb item={p} />

                      <b>{p.name}</b>
                    </div>
                  </td>

                  <td>{p.category}</td>

                  <td>{p.brand}</td>

                  <td>{money(p.price)}</td>

                  <td className={p.stock <= 5 ? "warning" : ""}>{p.stock}</td>

                  <td>
                    <Badge>{getStockStatus(p.stock)}</Badge>
                  </td>

                  <td>
                    <div className="row-actions">
                      {/* Update Stock Button */}

                      {inventory && (
                        <button
                          type="button"
                          onClick={() => {
                            setStockProduct(p);
                            setNewStock(p.stock ?? "");
                          }}
                        >
                          Update Stock
                        </button>
                      )}

                      {/* Edit Product */}

                      <IconButton
                        label={"Edit " + p.name}
                        onClick={() => onEdit(p)}
                      >
                        <FiEdit2 />
                      </IconButton>

                      {/* View Product */}

                      <IconButton
                        label={"View " + p.name}
                        onClick={() => setDialog({ item: p })}
                      >
                        <FiEye />
                      </IconButton>

                      {/* Delete Product */}

                      <IconButton
                        label={"Delete " + p.name}
                        onClick={() =>
                          setDialog({
                            item: p,
                            remove: true,
                          })
                        }
                      >
                        <FiTrash2 />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!filtered.length && (
          <p className="empty">No products match these filters.</p>
        )}

        {/* Pagination */}

        <div className="pager">
          <span>
            Showing {filtered.length ? start + 1 : 0}–
            {Math.min(start + 8, filtered.length)} of {filtered.length}
          </span>

          <div>
            <IconButton
              label="Previous page"
              disabled={active === 1}
              onClick={() => setPage(active - 1)}
            >
              <FiChevronLeft />
            </IconButton>

            {Array.from({ length: last }, (_, i) => (
              <button
                className={i + 1 === active ? "selected" : ""}
                key={i}
                onClick={() => setPage(i + 1)}
              >
                {i + 1}
              </button>
            ))}

            <IconButton
              label="Next page"
              disabled={active === last}
              onClick={() => setPage(active + 1)}
            >
              <FiChevronRight />
            </IconButton>
          </div>
        </div>
      </Panel>

      {/* ========================================
          Update Stock Dialog
      ======================================== */}

      {stockProduct && (
        <Dialog title="Update Stock" close={() => setStockProduct(null)}>
          <div className="identity">
            <Thumb item={stockProduct} />

            <b>{stockProduct.name}</b>
          </div>

          <p>Current Stock: {stockProduct.stock ?? "N/A"}</p>

          <label>
            New Stock Quantity
            <input
              type="number"
              min="0"
              max="2147483647"
              step="1"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
            />
          </label>

          <div className="actions">
            <button type="button" onClick={() => setStockProduct(null)}>
              Cancel
            </button>

            <button
              type="button"
              className="primary"
              disabled={updatingStock}
              onClick={updateStock}
            >
              {updatingStock ? "Updating..." : "Update Stock"}
            </button>
          </div>
        </Dialog>
      )}

      {/* ========================================
          Product View and Delete Dialog
      ======================================== */}

      {dialog && (
        <Dialog
          title={dialog.remove ? "Delete Product?" : "Product details"}
          close={close}
        >
          <div className="identity">
            <Thumb item={product} />

            <b>{product.name}</b>
          </div>

          {dialog.remove ? (
            <>
              <p>
                Are you sure you want to delete this product? This action cannot
                be undone.
              </p>

              <div className="actions">
                <button onClick={close}>Cancel</button>

                <button
                  className="danger"
                  onClick={() => {
                    onDelete(product);
                    close();
                  }}
                >
                  Delete
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {product.category} · {product.brand} · {money(product.price)} ·{" "}
                {product.stock} in stock
              </p>

              <p>{product.description}</p>

              <p>{product.features}</p>

              <button className="primary" onClick={() => onEdit(product)}>
                Edit Product
              </button>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}

// ========================================
// Product Image Upload
// ========================================

function ImageDrop({ image, setImage, uploading, setUploading }) {
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");

  const busy = useRef(false);

  async function pick(file) {
    if (!file || busy.current) return;

    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Choose a PNG, JPEG or WebP image under 5 MB.");

      return;
    }

    setError("");

    busy.current = true;

    setUploading(true);

    try {
      const result = await uploadProductImage(file);

      setImage(result.image);
    } catch (error) {
      setError(error.message);
    } finally {
      busy.current = false;

      setUploading(false);
    }
  }

  const preview =
    image?.startsWith("/uploads/products/") && import.meta.env.DEV
      ? `http://${window.location.hostname}:5000${image}`
      : image;

  return (
    <>
      <label
        className={"dropzone " + (drag ? "drag" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);

          pick(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          className="visually-hidden"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={(e) => {
            pick(e.target.files[0]);

            e.target.value = "";
          }}
        />

        {image ? (
          <img src={preview} alt="Product preview" />
        ) : (
          <FiUploadCloud />
        )}

        <span>
          {uploading ? (
            "Uploading image..."
          ) : (
            <>
              Drag and drop an image or <b>browse files</b>
            </>
          )}
        </span>

        <small>PNG, JPEG or WebP · Up to 5 MB</small>
      </label>

      {image && (
        <button
          className="text-action"
          type="button"
          disabled={uploading}
          onClick={() => setImage("")}
        >
          <FiX /> Remove image
        </button>
      )}

      {error && <p role="alert">{error}</p>}
    </>
  );
}

// ========================================
// Add and Edit Product Form
// ========================================

export function ProductForm({ initial, save, cancel }) {
  const [image, setImage] = useState(
    initial?.imagePath ?? initial?.image ?? "",
  );

  const [uploading, setUploading] = useState(false);

  const [price, setPrice] = useState(initial?.oldPrice ?? initial?.price ?? "");

  const [sale, setSale] = useState(
    initial?.oldPrice != null ? (initial?.price ?? "") : "",
  );

  // ========================================
  // Dynamic Categories from Database
  // ========================================

  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useCategories();

  const dynamicCategories = categories.map((category) => category.name);

  // ========================================
  // Dynamic Brands from Database
  // ========================================

  const { brands, loading: brandsLoading, error: brandsError } = useBrands();

  const dynamicBrands = brands.map((brand) => brand.name);

  // Selected Category and Brand

  const [selectedCategory, setSelectedCategory] = useState(
    initial?.category || "",
  );

  const [selectedBrand, setSelectedBrand] = useState(initial?.brand || "");

  // ========================================
  // Discount Calculation
  // ========================================

  const discount =
    +price && sale !== "" ? Math.round((1 - sale / price) * 100) : 0;

  // Disable Save During Loading or Errors

  const cannotSave =
    uploading ||
    categoriesLoading ||
    Boolean(categoriesError) ||
    dynamicCategories.length === 0 ||
    brandsLoading ||
    Boolean(brandsError) ||
    dynamicBrands.length === 0;

  // ========================================
  // Submit Product Form
  // ========================================

  function submit(event) {
    event.preventDefault();

    if (cannotSave) return;

    const values = Object.fromEntries(new FormData(event.currentTarget));

    // Validate Selected Category

    if (!dynamicCategories.includes(values.category)) {
      alert("Please select a valid category.");
      return;
    }

    // Validate Selected Brand

    if (!dynamicBrands.includes(values.brand)) {
      alert("Please select a valid brand.");
      return;
    }

    save({
      ...initial,
      ...values,

      name: values.name.trim(),

      image,

      price: +price,

      sale: sale === "" ? null : +sale,

      stock: +values.stock,
    });
  }

  return (
    <form onSubmit={submit}>
      <Heading
        title={initial ? "Edit Product" : "Add Product"}
        subtitle="Manage product information, pricing and inventory."
      >
        <button type="button" onClick={cancel}>
          Cancel
        </button>

        <button type="submit" className="primary" disabled={cannotSave}>
          {uploading ? "Uploading..." : "Save Product"}
        </button>
      </Heading>

      <div className="split editor">
        {/* Left Column */}

        <div className="stack">
          {/* Product Information */}

          <Panel title="Product Information">
            <label>
              Product name
              <input
                required
                pattern=".*\S.*"
                name="name"
                defaultValue={initial?.name}
                placeholder="Enter product name"
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                rows="4"
                defaultValue={initial?.description}
                placeholder="Describe your product..."
              />
            </label>

            <label>
              Product features
              <textarea
                name="features"
                rows="3"
                defaultValue={
                  Array.isArray(initial?.features)
                    ? initial.features.join("\n")
                    : initial?.features || ""
                }
                placeholder="Enter one feature per line"
              />
            </label>
          </Panel>

          {/* Product Image */}

          <Panel title="Product Image">
            <ImageDrop
              image={image}
              setImage={setImage}
              uploading={uploading}
              setUploading={setUploading}
            />
          </Panel>
        </div>

        {/* Right Column */}

        <div className="stack">
          {/* ========================================
              Organization
          ======================================== */}

          <Panel title="Organization">
            {/* Category Loading */}

            {categoriesLoading && (
              <p className="text-muted">Loading categories...</p>
            )}

            {/* Category Error */}

            {categoriesError && (
              <p className="text-danger">
                Failed to load categories. Please try again.
              </p>
            )}

            {/* Empty Categories */}

            {!categoriesLoading &&
              !categoriesError &&
              dynamicCategories.length === 0 && (
                <p className="text-warning">Please create a category first.</p>
              )}

            {/* Brand Loading */}

            {brandsLoading && <p className="text-muted">Loading brands...</p>}

            {/* Brand Error */}

            {brandsError && (
              <p className="text-danger">
                Failed to load brands. Please try again.
              </p>
            )}

            {/* Empty Brands */}

            {!brandsLoading && !brandsError && dynamicBrands.length === 0 && (
              <p className="text-warning">Please create a brand first.</p>
            )}

            {/* Dynamic Category Dropdown */}

            <label>
              Category
              <select
                name="category"
                required
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                disabled={categoriesLoading || Boolean(categoriesError)}
              >
                <option disabled value="">
                  Select category
                </option>

                {dynamicCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            {/* Dynamic Brand Dropdown */}

            <label>
              Brand
              <select
                name="brand"
                required
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                disabled={brandsLoading || Boolean(brandsError)}
              >
                <option disabled value="">
                  Select brand
                </option>

                {dynamicBrands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </label>

            {/* Product Status */}

            <label>
              Status
              <select
                name="status"
                required
                defaultValue={initial?.status || "Active"}
              >
                <option value="Active">Active</option>

                <option value="Draft">Draft</option>

                <option value="Inactive">Inactive</option>
              </select>
            </label>
          </Panel>

          {/* ========================================
              Pricing and Inventory
          ======================================== */}

          <Panel title="Pricing & Inventory">
            <label>
              Regular price ($)
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>

            <label>
              Sale price ($)
              <input
                type="number"
                min="0.01"
                step="0.01"
                max={price}
                placeholder="0.00"
                value={sale}
                onChange={(e) => setSale(e.target.value)}
              />
            </label>

            <label>
              Discount
              <input readOnly value={Math.max(0, discount) + "%"} />
            </label>

            <label>
              Stock quantity
              <input
                type="number"
                required
                min="0"
                name="stock"
                defaultValue={initial?.stock}
                placeholder="0"
              />
            </label>
          </Panel>
        </div>
      </div>
    </form>
  );
}
