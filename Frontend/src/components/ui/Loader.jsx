import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

export function Spinner({ size = "w-4 h-4", className = "" }) {
  return <Loader2 className={`animate-spin ${size} ${className}`} />;
}

export function PageLoader({ label = "Loading workspace..." }) {
  return (
    <div className="min-h-[260px] flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className="w-8 h-8 rounded-full border-2 border-[var(--border-hairline)] border-t-[#1b4332] dark:border-t-[#52b788]"
      />
      <span className="text-xs font-medium tracking-wide">{label}</span>
    </div>
  );
}

export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="apex-card p-5 space-y-3 animate-pulse">
          <div className="h-3 w-24 rounded bg-[var(--bg-subtle)]" />
          <div className="h-8 w-32 rounded bg-[var(--bg-subtle)]" />
          <div className="h-1.5 w-full rounded bg-[var(--bg-subtle)]" />
        </div>
      ))}
    </div>
  );
}
