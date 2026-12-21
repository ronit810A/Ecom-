import { useCallback, useEffect, useState } from "react";
import { request } from "./auth";

export async function mutate(path, method, body = {}) {
  const { csrfToken } = await request("/auth/csrf");
  return request(path, {
    method,
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
    body: JSON.stringify(body),
  });
}

// Key the response by URL and request body so an old quote cannot be submitted.
export function useRemote(
  path,
  body = null,
  delay = 0,
  dependency = null,
  retainOnRefresh = false,
) {
  const [result, setResult] = useState({});
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (!path || body !== null || !path.includes("/orders")) return;
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [path, body, reload]);
  const payload = JSON.stringify(body);
  const key = JSON.stringify([
    path,
    payload,
    retainOnRefresh ? null : revision,
    dependency,
  ]);
  useEffect(() => {
    if (!path) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const data =
          payload === "null"
            ? await request(path)
            : await mutate(path, "POST", JSON.parse(payload));
        if (current) setResult({ key, data });
      } catch (err) {
        if (current) setResult({ key, error: err.message });
      }
    }, delay);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, path, payload, delay, revision]);
  return { ...(key === result.key ? result : {}), reload };
}
