import { useEffect, useState } from "react";

export function FlipDateTimeBadge() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const month = now.toLocaleString("en-IN", { month: "short" }).toUpperCase();
  const day = String(now.getDate()).padStart(2, "0");
  const weekday = now.toLocaleString("en-IN", { weekday: "short" });

  const time = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  return (
    <div
      className="hidden sm:inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl bg-[var(--bg-subtle)]/70 border border-[var(--border-hairline)] select-none shrink-0"
      title={now.toLocaleString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
    >
      {/* Minimal Tear-off Calendar Tile */}
      <div className="w-8 h-8 rounded-lg overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xs flex flex-col shrink-0">
        <span className="h-[11px] bg-[#1b4332] dark:bg-[#2d6a4f] text-white text-[7px] font-bold tracking-widest grid place-items-center leading-none">
          {month}
        </span>
        <span className="flex-1 text-[11px] font-bold text-[var(--text-primary)] grid place-items-center leading-none tabular-nums">
          {day}
        </span>
      </div>

      {/* Clean Weekday + Live Time */}
      <div className="flex flex-col leading-tight">
        <span className="text-[11.5px] font-semibold text-[var(--text-primary)] tabular-nums tracking-tight">
          {time.toUpperCase()}
        </span>
        <span className="text-[9.5px] font-medium text-[var(--text-secondary)]">
          {weekday}, {now.getFullYear()}
        </span>
      </div>
    </div>
  );
}
