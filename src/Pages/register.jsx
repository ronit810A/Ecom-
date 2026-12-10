import { useState } from "react";
import { FaAmazon, FaFacebook, FaGoogle } from "react-icons/fa";
import { Link } from "react-router-dom";
import PasswordInput from "../Component/password-input";
import "../Css/register.css";

const fields = [
  { name: "fullName", label: "Full name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "username", label: "Username", type: "text", autoComplete: "username" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" },
];

const providers = [
  { name: "Google", Icon: FaGoogle },
  { name: "Facebook", Icon: FaFacebook },
  { name: "Amazon", Icon: FaAmazon },
];

function Register() {
  const [message, setMessage] = useState("");

  function handleChange(event) {
    event.currentTarget.elements.confirmPassword.setCustomValidity("");
    setMessage("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { password, confirmPassword } = event.currentTarget.elements;

    if (password.value !== confirmPassword.value) {
      confirmPassword.setCustomValidity("Enter the same password in both fields.");
      confirmPassword.reportValidity();
      return;
    }

    setMessage("Account registration is currently unavailable.");
  }

  return (
    <main>
      <div className="container register-layout">
        <section aria-labelledby="register-title">
          <h1 id="register-title">Create an account</h1>
          <p className="register-intro">Sign up to get started with Ecom.</p>
          <form className="register-form" method="post" onChange={handleChange} onSubmit={handleSubmit}>
            {fields.map(({ name, label, type, autoComplete }) => (
              <div className="register-field" key={name}>
                <label htmlFor={`register-${name}`}>{label} <span aria-hidden="true">*</span></label>
                {type === "password" ? (
                  <PasswordInput
                    id={`register-${name}`}
                    name={name}
                    label={label}
                    autoComplete={autoComplete}
                    minLength={8}
                  />
                ) : (
                  <input
                    id={`register-${name}`}
                    name={name}
                    type={type}
                    autoComplete={autoComplete}
                    required
                  />
                )}
              </div>
            ))}
            <p className="register-hint">Use at least 8 characters for your password.</p>
            <div className="register-consent">
              <input id="register-consent" name="consent" type="checkbox" required />
              <div>
                <label htmlFor="register-consent">I agree to the</label>{" "}
                <Link to="/terms-and-conditions">Terms and Conditions</Link>.
              </div>
            </div>
            <button className="register-submit" type="submit">Sign up</button>
            <p className="register-message" role="status">{message}</p>
          </form>
          <p className="register-sign-in">Already have an account? <Link to="/login">Log in</Link></p>
        </section>

        <section className="register-social" aria-labelledby="register-social-title">
          <h2 id="register-social-title">Sign up with a social account</h2>
          <p>Social signup is currently unavailable.</p>
          {providers.map(({ name, Icon }) => (
            <button type="button" key={name} disabled>
              <Icon aria-hidden="true" /> Continue with {name}
            </button>
          ))}
          <p className="register-business">Buying for work? <Link to="/contact-us">Contact Ecom</Link></p>
        </section>
      </div>
    </main>
  );
}

export default Register;
