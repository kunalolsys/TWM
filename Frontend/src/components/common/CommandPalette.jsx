import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ArrowRight, CornerDownLeft } from "lucide-react";
import { FLAT_COMMAND_ITEMS } from "../../config/routesConfig";
import { useAuth } from "../../auth/AuthContext";

export function CommandPalette({ open, onClose }) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const results = FLAT_COMMAND_ITEMS.filter(
    (it) =>
      can(it.perm) &&
      `${it.group} ${it.label} ${it.path}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/45 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            className="apex-card w-full max-w-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-hairline)]">
              <Search className="w-4 h-4 text-[#1b4332] dark:text-[#52b788] shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results[0]) {
                    navigate(results[0].path);
                    onClose();
                  }
                }}
                placeholder="Jump to invoices, tailoring queues, reports, or mediator..."
                className="flex-1 bg-transparent text-sm outline-none text-[var(--text-primary)] placeholder:text-slate-400"
              />
              <kbd className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
                  No matching workspace modules found.
                </div>
              ) : (
                results.map((it, idx) => (
                  <button
                    key={it.path}
                    type="button"
                    onClick={() => {
                      navigate(it.path);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition ${
                      idx === 0
                        ? "bg-[#1b4332]/10 dark:bg-indigo-500/15 text-[#1b4332] dark:text-indigo-300"
                        : "hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{it.label}</div>
                      <div className="text-[10px] text-[var(--text-secondary)]">
                        {it.group} • {it.path}
                      </div>
                    </div>
                    {idx === 0 ? (
                      <CornerDownLeft className="w-3.5 h-3.5 opacity-70" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 opacity-50" />
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
