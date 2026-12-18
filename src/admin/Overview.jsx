
import { useState } from "react";
import { FiCalendar, FiChevronDown, FiPlus } from "react-icons/fi";
import { money, orders, profile } from "./sample";
import { Avatar, Heading, More, Panel, Thumb } from "./ui";
import { Metrics, OrderChart, Revenue, Sales } from "./Charts";
import useCategories from "../hooks/useCategories";
import useBrands from "../hooks/useBrands";
import { useProductsUpdate } from "../hooks/useProducts";
import { useAuth, request, uploadBrandLogo } from "../hooks/auth";

// ========================================
// Brand Logo URL
// ========================================

function brandLogoUrl(logo) {
  if (!logo) return "";

  const api =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? `http://${window.location.hostname}:5000/api`
      : "/api");

  return new URL(
    logo,
    new URL(api, window.location.origin)
  ).href;
}

// ========================================
// Orders
// ========================================

function Orders({ go, full = false }) {
  return (
    <Panel
      title={full ? "Order History" : "Recent Orders"}
      action={!full && <More onClick={() => go("Orders")} />}
    >
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td colSpan={5} className="empty">
                Order data is not connected yet.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ========================================
// Activity
// ========================================

export function Activity() {
  return (
    <div className="activity">
      <p className="empty">
        Activity data is not connected yet.
      </p>
    </div>
  );
}

// ========================================
// Product Ranking
// ========================================

function Ranking({ items, go, low = false }) {
  const rows = low
    ? items
        .filter((p) => p.stock <= 5)
        .sort((a, b) => a.stock - b.stock)
    : items
        .filter((p) => Number(p.sold) > 0)
        .sort((a, b) => Number(b.sold) - Number(a.sold));

  return (
    <Panel
      title={
        low ? "Low Stock Products" : "Top Selling Products"
      }
      action={
        <More
          onClick={() =>
            go(low ? "Inventory" : "All Products")
          }
        />
      }
    >
      {rows.slice(0, 5).map((p) => (
        <div className="rank" key={p.id}>
          <Thumb item={p} />

          <div>
            <b>{p.name}</b>
            <small>
              {low ? p.category : `${p.sold} sold`}
            </small>
          </div>

          {low ? (
            <span className="warning">{p.stock} left</span>
          ) : (
            <b>{money(p.sale || p.price)}</b>
          )}
        </div>
      ))}

      {!rows.length && (
        <p className="empty">No products to show.</p>
      )}
    </Panel>
  );
}

// ========================================
// Dashboard Overview
// ========================================

export function Overview({ items, go, report = false }) {
  const { user } = useAuth();
  const [period, setPeriod] = useState(30);

  return (
    <div className="stack">
      <Heading
        title={report ? "Sales Reports" : "Dashboard"}
        subtitle={
          report
            ? "Sales, revenue and order trends."
            : `Welcome back, ${user?.fullName || "Admin"}! Here’s what’s happening with your store today.`
        }
      >
        <label className="date-picker">
          <FiCalendar />

          Last {period} days

          <FiChevronDown />

          <select
            aria-label="Reporting period"
            value={period}
            onChange={(e) => setPeriod(+e.target.value)}
          >
            <option value="30">Last 30 days</option>
            <option value="7">Last 7 days</option>
          </select>
        </label>

        {!report && (
          <button
            className="primary"
            onClick={() => go("Add Product")}
          >
            <FiPlus /> Add Product
          </button>
        )}
      </Heading>

      <Metrics items={items} />

      <div className="split">
        <Sales period={period} />
        <OrderChart period={period} />
      </div>

      {!report && (
        <div className="split">
          <Orders go={go} />
          <Ranking items={items} go={go} />
        </div>
      )}

      <div className="split">
        <Revenue />

        {report ? (
          <Ranking items={items} go={go} />
        ) : (
          <Ranking items={items} go={go} low />
        )}
      </div>

      {!report && (
        <Panel
          title="Recent Activity"
          className="timeline"
        >
          <Activity />
        </Panel>
      )}
    </div>
  );
}

// ========================================
// Collection Management
// ========================================

export function Collection({ page, items, search }) {
  const [saved, setSaved] = useState(false);

  // Product State Update Functions

  const {
    updateProductCategory,
    updateProductBrand,
  } = useProductsUpdate();

  // ========================================
  // Category States
  // ========================================

  const [showCategoryForm, setShowCategoryForm] =
    useState(false);

  const [categoryName, setCategoryName] = useState("");

  const [categoryDescription, setCategoryDescription] =
    useState("");

  const [savingCategory, setSavingCategory] =
    useState(false);

  const [editingCategory, setEditingCategory] =
    useState(null);

  const [deletingCategory, setDeletingCategory] =
    useState(null);

  // ========================================
  // Brand States
  // ========================================

  const [showBrandForm, setShowBrandForm] =
    useState(false);

  const [brandName, setBrandName] = useState("");

  const [brandDescription, setBrandDescription] =
    useState("");

  const [brandLogo, setBrandLogo] = useState(null);

  const [uploadingBrandLogo, setUploadingBrandLogo] =
    useState(false);

  const [savingBrand, setSavingBrand] = useState(false);

  const [editingBrand, setEditingBrand] = useState(null);

  const [deletingBrand, setDeletingBrand] =
    useState(null);

  // ========================================
  // Category API Hook
  // ========================================

  const {
    categories,
    loading,
    error,
    fetchCategories,
  } = useCategories();

  // ========================================
  // Brand API Hook
  // ========================================

  const {
    brands,
    loading: brandsLoading,
    error: brandsError,
    fetchBrands,
  } = useBrands();

  // ========================================
  // Delete Category
  // ========================================

  async function deleteCategory(category) {
    if (deletingCategory !== null || savingCategory) {
      return;
    }

    if (Number(category.total_products) > 0) {
      alert("Cannot delete category containing products");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingCategory(category.id);

      const { csrfToken } = await request("/auth/csrf");

      const result = await request(
        `/admin/categories/${category.id}`,
        {
          method: "DELETE",

          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },

          body: JSON.stringify({}),
        }
      );

      alert(result.message);

      await fetchCategories();

    } catch (error) {
      alert(error.message);

    } finally {
      setDeletingCategory(null);
    }
  }

  // ========================================
  // Edit Category
  // ========================================

  function editCategory(category) {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || "");
    setShowCategoryForm(true);
  }

  // ========================================
  // Delete Brand
  // ========================================

  async function deleteBrand(brand) {
    if (
      deletingBrand !== null ||
      savingBrand ||
      uploadingBrandLogo
    ) {
      return;
    }

    if (Number(brand.total_products) > 0) {
      alert("Cannot delete brand containing products");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${brand.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingBrand(brand.id);

      const { csrfToken } = await request("/auth/csrf");

      const result = await request(
        `/admin/brands/${brand.id}`,
        {
          method: "DELETE",

          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },

          body: JSON.stringify({}),
        }
      );

      alert(result.message);

      await fetchBrands();

    } catch (error) {
      alert(error.message);

    } finally {
      setDeletingBrand(null);
    }
  }

  // ========================================
  // Upload Brand Logo
  // ========================================

  async function handleBrandLogoUpload(e) {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file || uploadingBrandLogo || savingBrand) {
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Only JPEG, PNG and WebP images are allowed");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Maximum logo size is 5 MB");
      return;
    }

    try {
      setUploadingBrandLogo(true);

      const result = await uploadBrandLogo(file);

      setBrandLogo(result.image);

    } catch (error) {
      alert(error.message);

    } finally {
      setUploadingBrandLogo(false);
    }
  }

  // ========================================
  // Edit Brand
  // ========================================

  function editBrand(brand) {
    setEditingBrand(brand);
    setBrandName(brand.name);
    setBrandDescription(brand.description || "");
    setBrandLogo(brand.logo || null);
    setShowBrandForm(true);

    setTimeout(() => {
      document
        .getElementById("brand-form")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);
  }

  // ========================================
  // Save Category
  // ========================================

  async function saveCategory(e) {
    e.preventDefault();

    if (savingCategory) return;

    if (!categoryName.trim()) {
      alert("Please enter category name");
      return;
    }

    try {
      setSavingCategory(true);

      const { csrfToken } = await request("/auth/csrf");

      const endpoint = editingCategory
        ? `/admin/categories/${editingCategory.id}`
        : "/admin/categories";

      const method = editingCategory ? "PUT" : "POST";

      const result = await request(endpoint, {
        method,

        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },

        body: JSON.stringify({
          name: categoryName.trim(),
          description: categoryDescription.trim(),
        }),
      });

      // Update Product Category Without Reload

      if (editingCategory) {
        updateProductCategory(
          editingCategory.name,
          categoryName.trim()
        );
      }

      alert(result.message);

      // Reset Category Form

      setCategoryName("");
      setCategoryDescription("");
      setShowCategoryForm(false);
      setEditingCategory(null);

      // Refresh Categories

      await fetchCategories();

    } catch (error) {
      alert(error.message);

    } finally {
      setSavingCategory(false);
    }
  }

  // ========================================
  // Save Brand
  // ========================================

  async function saveBrand(e) {
    e.preventDefault();

    if (savingBrand || uploadingBrandLogo) return;

    if (!brandName.trim()) {
      alert("Please enter brand name");
      return;
    }

    try {
      setSavingBrand(true);

      const { csrfToken } = await request("/auth/csrf");

      const endpoint = editingBrand
        ? `/admin/brands/${editingBrand.id}`
        : "/admin/brands";

      const method = editingBrand ? "PUT" : "POST";

      const result = await request(endpoint, {
        method,

        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },

        body: JSON.stringify({
          name: brandName.trim(),
          description: brandDescription.trim(),
          logo: brandLogo,
        }),
      });

      // ========================================
      // Update Product Brand Without Reload
      // ========================================

      if (editingBrand) {
        updateProductBrand(
          editingBrand.name,
          brandName.trim()
        );
      }

      alert(result.message);

      // Reset Brand Form

      setBrandName("");
      setBrandDescription("");
      setBrandLogo(null);
      setShowBrandForm(false);
      setEditingBrand(null);

      // Refresh Brands

      await fetchBrands();

    } catch (error) {
      alert(error.message);

    } finally {
      setSavingBrand(false);
    }
  }

  // ========================================
  // Collection Data
  // ========================================

  const type = page === "Brands" ? "brand" : "category";

  const rows = {
    Categories: categories,

    Brands: brands,

    Customers: orders,

    Coupons: [
      ["WINTER15", "15% off"],
      ["WELCOME10", "10% off"],
      ["FREESHIP", "Free shipping"],
    ],
  }[page];

  // ========================================
  // Loading and Error States
  // ========================================

  if (page === "Categories" && loading) {
    return <p className="empty">Loading categories...</p>;
  }

  if (page === "Categories" && error) {
    return <p className="empty">{error}</p>;
  }

  if (page === "Brands" && brandsLoading) {
    return <p className="empty">Loading brands...</p>;
  }

  if (page === "Brands" && brandsError) {
    return <p className="empty">{brandsError}</p>;
  }

  return (
    <>
      {/* ========================================
          Page Heading
      ======================================== */}

      <Heading title={page}>

        {/* Add Brand Button */}

        {page === "Brands" && (
          <button
            className="primary"
            disabled={
              savingBrand ||
              uploadingBrandLogo ||
              deletingBrand !== null
            }
            onClick={() => {
              setEditingBrand(null);
              setBrandName("");
              setBrandDescription("");
              setBrandLogo(null);
              setShowBrandForm(true);
            }}
          >
            <FiPlus /> Add Brand
          </button>
        )}

        {/* Add Category Button */}

        {page === "Categories" && (
          <button
            className="primary"
            onClick={() => {
              setEditingCategory(null);
              setCategoryName("");
              setCategoryDescription("");
              setShowCategoryForm(true);
            }}
            disabled={
              savingCategory || deletingCategory !== null
            }
          >
            <FiPlus /> Add Category
          </button>
        )}
      </Heading>

      {/* ========================================
          Add and Edit Brand Form
      ======================================== */}

      {page === "Brands" && showBrandForm && (
        <Panel
          title={
            editingBrand ? "Edit Brand" : "Add New Brand"
          }
        >
          <form id="brand-form" onSubmit={saveBrand}>

            {/* Brand Name */}

            <div className="mb-3">
              <label className="form-label">
                Brand Name
              </label>

              <input
                type="text"
                className="form-control"
                placeholder="Enter brand name"
                value={brandName}
                onChange={(e) =>
                  setBrandName(e.target.value)
                }
                maxLength={100}
                required
              />
            </div>

            {/* Brand Description */}

            <div className="mb-3">
              <label className="form-label">
                Description
              </label>

              <textarea
                className="form-control"
                placeholder="Enter brand description"
                rows={4}
                value={brandDescription}
                onChange={(e) =>
                  setBrandDescription(e.target.value)
                }
                maxLength={2000}
              />
            </div>

            {/* Brand Logo Upload */}

            <div className="mb-3">
              <label
                className="form-label"
                htmlFor="brand-logo"
              >
                Brand Logo
              </label>

              <input
                id="brand-logo"
                type="file"
                className="form-control"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleBrandLogoUpload}
                disabled={
                  savingBrand || uploadingBrandLogo
                }
              />

              <small>
                JPEG, PNG or WebP — maximum 5 MB
              </small>

              {/* Upload Loading */}

              {uploadingBrandLogo && (
                <p className="mt-2">
                  Uploading logo...
                </p>
              )}

              {/* Brand Logo Preview */}

              {brandLogo && (
                <div className="d-flex align-items-center gap-3 mt-3">
                  <img
                    src={brandLogoUrl(brandLogo)}
                    alt="Brand logo preview"
                    width={100}
                    height={100}
                    style={{
                      objectFit: "contain",
                    }}
                  />

                  {/* Remove Logo Button */}

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    disabled={
                      savingBrand || uploadingBrandLogo
                    }
                    onClick={() => setBrandLogo(null)}
                  >
                    Remove Logo
                  </button>
                </div>
              )}
            </div>

            {/* Brand Form Actions */}

            <div className="actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={
                  savingBrand || uploadingBrandLogo
                }
                onClick={() => {
                  setShowBrandForm(false);
                  setBrandName("");
                  setBrandDescription("");
                  setBrandLogo(null);
                  setEditingBrand(null);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary"
                disabled={
                  savingBrand || uploadingBrandLogo
                }
              >
                {uploadingBrandLogo
                  ? "Uploading Logo..."
                  : savingBrand
                    ? "Saving..."
                    : editingBrand
                      ? "Update Brand"
                      : "Save Brand"}
              </button>
            </div>
          </form>
        </Panel>
      )}

      {/* ========================================
          Add and Edit Category Form
      ======================================== */}

      {page === "Categories" && showCategoryForm && (
        <Panel
          title={
            editingCategory
              ? "Edit Category"
              : "Add New Category"
          }
        >
          <form onSubmit={saveCategory}>

            {/* Category Name */}

            <div className="mb-3">
              <label className="form-label">
                Category Name
              </label>

              <input
                type="text"
                className="form-control"
                placeholder="Enter category name"
                value={categoryName}
                onChange={(e) =>
                  setCategoryName(e.target.value)
                }
                maxLength={100}
                required
              />
            </div>

            {/* Category Description */}

            <div className="mb-3">
              <label className="form-label">
                Description
              </label>

              <textarea
                className="form-control"
                placeholder="Enter category description"
                rows={4}
                value={categoryDescription}
                onChange={(e) =>
                  setCategoryDescription(e.target.value)
                }
                maxLength={2000}
              />
            </div>

            {/* Category Form Actions */}

            <div className="actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setShowCategoryForm(false);
                  setCategoryName("");
                  setCategoryDescription("");
                  setEditingCategory(null);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary"
                disabled={savingCategory}
              >
                {savingCategory
                  ? "Saving..."
                  : editingCategory
                    ? "Update Category"
                    : "Save Category"}
              </button>
            </div>
          </form>
        </Panel>
      )}

      {/* ========================================
          Orders, Settings and Collection Listing
      ======================================== */}

      {page === "Orders" ? (
        <Orders full search={search} />

      ) : page === "Settings" ? (
        <Panel title="Profile">
          <div className="identity">
            <Avatar id={profile.avatar} />
            {profile.name} · Administrator
          </div>

          <label className="my-4">
            <input type="checkbox" defaultChecked />
            {" "}Show new order notifications
          </label>

          <div className="actions">
            <button
              className="primary"
              onClick={() => setSaved(true)}
            >
              Save preferences
            </button>

            {saved && <small>Preview only</small>}
          </div>
        </Panel>

      ) : (
        <Panel>
          {rows.map((row) => (
            <div
              className="collection"
              key={row.id || String(row)}
            >

              {/* ========================================
                  Customers Listing
              ======================================== */}

              {page === "Customers" ? (
                <>
                  <div className="identity">
                    <Avatar id={row.avatar} />
                    {row.name}
                  </div>

                  <small>Last order {row.id}</small>
                </>

              ) : page === "Categories" ? (

                /* Categories Listing */

                <>
                  <b>{row.name}</b>

                  <span>{row.total_products} products</span>

                  <div className="d-flex gap-2">

                    {/* Edit Category Button */}

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => editCategory(row)}
                      disabled={
                        savingCategory ||
                        deletingCategory !== null
                      }
                    >
                      Edit
                    </button>

                    {/* Delete Category Button */}

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => deleteCategory(row)}
                      disabled={
                        savingCategory ||
                        deletingCategory !== null ||
                        showCategoryForm ||
                        Number(row.total_products) > 0
                      }
                    >
                      {deletingCategory === row.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  </div>
                </>

              ) : page === "Brands" ? (

                /* Brands Listing */

                <>
                  <div className="d-flex align-items-center gap-2">

                    {/* Brand Logo */}

                    {row.logo && (
                      <img
                        src={brandLogoUrl(row.logo)}
                        alt={`${row.name} logo`}
                        width={48}
                        height={48}
                        style={{
                          objectFit: "contain",
                        }}
                      />
                    )}

                    {/* Brand Name */}

                    <b>{row.name}</b>
                  </div>

                  <span>{row.total_products} products</span>

                  {/* Brand Actions */}

                  <div className="d-flex gap-2">

                    {/* Edit Brand Button */}

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => editBrand(row)}
                      disabled={
                        savingBrand ||
                        uploadingBrandLogo ||
                        deletingBrand !== null
                      }
                    >
                      Edit
                    </button>

                    {/* Delete Brand Button */}

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => deleteBrand(row)}
                      disabled={
                        savingBrand ||
                        uploadingBrandLogo ||
                        deletingBrand !== null ||
                        showBrandForm ||
                        Number(row.total_products) > 0
                      }
                    >
                      {deletingBrand === row.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  </div>
                </>

              ) : page === "Coupons" ? (

                /* Coupons Listing */

                <>
                  <b>{row[0]}</b>
                  <span>{row[1]}</span>
                </>

              ) : (
                <>
                  <b>{row}</b>

                  <span>
                    {
                      items.filter(
                        (p) => p[type] === row
                      ).length
                    }{" "}
                    products
                  </span>
                </>
              )}
            </div>
          ))}
        </Panel>
      )}
    </>
  );
}
