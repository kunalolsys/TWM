import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

export function ProtectedRoute({ perm }) {
  const { user, booting, can } = useAuth();
  if (booting) {
    return (
      <div className="min-h-screen grid place-items-center bg-[var(--bg-canvas)]">
        <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
          <span className="w-4 h-4 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
          Verifying session...
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (perm && !can(perm)) {
    return (
      <div className="card-surface rounded-2xl p-8 text-center space-y-2">
        <h2 className="text-lg font-semibold">Access Restricted</h2>
        <p className="text-sm text-[var(--text-secondary)]">You do not have permission ({perm}) to view this module.</p>
      </div>
    );
  }
  return <Outlet />;
}
