import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldAlert, Home, LogOut } from "lucide-react";
import { useAuth } from "../../auth/AuthContext";

export function UnauthorizedPage({ perm }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const roleLabel =
    typeof user?.role === "object" && user?.role !== null
      ? user.role.label || user.role.name || "staff"
      : user?.role || "staff";

  return (
    <div className="min-h-[70vh] grid place-items-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="apex-card max-w-md w-full p-8 text-center space-y-5 border-rose-200/70 dark:border-rose-500/30"
      >
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 grid place-items-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-600">
            403 • Access Restricted
          </p>
          <h1 className="text-2xl font-display font-semibold">
            Permission Denied
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Aapke current role (
            <strong className="text-[var(--text-primary)] capitalize">
              {roleLabel}
            </strong>
            ) ko is page ko access karne ki permission nahi hai.
            {perm && (
              <span className="block mt-1 font-mono text-[11px] text-rose-600 bg-rose-50 dark:bg-rose-500/10 py-1 px-2 rounded-lg">
                Required: {perm}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="btn-pine px-4 py-2 text-xs"
          >
            <Home className="w-3.5 h-3.5" /> Back to Safety
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate("/login", { replace: true });
            }}
            className="btn-ghost px-4 py-2 text-xs text-rose-600"
          >
            <LogOut className="w-3.5 h-3.5" /> Switch Account
          </button>
        </div>
      </motion.div>
    </div>
  );
}