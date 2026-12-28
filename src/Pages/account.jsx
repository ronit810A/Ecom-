import { demoMode } from "../data/demoCheckout";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/auth";
import "../Css/login.css";
import AddressBook from "../Component/AddressBook";
import { DemoHistory, OrderList } from "../Component/Orders";

export default function Account({ admin = false }) {
  const { user, loading, error, logout } = useAuth();
  const [message, setMessage] = useState("");
  if (loading || error) return <p className="container" role="status">{error || "Checking session..."}</p>;
  if (!user || (admin && user.role !== "admin")) {
    return <Navigate to={admin ? "/admin/login" : "/login"} replace />;
  }

  return (
    <main className="container login-layout">
      <section className="login-panel">
        <h1>{admin ? "Admin account" : "My account"}</h1>
        <p className="register-intro">{user.fullName}</p>
        <p>{user.email}</p>
        <button type="button" className="register-submit" onClick={async () => {
          try {
            await logout();
          } catch {
            setMessage("Sign out failed. Please try again.");
          }
        }}>Sign out</button>
        <p className="register-message" role="status">{message}</p>
      </section>
      {!admin && user.role === "customer" && <div key={user.id} className="mt-4">
        <section className="navigation-panel mb-4">
          <h2>Order history</h2>
          {demoMode ? <DemoHistory customer={user.id} /> : <OrderList />}
        </section>
        {!demoMode && <div className="navigation-panel"><AddressBook /></div>}
      </div>}
    </main>
  );
}
