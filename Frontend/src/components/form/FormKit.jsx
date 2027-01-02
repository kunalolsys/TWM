import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
  Trash2,
  X,
} from "lucide-react";

export function FormField({
  label,
  hint,
  error,
  required,
  children,
  className = "",
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-[11.5px] font-semibold tracking-wide text-[var(--text-secondary)] flex items-center justify-between gap-2">
          <span>
            {label} {required && <span className="text-[#b45309]">*</span>}
          </span>
          {hint && (
            <span className="text-[10px] font-normal opacity-80">{hint}</span>
          )}
        </label>
      )}
      {children}
      {error && (
        <span className="text-[11px] font-medium text-rose-600">{error}</span>
      )}
    </div>
  );
}

const inputBaseCls =
  "w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/55 outline-none transition-all duration-150 focus:border-[#1b4332] dark:focus:border-[#52b788] focus:ring-4 focus:ring-[#1b4332]/10 dark:focus:ring-[#52b788]/15 hover:border-[#2d6a4f]/50";

/** Standard themed input with optional icon & password visibility toggle */
/** Standard themed input with optional icon, password toggle & strict positive-integer number guard */
export function FormInput({
  icon: Icon,
  type = "text",
  className = "",
  onKeyDown,
  onChange,
  onPaste,
  ...props
}) {
  const [showPwd, setShowPwd] = useState(false);
  const isPwd = type === "password";
  const isNum = type === "number";
  const resolvedType = isPwd ? (showPwd ? "text" : "password") : type;

  const handleKeyDown = (e) => {
    if (isNum && ["-", "+", "e", "E", "."].includes(e.key)) {
      e.preventDefault();
      return;
    }
    onKeyDown?.(e);
  };

  const handleChange = (e) => {
    if (isNum) {
      const cleaned = String(e.target.value || "").replace(/\D/g, "");
      onChange?.({
        ...e,
        target: {
          ...e.target,
          name: props.name,
          value: cleaned,
        },
      });
      return;
    }
    onChange?.(e);
  };

  const handlePaste = (e) => {
    if (isNum) {
      const text = e.clipboardData.getData("text");
      if (!/^\d+$/.test(text.trim())) {
        e.preventDefault();
        return;
      }
    }
    onPaste?.(e);
  };

  return (
    <div className="relative">
      {Icon && (
        <Icon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
      )}
      <input
        {...props}
        type={resolvedType}
        inputMode={isNum ? "numeric" : props.inputMode}
        min={isNum ? (props.min ?? 0) : props.min}
        step={isNum ? (props.step ?? 1) : props.step}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        onPaste={handlePaste}
        className={`${inputBaseCls} ${Icon ? "pl-10" : ""} ${isPwd ? "pr-10" : ""} ${className}`}
      />
      {isPwd && (
        <button
          type="button"
          onClick={() => setShowPwd((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          tabIndex={-1}
          aria-label="Toggle password visibility"
        >
          {showPwd ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  );
}

const COUNTRY_CODES = [
  { code: "+91", flag: "🇮🇳", label: "India" },
  { code: "+1", flag: "🇺🇸", label: "USA" },
  { code: "+44", flag: "🇬🇧", label: "UK" },
  { code: "+971", flag: "🇦🇪", label: "UAE" },
  { code: "+65", flag: "🇸🇬", label: "Singapore" },
];

/** Phone Number input with selectable Country Flag & Code */
export function FormPhoneInput({
  value = "",
  onChange,
  countryCode = "+91",
  onCountryCodeChange,
  placeholder = "98765 43210",
  className = "",
  ...props
}) {
  const [ccOpen, setCcOpen] = useState(false);
  const [localCode, setLocalCode] = useState(countryCode);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setCcOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const current =
    COUNTRY_CODES.find((c) => c.code === localCode) || COUNTRY_CODES[0];

  const handleChange = (e) => {
    const digits = String(e.target.value || "")
      .replace(/\D/g, "")
      .slice(0, 10);
    onChange?.({ target: { name: props.name, value: digits } });
  };

  return (
    <div
      ref={wrapRef}
      className={`relative flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-all focus-within:border-[#1b4332] dark:focus-within:border-[#52b788] focus-within:ring-4 focus-within:ring-[#1b4332]/10 ${className}`}
    >
      <button
        type="button"
        onClick={() => setCcOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--text-primary)] border-r border-[var(--border-hairline)] rounded-l-xl hover:bg-[var(--bg-subtle)]/80 shrink-0"
      >
        <span>{current.flag}</span>
        <span className="tabular-nums">{current.code}</span>
        <ChevronDown className="w-3 h-3 opacity-60" />
      </button>

      <AnimatePresence>
        {ccOpen && (
          <motion.ul
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute left-0 top-12 z-40 w-44 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-xl"
          >
            {COUNTRY_CODES.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => {
                    setLocalCode(c.code);
                    onCountryCodeChange?.(c.code);
                    setCcOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-[var(--bg-subtle)] transition"
                >
                  <span className="flex items-center gap-2">
                    <span>{c.flag}</span>
                    <span>{c.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {c.code}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <input
        {...props}
        type="tel"
        inputMode="numeric"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className="flex-1 bg-transparent px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)]/55 tabular-nums min-w-0"
      />
    </div>
  );
}

/** Grouped Form Section with subtle editorial header */
export function FormSection({ title, description, children }) {
  return (
    <div className="space-y-2.5">
      <div className="border-b border-[var(--border-hairline)] pb-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#1b4332] dark:text-[#52b788]">
          {title}
        </h3>
        {description && (
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

/** Dedicated Bottom Sticky/Footer Form Action Bar */
export function FormActionsBar({ children, left }) {
  return (
    <div className="pt-3.5 mt-1 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs text-[var(--text-secondary)]">{left}</div>
      <div className="flex items-center gap-2.5">{children}</div>
    </div>
  );
}

/** Styled Textarea */
export function FormTextarea({ className = "", ...props }) {
  return (
    <textarea {...props} className={`${inputBaseCls} resize-y ${className}`} />
  );
}

/** Custom Themed Date Picker (replaces native browser date input) */
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
export function FormDatePicker({
  value = "",
  onChange,
  name,
  placeholder = "Select date",
  className = "",
  min = "",
  max = "",
  disabled = false,
  align = "left", // "left" | "right"
}) {
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState("days"); // "days" | "months" | "years"
  const wrapRef = useRef(null);

  const parseDate = (str) => {
    if (!str) return null;
    const d = new Date(`${str}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const safeInit = parseDate(value) || today;
  const [viewYear, setViewYear] = useState(safeInit.getFullYear());
  const [viewMonth, setViewMonth] = useState(safeInit.getMonth());

  // Sync view when value changes or dropdown opens
  useEffect(() => {
    if (open) {
      const target = parseDate(value) || parseDate(min) || today;
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
      setViewMode("days");
    }
  }, [open, value, min]);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();

  // 12-year block for Year picker
  const yearStart = Math.floor(viewYear / 12) * 12;
  const years = Array.from({ length: 12 }, (_, i) => yearStart + i);

  const isDateDisabled = (iso) =>
    Boolean((min && iso < min) || (max && iso > max));

  const selectIso = (iso) => {
    if (isDateDisabled(iso)) return;
    onChange?.({ target: { name, value: iso } });
    setOpen(false);
  };

  const selectDay = (day) => {
    const mm = String(viewMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    selectIso(`${viewYear}-${mm}-${dd}`);
  };

  const handlePrev = () => {
    if (viewMode === "years") {
      setViewYear((y) => y - 12);
    } else if (viewMode === "months") {
      setViewYear((y) => y - 1);
    } else if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNext = () => {
    if (viewMode === "years") {
      setViewYear((y) => y + 12);
    } else if (viewMode === "months") {
      setViewYear((y) => y + 1);
    } else if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formattedLabel = useMemo(() => {
    const dt = parseDate(value);
    if (!dt) return value || "";
    return dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, [value]);

  const isTodayDisabled = isDateDisabled(todayIso);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((o) => !o);
        }}
        className={`${inputBaseCls} flex items-center justify-between gap-2 text-left ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        <span
          className={`flex items-center gap-2 truncate ${
            formattedLabel
              ? "text-[var(--text-primary)] font-medium"
              : "text-[var(--text-secondary)]/60"
          }`}
        >
          <Calendar className="w-4 h-4 text-[#1b4332] dark:text-[#52b788] shrink-0" />
          <span>{formattedLabel || placeholder}</span>
        </span>
        {value && !disabled && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange?.({ target: { name, value: "" } });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
                onChange?.({ target: { name, value: "" } });
              }
            }}
            className="p-0.5 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={`absolute z-40 mt-1.5 w-72 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-xl ${
              align === "right" ? "right-0" : "left-0"
            }`}
          >
            {/* Header with clickable Month & Year */}
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <button
                type="button"
                onClick={handlePrev}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                title="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1">
                {viewMode === "days" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setViewMode("months")}
                      className="px-2 py-1 rounded-lg text-xs font-bold hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                    >
                      {MONTHS[viewMonth]}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("years")}
                      className="px-2 py-1 rounded-lg text-xs font-bold hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
                    >
                      {viewYear}
                    </button>
                  </>
                )}
                {viewMode === "months" && (
                  <button
                    type="button"
                    onClick={() => setViewMode("years")}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
                  >
                    {viewYear}
                  </button>
                )}
                {viewMode === "years" && (
                  <span className="px-2 py-1 text-xs font-bold text-[var(--text-primary)]">
                    {years[0]} – {years[years.length - 1]}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                title="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* DAYS VIEW */}
            {viewMode === "days" && (
              <>
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[var(--text-secondary)] mb-1">
                  {WEEKDAYS.map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
                  {Array.from({ length: firstDay }).map((_, i) => (
                    <span key={`e-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const iso = `${viewYear}-${String(viewMonth + 1).padStart(
                      2,
                      "0",
                    )}-${String(day).padStart(2, "0")}`;
                    const active = value === iso;
                    const isToday = todayIso === iso;
                    const isDisabled = isDateDisabled(iso);

                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => selectDay(day)}
                        className={`h-8 w-8 mx-auto rounded-lg transition ${
                          active
                            ? "bg-[#1b4332] text-white font-bold shadow-sm"
                            : isDisabled
                              ? "opacity-30 cursor-not-allowed text-[var(--text-secondary)]"
                              : isToday
                                ? "border border-[#1b4332]/50 text-[#1b4332] dark:text-[#52b788] font-semibold hover:bg-[var(--bg-subtle)]"
                                : "hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* MONTHS VIEW */}
            {viewMode === "months" && (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {MONTHS.map((m, idx) => {
                  const active = idx === viewMonth;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setViewMonth(idx);
                        setViewMode("days");
                      }}
                      className={`py-2 rounded-xl text-xs font-semibold transition ${
                        active
                          ? "bg-[#1b4332] text-white"
                          : "hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                      }`}
                    >
                      {m.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* YEARS VIEW */}
            {viewMode === "years" && (
              <div className="grid grid-cols-3 gap-1.5 py-1 tabular-nums">
                {years.map((yr) => {
                  const active = yr === viewYear;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setViewYear(yr);
                        setViewMode("months");
                      }}
                      className={`py-2 rounded-xl text-xs font-semibold transition ${
                        active
                          ? "bg-[#1b4332] text-white"
                          : "hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Footer: Quick Today & Clear */}
            <div className="flex items-center justify-between mt-3 pt-2 border-t border-[var(--border-hairline)] text-xs">
              <button
                type="button"
                disabled={isTodayDisabled}
                onClick={() => selectIso(todayIso)}
                className={`font-semibold transition ${
                  isTodayDisabled
                    ? "opacity-40 cursor-not-allowed text-[var(--text-secondary)]"
                    : "text-[#1b4332] dark:text-[#52b788] hover:underline"
                }`}
              >
                Today
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.({ target: { name, value: "" } });
                    setOpen(false);
                  }}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Searchable Custom Single Select Dropdown */
export function FormSelect({
  options = [],
  value,
  onChange,
  name,
  placeholder = "Select option...",
  searchable = true,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const selected = options.find((o) => String(o.value) === String(value));
  const filtered = useMemo(
    () =>
      !query.trim()
        ? options
        : options.filter((o) =>
            String(o.label).toLowerCase().includes(query.trim().toLowerCase()),
          ),
    [options, query],
  );

  const pick = (val) => {
    onChange?.({ target: { name, value: val } });
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${inputBaseCls} flex items-center justify-between gap-2 text-left cursor-pointer`}
      >
        <span
          className={`truncate ${selected ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-secondary)]/60"}`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.16 }}
          className="shrink-0 text-[var(--text-secondary)]"
        >
          <ChevronDown className="w-4 h-4" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-40 mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
          >
            {searchable && (
              <div className="relative mb-1.5 px-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-xs outline-none"
                />
              </div>
            )}
            <ul className="max-h-56 overflow-y-auto space-y-0.5">
              {filtered.length === 0 ? (
                <li className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  No matches
                </li>
              ) : (
                filtered.map((o) => {
                  const active = String(o.value) === String(value);
                  return (
                    <li key={o.value}>
                      <button
                        type="button"
                        onClick={() => pick(o.value)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs text-left transition ${
                          active
                            ? "bg-[#1b4332]/10 text-[#1b4332] dark:bg-[#52b788]/15 dark:text-[#52b788] font-semibold"
                            : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <span className="truncate">{o.label}</span>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Searchable Multi-Select Dropdown with Chips */
export function FormMultiSelect({
  options = [],
  value = [],
  onChange,
  placeholder = "Select multiple...",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const selectedValues = Array.isArray(value) ? value : [];
  const filtered = useMemo(
    () =>
      !query.trim()
        ? options
        : options.filter((o) =>
            String(o.label).toLowerCase().includes(query.trim().toLowerCase()),
          ),
    [options, query],
  );

  const toggleVal = (val) => {
    const exists = selectedValues.includes(val);
    const next = exists
      ? selectedValues.filter((v) => v !== val)
      : [...selectedValues, val];
    onChange?.(next);
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        className={`${inputBaseCls} min-h-[42px] py-1.5 flex flex-wrap items-center gap-1.5 cursor-pointer`}
      >
        {selectedValues.length === 0 ? (
          <span className="text-[var(--text-secondary)]/60 text-sm">
            {placeholder}
          </span>
        ) : (
          selectedValues.map((val) => {
            const label = options.find((o) => o.value === val)?.label || val;
            return (
              <span
                key={val}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1b4332]/10 text-[#1b4332] dark:bg-[#52b788]/20 dark:text-[#52b788] text-[11px] font-semibold"
              >
                {label}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleVal(val);
                  }}
                />
              </span>
            );
          })
        )}
        <ChevronDown className="w-4 h-4 ml-auto text-[var(--text-secondary)] shrink-0" />
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute z-40 mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
          >
            <div className="relative mb-1.5 px-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter options..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-xs outline-none"
              />
            </div>
            <div className="flex items-center justify-between px-2 pb-1 text-[10px] font-semibold text-[var(--text-secondary)]">
              <button
                type="button"
                onClick={() => onChange?.(options.map((o) => o.value))}
                className="hover:text-[#1b4332]"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => onChange?.([])}
                className="hover:text-[#b45309]"
              >
                Clear
              </button>
            </div>
            <ul className="max-h-52 overflow-y-auto space-y-0.5">
              {filtered.map((o) => {
                const active = selectedValues.includes(o.value);
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      onClick={() => toggleVal(o.value)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition ${
                        active
                          ? "bg-[#1b4332]/10 text-[#1b4332] dark:text-[#52b788] font-semibold"
                          : "hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span>{o.label}</span>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Smooth spring Toggle Switch */
export function FormToggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange?.(!checked)}
      className="inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none"
    >
      <span
        className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${
          checked
            ? "bg-[#1b4332] dark:bg-[#52b788]"
            : "bg-[var(--border-hairline)]"
        }`}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm ${
            checked ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
      {label && <span>{label}</span>}
    </button>
  );
}

export function FormLineBuilder({
  title = "Staged Line Items",
  rows = [],
  columns = [],
  onRemove,
  children,
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65 p-3.5 md:p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
          {title} • {rows.length}
        </span>
      </div>
      {children}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-[var(--bg-subtle)]/80 text-[10.5px] uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-4 py-2.5 text-left font-semibold">
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-2.5 text-right font-semibold">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="py-5 px-4 text-center text-xs text-[var(--text-secondary)]"
                >
                  No line items staged yet. Add your first item above.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <motion.tr
                  key={i}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="hover:bg-[var(--bg-subtle)]/45 transition"
                >
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-2.5">
                      {c.render ? c.render(r?.[c.key], r) : (r?.[c.key] ?? "—")}
                    </td>
                  ))}
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onRemove?.(i)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#b45309] hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </td>
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
