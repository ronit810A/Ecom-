import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/auth";

export default function AdminProtectedRoute({ children }) {
  const { user, loading, error } = useAuth();

  if (loading) {
    return <p>Checking session...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}