import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

export function PermissionRoute({ module, action = "read" }) {
  const { user, loading, can } = useAuth();

  if (loading) return null; // or your existing global loader/spinner
  if (!user) return <Navigate to="/login" replace />;

  if (!can(module, action)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
