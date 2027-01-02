import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Layers } from "lucide-react";

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  icon: Icon = Layers,
  headerActions,
  footer,
  hideFooter = false,
  widthClass = "max-w-xl",
  closeOnOverlayClick = true,
  closeOnEsc = true,
  children,
}) {
  // Body scroll lock + Escape key to close
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (closeOnEsc && e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeOnEsc, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 !m-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px] print:hidden"
          onClick={() => {
            if (closeOnOverlayClick) onClose?.();
          }}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : "Drawer"}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            style={{ boxShadow: "var(--shadow-drawer)" }}
            className={`relative w-full ${widthClass} bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] h-full flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Subtle Brand Top Accent */}
            <div className="h-[2px] w-full bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#b45309] shrink-0" />

            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/95 backdrop-blur-sm flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#1b4332]/10 text-[#1b4332] dark:bg-[#52b788]/15 dark:text-[#52b788] border border-[#1b4332]/15 dark:border-[#52b788]/20 grid place-items-center shrink-0">
                  <Icon className="w-4.5 h-4.5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-base font-display font-semibold tracking-tight truncate">
                      {title}
                    </h2>
                    {badge && <div className="shrink-0">{badge}</div>}
                  </div>
                  {subtitle && (
                    <p className="text-[11.5px] text-[var(--text-secondary)] font-mono truncate mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {headerActions}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-xl border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
                  aria-label="Close drawer"
                  title="Close (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-6 scroll-smooth">
              {children}
            </div>

            {/* Footer */}
            {!hideFooter && (
              <div className="px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/95 backdrop-blur-sm flex items-center justify-between gap-3 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  Press
                  <kbd className="px-1.5 py-0.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px]">
                    ESC
                  </kbd>
                  to close
                </span>

                <div className="flex items-center gap-2 ml-auto">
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
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
