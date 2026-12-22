import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Layers } from "lucide-react";

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon = Layers,
  footer,
  widthClass = "max-w-xl",
  closeOnOverlayClick = true,
  children,
}) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 !m-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
          onClick={() => {
            if (closeOnOverlayClick) onClose?.();
          }}
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            style={{ boxShadow: "var(--shadow-drawer)" }}
            className={`w-full ${widthClass} bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] h-full flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#1b4332]/10 text-[#1b4332] dark:bg-[#52b788]/15 dark:text-[#52b788] grid place-items-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-display font-semibold truncate">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-[11px] text-[var(--text-secondary)] font-mono truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl border border-transparent hover:border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">{children}</div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)] flex items-center justify-end gap-2 shrink-0">
              {footer || (
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost px-4 py-2 text-xs"
                >
                  Close Inspector
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
