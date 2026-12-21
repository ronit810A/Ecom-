import { normalizeProduct } from "../data/product";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  createElement,
} from "react";

export const ProductsContext = createContext([]);

const ProductsStatusContext = createContext("loading");

const ProductsUpdateContext = createContext(null);

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading");

  // ========================================
  // Update Product Stock Without Reload
  // ========================================

  function updateProductStock(id, stock) {
    notifyInventoryChange();
    setProducts((previousProducts) =>
      previousProducts.map((product) =>
        product.id === Number(id) ? { ...product, stock: stock } : product,
      ),
    );
  }

  // ========================================
  // Update Product Category Without Reload
  // ========================================

  function updateProductCategory(oldName, newName) {
    setProducts((previousProducts) =>
      previousProducts.map((product) =>
        product.category === oldName
          ? { ...product, category: newName }
          : product,
      ),
    );
  }

  // ========================================
  // Update Product Brand Without Reload
  // ========================================

  function updateProductBrand(oldName, newName) {
    setProducts((previousProducts) =>
      previousProducts.map((product) =>
        product.brand === oldName ? { ...product, brand: newName } : product,
      ),
    );
  }

  // ========================================
  // Fetch Products From Backend
  // ========================================

  function refreshProducts() {
    window.dispatchEvent(new Event("refresh-products"));
  }

  useEffect(() => {
    let pending;
    async function loadProducts() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      try {
        const res = await fetch(
          import.meta.env.VITE_PRODUCTS_API_URL ||
            (import.meta.env.DEV
              ? "https://ecom-psi-lovat.vercel.app/api/products"
              : "/api/products"),
          {
            cache: "no-store",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(15000),
            ]),
          },
        );
        if (!res.ok) throw new Error("Products unavailable");
        const rows = await res.json();
        if (!controller.signal.aborted) {
          setProducts(rows.map(normalizeProduct));
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted)
          setStatus((old) => (old === "ready" ? old : "error"));
      }
    }
    window.addEventListener("refresh-products", loadProducts);
    function storage(event) {
      if (event.key === "ecom-inventory-change") loadProducts();
    }
    function visible() {
      if (!document.hidden) loadProducts();
    }
    loadProducts();
    const timer = setInterval(visible, 30000);
    window.addEventListener("focus", loadProducts);
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("refresh-products", loadProducts);
      pending?.abort();
      window.removeEventListener("focus", loadProducts);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  function notifyInventoryChange() {
    refreshProducts();
    try {
      localStorage.setItem("ecom-inventory-change", crypto.randomUUID());
    } catch {
      // Focus and periodic refresh still work without browser storage.
    }
  }

  // ========================================
  // Products Context Provider
  // ========================================

  return createElement(
    ProductsContext.Provider,
    { value: products },
    createElement(
      ProductsStatusContext.Provider,
      { value: status },
      createElement(
        ProductsUpdateContext.Provider,
        {
          value: {
            notifyInventoryChange,
            refreshProducts,
            updateProductStock,
            updateProductCategory,
            updateProductBrand,
          },
        },
        children,
      ),
    ),
  );
}

// ========================================
// Products Hooks
// ========================================

export default function useProducts() {
  return useContext(ProductsContext);
}

export function useProductsStatus() {
  return useContext(ProductsStatusContext);
}

export function useProductsUpdate() {
  return useContext(ProductsUpdateContext);
}
