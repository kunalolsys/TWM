import { Navigate, Outlet } from "react-router-dom";
import { Leaf } from "lucide-react";
import { useAuth } from "../../auth/AuthContext";
import { UnauthorizedPage } from "../../pages/system/UnauthorizedPage";

export function ProtectedRoute({ perm }) {
  const { user, booting, can } = useAuth();

  if (booting) {
    return (
      <div className="min-h-screen grid place-items-center bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1b4332] text-[#f8f7f3] grid place-items-center animate-pulse">
            <Leaf className="w-5 h-5" />
          </div>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Initializing HIMAIRA Atelier OS...
          </div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (perm && !can(perm)) return <UnauthorizedPage perm={perm} />;
  return <Outlet />;
}
