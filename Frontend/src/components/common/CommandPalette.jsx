import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { FLAT_COMMAND_ITEMS } from "../../config/routesConfig";
import { useAuth } from "../../auth/AuthContext";

export function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { can } = useAuth();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FLAT_COMMAND_ITEMS.filter((item) => {
      if (item.module && !can(item.module, item.action || "read")) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
      );
    });
  }, [query, can]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
    >
      <div
        className="apex-card w-full max-w-lg overflow-hidden shadow-2xl border border-[var(--border-hairline)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-hairline)]">
          <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module or page..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-secondary)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              No matching modules found
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-xs hover:bg-[var(--bg-subtle)] transition"
              >
                <span className="font-medium text-[var(--text-primary)] truncate">
                  {item.label}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] shrink-0">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
