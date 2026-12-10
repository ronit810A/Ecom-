import { useState } from "react";
import { Link } from "react-router-dom";
import PasswordInput from "../Component/password-input";
import "../Css/register.css";
import "../Css/login.css";

function Login() {
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setMessage("Sign-in is currently unavailable.");
  }

  return (
    <main className="container login-layout">
      <section className="login-panel" aria-labelledby="login-title">
        <h1 id="login-title">Member Login</h1>
        <p className="register-intro">Welcome back!</p>

        <form className="register-form" method="post" onSubmit={handleSubmit} onChange={() => setMessage("")}>
          <div className="register-field">
            <label htmlFor="login-identifier">Email / Phone / Username <span aria-hidden="true">*</span></label>
            <input id="login-identifier" name="username" type="text" autoComplete="username" required />
          </div>
          <div className="register-field">
            <label htmlFor="login-password">Password <span aria-hidden="true">*</span></label>
            <PasswordInput id="login-password" name="password" autoComplete="current-password" />
          </div>
          <div className="login-options">
            <label className="register-consent">
              <input name="remember" type="checkbox" />
              Remember me
            </label>
            <Link to="/contact-us">Forgot your password?</Link>
          </div>
          <button className="register-submit" type="submit">Sign in</button>
          <p className="register-message" role="status">{message}</p>
        </form>

        <p className="register-sign-in">
          New to Ecom? <Link to="/register">Sign up</Link>
        </p>
      </section>
    </main>
  );
}

export default Login;
