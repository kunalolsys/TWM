import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export function ActivityChart({ data, range, onRangeChange }) {
  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold">Operations Activity Overview</h2>
          <p className="text-xs text-[var(--text-secondary)]">Manual bills, tailoring orders, and alterations trend</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
          {["Weekly", "Monthly", "Yearly"].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onRangeChange(opt)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                range === opt
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
            <XAxis dataKey="label" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border-hairline)",
                borderRadius: "12px",
                fontSize: "12px",
              }}
            />
            <Line type="monotone" dataKey="bills" name="Manual Bills" stroke="#7c3aed" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="tailoring" name="Tailoring" stroke="#14b8a6" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="alterations" name="Alterations" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
