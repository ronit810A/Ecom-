import { useState, useEffect, useCallback } from "react";
import { request } from "./auth";

function validBrand(brand) {
  return (
    Number.isSafeInteger(brand?.id) &&
    brand.id > 0 &&
    typeof brand.name === "string" &&
    brand.name.trim() !== ""
  );
}

export default function useBrands() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBrands = useCallback((signal) => {
    return request("/brands")
      .then((data) => {
        if (!signal?.aborted) {
          setBrands(Array.isArray(data) ? data.filter(validBrand) : []);
        }
      })
      .catch((error) => {
        if (!signal?.aborted) setError(error.message);
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  const fetchBrands = useCallback(() => {
    setLoading(true);
    setError("");
    return loadBrands();
  }, [loadBrands]);

  useEffect(() => {
    const controller = new AbortController();
    loadBrands(controller.signal);
    return () => controller.abort();
  }, [loadBrands]);

  return { brands, loading, error, fetchBrands };
}
