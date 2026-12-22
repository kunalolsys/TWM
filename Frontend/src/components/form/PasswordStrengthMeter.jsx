import { Check, X } from "lucide-react";

const RULES = [
  { id: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  {
    id: "upper",
    label: "One uppercase letter (A-Z)",
    test: (p) => /[A-Z]/.test(p),
  },
  {
    id: "lower",
    label: "One lowercase letter (a-z)",
    test: (p) => /[a-z]/.test(p),
  },
  { id: "num", label: "One number (0-9)", test: (p) => /\d/.test(p) },
  {
    id: "sym",
    label: "One special character (!@#$)",
    test: (p) => /[^A-Za-z0-9]/.test(p),
  },
];

export function getPasswordStrength(password = "") {
  const passed = RULES.filter((r) => r.test(password)).length;
  if (!password) return { score: 0, label: "", color: "bg-[var(--bg-subtle)]" };
  if (passed <= 2)
    return { score: passed, label: "Weak", color: "bg-rose-500" };
  if (passed === 3)
    return { score: passed, label: "Fair", color: "bg-amber-500" };
  if (passed === 4)
    return { score: passed, label: "Good", color: "bg-[#2d6a4f]" };
  return {
    score: passed,
    label: "Strong",
    color: "bg-[#1b4332] dark:bg-[#52b788]",
  };
}

export function PasswordStrengthMeter({ password = "" }) {
  if (!password) return null;
  const { score, label, color } = getPasswordStrength(password);
  const pct = (score / RULES.length) * 100;

  return (
    <div className="mt-2 p-3 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-hairline)] space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <span className="text-[var(--text-secondary)]">Password Strength</span>
        <span
          className={
            score >= 4
              ? "text-[#1b4332] dark:text-[#52b788]"
              : score === 3
                ? "text-[#b45309]"
                : "text-rose-500"
          }
        >
          {label}
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
        {RULES.map((rule) => {
          const ok = rule.test(password);
          return (
            <div
              key={rule.id}
              className={`flex items-center gap-1.5 ${
                ok
                  ? "text-[#1b4332] dark:text-[#52b788]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {ok ? (
                <Check className="w-3 h-3 shrink-0" />
              ) : (
                <X className="w-3 h-3 shrink-0 opacity-50" />
              )}
              <span>{rule.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
