import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Sun, Moon, Search, Bell, Menu, LogOut, Sparkles, ChevronDown } from "lucide-react";
import { useAuth } from "../../auth/AuthContext";
import { NAV_GROUPS } from "../../config/routesConfig";

export function AppShell({ theme, onToggleTheme }) {
  const { user, can, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const SidebarBody = () => (
    <aside className="w-64 shrink-0 bg-[var(--bg-sidebar)] text-slate-200 flex flex-col min-h-screen border-r border-white/10">
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-teal-400 grid place-items-center text-white">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display font-bold tracking-tight text-sm text-white">HIMAIRA</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-widest">ERP Suite</div>
          </div>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-medium">
          {user?.role}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter(
            (it) => can(it.perm) && it.label.toLowerCase().includes(search.toLowerCase())
          );
          if (!items.length) return null;
          return (
            <div key={group.label}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-widest text-slate-400">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {items.map((it) => (
                  <NavLink
                    key={it.path}
                    to={it.path}
                    end={it.path === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block px-3 py-2 rounded-xl text-xs font-medium transition ${
                        isActive
                          ? "bg-[var(--bg-sidebar-active)] text-white shadow-xs"
                          : "text-slate-400 hover:bg-[var(--bg-sidebar-hover)] hover:text-slate-100"
                      }`
                    }
                  >
                    {it.label}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 relative">
        <button
          type="button"
          onClick={() => setProfileOpen((o) => !o)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition text-left"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user?.username}</div>
            <div className="text-[10px] text-slate-400 truncate">{user?.email || "ERP Account"}</div>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <AnimatePresence>
          {profileOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mt-2 rounded-xl bg-[#191e29] border border-white/10 p-1.5"
            >
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-300 hover:bg-rose-500/15 transition"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen">
      <div className="hidden lg:block">
        <SidebarBody />
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden flex bg-black/55"
          >
            <SidebarBody />
            <div className="flex-1" onClick={() => setMobileOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/88 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-lg">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search modules, queues, reports, masters..."
                className="w-full pl-10 pr-4 py-2 rounded-xl text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="relative p-2.5 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition"
              title="Alerts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-violet-500" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] text-xs font-medium transition"
              title="Toggle light / dark theme"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1480px] w-full mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
