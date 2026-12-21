import { createContext, useContext } from "react";

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const host =
  globalThis.location?.hostname === "127.0.0.1" ? "127.0.0.1" : "localhost";

export const base = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://" + host + ":5000/api" : "/api")
).replace(/\/$/, "");

// ========================================
// API Request
// ========================================

export async function request(path, options = {}) {
  const response = await fetch(base + path, {
    credentials: "include",
    signal: AbortSignal.timeout(15000),
    ...options,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    const error = new Error(
      data?.message || "Unable to connect. Please try again.",
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

// ========================================
// Authentication Submit
// ========================================

export async function submit(path, body) {
  const { csrfToken } = await request("/auth/csrf");

  return request("/auth/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(body),
  });
}

// ========================================
// Upload Product Image
// ========================================

export async function uploadProductImage(file) {
  const { csrfToken } = await request("/auth/csrf");

  const formData = new FormData();

  formData.append("image", file);

  return request("/admin/upload/product", {
    method: "POST",
    headers: {
      "X-CSRF-Token": csrfToken,
    },
    body: formData,
  });
}

// ========================================
// Upload Brand Logo
// ========================================

export async function uploadBrandLogo(file) {
  const { csrfToken } = await request("/auth/csrf");

  const formData = new FormData();

  formData.append("image", file);

  return request("/admin/upload/brand", {
    method: "POST",
    headers: {
      "X-CSRF-Token": csrfToken,
    },
    body: formData,
  });
}
