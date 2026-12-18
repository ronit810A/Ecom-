import { useState } from "react";
import { useAuth } from "../hooks/auth";
import { Link, Navigate, useLocation } from "react-router-dom";
import PasswordInput from "../Component/password-input";
import "../Css/register.css";
import "../Css/login.css";

function Login({ admin = false }) {
  const { login, user, loading } = useAuth();
  const { state } = useLocation();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (user && (!admin || user.role === "admin")) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin/dashboard" : "/account"}
        replace
      />
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await login(
        {
          identifier: data.get("username"),
          password: data.get("password"),
          remember: data.has("remember"),
        },
        admin,
      );
    } catch (error) {
      setMessage(
        error.status ? error.message : "Sign in failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container login-layout">
      <section className="login-panel" aria-labelledby="login-title">
        <h1 id="login-title">{admin ? "Admin Login" : "Member Login"}</h1>
        <p className="register-intro">Welcome back!</p>

        <form
          className="register-form"
          method="post"
          onSubmit={handleSubmit}
          onChange={() => setMessage("")}
        >
          <div className="register-field">
            <label htmlFor="login-identifier">
              Email / Username <span aria-hidden="true">*</span>
            </label>
            <input
              id="login-identifier"
              name="username"
              type="text"
              autoComplete="username"
              required
            />
          </div>
          <div className="register-field">
            <label htmlFor="login-password">
              Password <span aria-hidden="true">*</span>
            </label>
            <PasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
            />
          </div>
          {!admin && (
            <div className="login-options">
              <label className="register-consent">
                <input name="remember" type="checkbox" />
                Remember me
              </label>
              <Link to="/contact-us">Forgot your password?</Link>
            </div>
          )}
          <button
            disabled={loading || busy}
            className="register-submit"
            type="submit"
          >
            Sign in
          </button>
          <p className="register-message" role="status">
            {message ||
              (!admin && state?.registered
                ? "Account created. Please sign in."
                : "")}
          </p>
        </form>

        {!admin && (
          <p className="register-sign-in">
            New to Ecom? <Link to="/register">Sign up</Link>
          </p>
        )}
      </section>
    </main>
  );
}

export default Login;
