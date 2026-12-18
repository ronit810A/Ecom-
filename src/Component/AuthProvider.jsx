import { useEffect, useRef, useState } from "react";
import { AuthContext, request, submit } from "../hooks/auth";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const version = useRef(0);

  useEffect(() => {
    let active = true;
    async function restore() {
      const id = ++version.current;
      try {
        const result = await request("/auth/me");
        if (active && id === version.current) {
          setUser(result.user);
          setError("");
        }
      } catch (err) {
        if (active && id === version.current) {
          setUser(null);
          setError(err.status === 401 ? "" : "Could not verify your session. Retry by refreshing.");
        }
      } finally {
        if (active && id === version.current) setLoading(false);
      }
    }
    restore();
    window.addEventListener("focus", restore);
    return () => {
      active = false;
      window.removeEventListener("focus", restore);
    };
  }, []);

  async function authenticate(path, body) {
    const result = await submit(path, body);
    version.current++;
    setUser(result?.user ?? null);
    setLoading(false);
    setError("");
  }

  return (
    <AuthContext.Provider value={{
      user, loading, error,
      login: (body, admin) => authenticate(admin ? "admin/login" : "login", body),
      register: body => submit("register", body),
      logout: () => authenticate("logout", {}),
    }}>
      {children}
    </AuthContext.Provider>
  );
}
