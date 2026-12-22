import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "sonner";
import { subscribeLoading } from "../../api/apiClient";

export function AppWrapper({ children, theme = "light" }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => subscribeLoading(setBusy), []);

  const isDark = theme === "dark";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      <AnimatePresence>
        {busy && (
          <motion.div
            initial={{ scaleX: 0, opacity: 0.9 }}
            animate={{ scaleX: 0.88, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed top-0 left-0 right-0 h-[3px] origin-left z-50 bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#b45309]"
          />
        )}
      </AnimatePresence>
      {children}
      <Toaster
        position="top-right"
        theme={theme}
        toastOptions={{
          style: {
            background: isDark ? "#161d19" : "#ffffff",
            color: isDark ? "#f2f0ea" : "#1a1f1c",
            border: isDark ? "1px solid #28342d" : "1px solid #e4e1d8",
            borderRadius: "14px",
            boxShadow: "0 12px 30px -12px rgba(27, 67, 50, 0.22)",
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "13px",
          },
          classNames: {
            success: "!border-l-4 !border-l-[#1b4332]",
            error: "!border-l-4 !border-l-[#b45309]",
            info: "!border-l-4 !border-l-[#2d6a4f]",
            warning: "!border-l-4 !border-l-[#b45309]",
          },
        }}
      />
    </div>
  );
}
