import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "sonner";
import { subscribeLoading } from "../../api/apiClient";

export function PermissionGate({ perm, can, children, fallback = null }) {
  return can(perm) ? children : fallback;
}

export function AppWrapper({ children, theme = "light" }) {
  const [globalLoading, setGlobalLoading] = useState(false);

  useEffect(() => subscribeLoading(setGlobalLoading), []);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      <AnimatePresence>
        {globalLoading && (
          <motion.div
            initial={{ scaleX: 0, opacity: 0.9 }}
            animate={{ scaleX: 0.88, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="fixed top-0 left-0 right-0 h-[3px] origin-left z-50 bg-gradient-to-r from-[var(--accent-primary)] via-[var(--accent-teal)] to-[var(--accent-amber)]"
          />
        )}
      </AnimatePresence>
      {children}
      <Toaster richColors position="top-right" theme={theme} />
    </div>
  );
}
