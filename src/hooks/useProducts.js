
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
    setProducts((previousProducts) =>
      previousProducts.map((product) =>
        product.id === Number(id)
          ? { ...product, stock: stock }
          : product,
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
        product.brand === oldName
          ? { ...product, brand: newName }
          : product,
      ),
    );
  }

  // ========================================
  // Fetch Products From Backend
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
      setStatus("error");
    }, 15000);

    fetch(
      import.meta.env.VITE_PRODUCTS_API_URL ||
        (import.meta.env.DEV
          ? "http://localhost:5000/api/products"
          : "/api/products"),
      {
        signal: controller.signal,
      },
    )
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed to fetch products");
        }

        return res.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setProducts(data.map(normalizeProduct));
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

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
