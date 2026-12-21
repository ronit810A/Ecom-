import { useState, useEffect, useCallback, useRef } from "react";
import { request } from "./auth";

export default function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const revision = useRef(0);
  const load = useCallback(async (signal) => {
    const current = ++revision.current;
    try {
      const data = await request("/categories");
      if (!signal?.aborted && revision.current === current) setCategories(data);
    } catch (error) {
      if (!signal?.aborted && revision.current === current) setError(error.message);
    } finally {
      if (!signal?.aborted && revision.current === current) setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(() => {
    setLoading(true);
    setError("");
    return load();
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => load(controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  return {
    categories,
    loading,
    error,
    fetchCategories,
  };
}
