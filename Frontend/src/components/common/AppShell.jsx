import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FlipDateTimeBadge } from "./FlipDateTimeBadge";
import {
  ChevronDown,
  Search,
  Plus,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Leaf,
  PanelLeftClose,
  PanelLeftOpen,
  FilePlus2,
  Scissors,
  Wand2,
  Truck,
  QrCode,
} from "lucide-react";
import { SIDEBAR_GROUPS } from "../../config/routesConfig";
import { useAuth } from "../../auth/AuthContext";
import {
  apiClient,
  getActiveBranchId,
  setActiveBranchId,
} from "../../api/apiClient";
import { CommandPalette } from "./CommandPalette";
import { FormSelect } from "../form/FormKit";
import { Footer } from "./Footer";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function resolveAvatarUrl(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== "string") return "";
  if (/^https?:\/\//i.test(avatarUrl) || avatarUrl.startsWith("data:")) {
    return avatarUrl;
  }
  return `${API_BASE}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
}

const QUICK_CREATE = [
  {
    label: "New Manual Bill",
    path: "/billing/new",
    icon: FilePlus2,
    module: "billing",
    action: "create",
  },
  {
    label: "Tailoring Booking",
    path: "/tailoring/new",
    icon: Scissors,
    module: "tailoring",
    action: "create",
  },
  {
    label: "Alteration Booking",
    path: "/alteration/new",
    icon: Wand2,
    module: "alterations",
    action: "create",
  },
  {
    label: "Issue Gate Pass",
    path: "/gate-passes/new",
    icon: Truck,
    module: "gatepass",
    action: "create",
  },
  {
    label: "Scan Return",
    path: "/returns/scan",
    icon: QrCode,
    module: "returns",
    action: "create",
  },
];

export function AppShell({ theme, onToggleTheme }) {
  const { user, can, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const quickRef = useRef(null);

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("himaira_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [openKey, setOpenKey] = useState(null);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState(getActiveBranchId?.() || "all");
  const [branchTick, setBranchTick] = useState(0);
  const [avatarError, setAvatarError] = useState(false);

  const avatarSrc = resolveAvatarUrl(user?.avatarUrl);

  const hasAccess = (entry) => {
    if (!entry?.module) return true;
    return typeof can === "function"
      ? can(entry.module, entry.action || "read")
      : false;
  };

  const isChildActive = (c) => {
    if (!c) return false;
    if (location.pathname === c.path) return true;
    if (c.matchPrefix && location.pathname.startsWith(c.matchPrefix)) {
      return true;
    }
    return false;
  };

  // Persist sidebar collapsed state safely
  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("himaira_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  // Auto-open the accordion that owns the current route
  useEffect(() => {
    for (const group of SIDEBAR_GROUPS || []) {
      for (const item of group.items || []) {
        if (item.children?.some((c) => isChildActive(c))) {
          setOpenKey(item.key);
          return;
        }
      }
    }
  }, [location.pathname]);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatarUrl]);

  // Close Quick Create dropdown on outside click
  useEffect(() => {
    if (!quickOpen) return;
    const onClickOutside = (e) => {
      if (quickRef.current && !quickRef.current.contains(e.target)) {
        setQuickOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [quickOpen]);

  const roleLabel =
    typeof user?.role === "object"
      ? user?.role?.label || user?.role?.name || "User"
      : user?.role || "User";

  const allowedQuickCreate = QUICK_CREATE.filter((q) => hasAccess(q));

  useEffect(() => {
    let alive = true;
    apiClient
      .get("/locations", { skipGlobalLoader: true, silentError: true })
      .then((r) => {
        if (alive) setBranches(Array.isArray(r?.data) ? r.data : []);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleAccordion = (key) => {
    if (collapsed) {
      setCollapsed(false);
      try {
        localStorage.setItem("himaira_sidebar_collapsed", "false");
      } catch {}
      setOpenKey(key);
      return;
    }
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const branchOptions = [
    { value: "all", label: "All Branches (HQ)" },
    ...(Array.isArray(branches) ? branches : []).map((b) => ({
      value: b?._id,
      label: b?.name || "Branch",
    })),
  ];

  const userInitial = (
    String(user?.username || "U").trim()[0] || "U"
  ).toUpperCase();

  const renderSidebar = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)] select-none">
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-[var(--border-hairline)] shrink-0 ${
            isCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!isCollapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1b4332] to-[#2d6a4f] text-[#f8f7f3] grid place-items-center shrink-0 shadow-sm">
                <Leaf className="w-4 h-4" />
              </span>
              <div className="leading-none min-w-0">
                <div className="font-display font-bold text-[15px] tracking-tight truncate">
                  HIMAIRA
                </div>
                <div className="text-[10px] tracking-[0.18em] uppercase text-[var(--text-secondary)] mt-0.5 truncate">
                  Atelier ERP
                </div>
              </div>
            </div>
          )}

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="p-2 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav
          className={`flex-1 px-3 py-3 space-y-5 ${
            isCollapsed ? "overflow-visible" : "overflow-y-auto"
          }`}
        >
          {(SIDEBAR_GROUPS || []).map((group) => {
            const visibleItems = (group.items || []).filter((item) => {
              if (item.path) return hasAccess(item);
              return (item.children || []).some((c) => hasAccess(c));
            });

            if (!visibleItems.length) return null;

            return (
              <div key={group.header} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-2.5 pb-0.5 text-[10px] font-bold tracking-[0.14em] uppercase text-[var(--text-secondary)]/75">
                    {group.header}
                  </div>
                )}

                {visibleItems.map((item) => {
                  const Icon = item.icon;

                  if (item.path) {
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/"}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `relative group flex items-center ${
                            isCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
                          } py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                            isActive
                              ? "bg-[#1b4332] text-[#f8f7f3] shadow-sm"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                          }`
                        }
                      >
                        {Icon && <Icon className="w-4 h-4 shrink-0" />}
                        {!isCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                        {isCollapsed && (
                          <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#1b4332] text-[#f8f7f3] text-xs font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50 shadow-lg">
                            {item.label}
                          </span>
                        )}
                      </NavLink>
                    );
                  }

                  const children = (item.children || []).filter((c) =>
                    hasAccess(c),
                  );
                  if (!children.length) return null;
                  const isOpen = !isCollapsed && openKey === item.key;
                  const anyActive = children.some((c) => isChildActive(c));

                  return (
                    <div key={item.key} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleAccordion(item.key)}
                        className={`relative group w-full flex items-center ${
                          isCollapsed
                            ? "justify-center px-2"
                            : "justify-between px-3"
                        } py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                          anyActive
                            ? "bg-[#1b4332]/10 text-[#1b4332] dark:text-[#52b788] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {Icon && <Icon className="w-4 h-4 shrink-0" />}
                          {!isCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!isCollapsed && (
                          <motion.span
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            transition={{ duration: 0.18 }}
                            className="shrink-0 opacity-75"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </motion.span>
                        )}
                        {isCollapsed && (
                          <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#1b4332] text-[#f8f7f3] text-xs font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50 shadow-lg">
                            {item.label}
                          </span>
                        )}
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{
                              duration: 0.2,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <div className="ml-5 pl-3 border-l border-[var(--border-hairline)] space-y-0.5 py-1">
                              {children.map((c) => {
                                const active = isChildActive(c);
                                return (
                                  <NavLink
                                    key={c.key || c.path}
                                    to={c.path}
                                    onClick={() => setMobileOpen(false)}
                                    className={() =>
                                      `relative flex items-center px-2.5 py-1.5 rounded-lg text-[12px] transition-all ${
                                        active
                                          ? "bg-[#1b4332]/10 text-[#1b4332] dark:text-[#52b788] font-semibold"
                                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                                      }`
                                    }
                                  >
                                    {active && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#1b4332] dark:bg-[#52b788] mr-2 shrink-0" />
                                    )}
                                    <span className="truncate">{c.label}</span>
                                  </NavLink>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile Card */}
        <div className="p-3 border-t border-[var(--border-hairline)] shrink-0">
          <div
            className={`flex items-center rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-hairline)]/70 ${
              isCollapsed
                ? "flex-col gap-2 p-2"
                : "justify-between gap-2 px-2.5 py-2"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                {avatarSrc && !avatarError ? (
                  <img
                    src={avatarSrc}
                    alt={user?.username || "User avatar"}
                    onError={() => setAvatarError(true)}
                    className="w-8 h-8 rounded-full object-cover border border-[#1b4332]/25"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1b4332] to-[#2d6a4f] text-white text-xs font-bold grid place-items-center">
                    {userInitial}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-subtle)]" />
              </div>

              {!isCollapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">
                    {user?.username || "User"}
                  </div>
                  <div className="text-[10px] text-[#2d6a4f] dark:text-[#52b788] capitalize truncate">
                    {roleLabel} • Online
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                try {
                  await logout?.();
                } finally {
                  navigate("/login", { replace: true });
                }
              }}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition shrink-0"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="hidden md:block shrink-0 sticky top-0 h-screen z-30"
      >
        {renderSidebar(false)}
      </motion.aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 md:hidden flex bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-[264px] h-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebar(true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        <header className="sticky top-0 z-40 h-16 bg-[var(--bg-surface)]/90 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            {/* <FlipDateTimeBadge /> */}

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center justify-between gap-4 w-44 sm:w-72 px-3.5 py-2 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] hover:border-[#2d6a4f] transition"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Search modules...</span>
              </span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[10px] font-semibold">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <FlipDateTimeBadge />
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {allowedQuickCreate.length > 0 && (
              <div className="relative" ref={quickRef}>
                <button
                  type="button"
                  onClick={() => setQuickOpen((o) => !o)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                    quickOpen
                      ? "bg-[#1b4332] text-white border-[#1b4332] shadow-md"
                      : "bg-[#1b4332] text-white border-[#1b4332] hover:bg-[#163829] shadow-sm"
                  }`}
                >
                  <span className="w-4 h-4 rounded-md bg-white/15 grid place-items-center">
                    <Plus
                      className={`w-3 h-3 transition-transform duration-200 ${
                        quickOpen ? "rotate-45" : ""
                      }`}
                    />
                  </span>
                  <span>Quick Action</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-80 transition-transform duration-200 ${
                      quickOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {quickOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 mt-2 w-64 apex-card p-2 z-50 shadow-2xl border border-[var(--border-hairline)]"
                    >
                      <div className="px-2.5 pt-1 pb-2 mb-1 border-b border-[var(--border-hairline)] flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                          New Entry
                        </span>
                        <span className="text-[10px] text-[var(--text-secondary)]/70">
                          {allowedQuickCreate.length} shortcuts
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        {allowedQuickCreate.map((q) => {
                          const QIcon = q.icon;
                          return (
                            <button
                              key={q.path}
                              type="button"
                              onClick={() => {
                                setQuickOpen(false);
                                navigate(q.path);
                              }}
                              className="group w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-[#1b4332]/8 dark:hover:bg-[#52b788]/12 transition text-left"
                            >
                              <span className="w-8 h-8 rounded-lg bg-[#1b4332]/10 dark:bg-[#52b788]/15 text-[#1b4332] dark:text-[#52b788] grid place-items-center shrink-0 group-hover:scale-105 transition-transform">
                                <QIcon className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-semibold text-[var(--text-primary)]">
                                  {q.label}
                                </div>
                                <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                  Open {q.module} form
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            <div className="hidden lg:block w-48 relative z-50">
              <FormSelect
                value={branchId}
                options={branchOptions}
                searchable={true}
                onChange={(e) => {
                  const nextId = e?.target?.value || "all";
                  setBranchId(nextId);
                  setActiveBranchId?.(nextId);
                  setBranchTick((t) => t + 1);
                }}
              />
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-5 w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet context={{ branchTick, branchId }} />
          </motion.div>
        </main>
        <Footer />
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
