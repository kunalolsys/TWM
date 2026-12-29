import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Trash2, X } from "lucide-react";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm Delete",
  description = "This action cannot be undone. Are you sure you want to continue?",
  confirmText = "Yes, Delete",
  cancelText = "Cancel",
  loading = false,
  variant = "danger", // "danger" | "warning"
}) {
  const isDanger = variant === "danger";
  const Icon = isDanger ? Trash2 : AlertTriangle;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[100] grid place-items-center bg-black/50 backdrop-blur-[2px] p-4"
          onClick={() => !loading && onClose?.()}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="apex-card w-full max-w-md p-5 sm:p-6 shadow-2xl border border-[var(--border-hairline)] space-y-5"
          >
            {/* Header */}
            <div className="flex items-start gap-3.5">
              <div
                className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                  isDanger
                    ? "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
                    : "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="text-base font-display font-semibold text-[var(--text-primary)]">
                  {title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {description}
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition disabled:opacity-40"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="btn-ghost px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-40"
              >
                {cancelText}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition disabled:opacity-60 inline-flex items-center gap-1.5 shadow-sm ${
                  isDanger
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {loading ? "Deleting..." : confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
