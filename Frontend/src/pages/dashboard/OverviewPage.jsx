import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { apiClient } from "../../api/apiClient";
import { ActivityChart } from "../../components/charts/ActivityChart";

const SERIES = {
  Weekly: [
    { label: "Mon", bills: 34, tailoring: 22, alterations: 11 },
    { label: "Tue", bills: 48, tailoring: 29, alterations: 14 },
    { label: "Wed", bills: 41, tailoring: 33, alterations: 16 },
    { label: "Thu", bills: 59, tailoring: 37, alterations: 19 },
    { label: "Fri", bills: 66, tailoring: 42, alterations: 21 },
  ],
  Monthly: [
    { label: "Jan", bills: 120, tailoring: 84, alterations: 42 },
    { label: "Feb", bills: 165, tailoring: 98, alterations: 51 },
    { label: "Mar", bills: 148, tailoring: 112, alterations: 47 },
    { label: "Apr", bills: 210, tailoring: 130, alterations: 63 },
  ],
  Yearly: [
    { label: "2023", bills: 1420, tailoring: 980, alterations: 510 },
    { label: "2024", bills: 1890, tailoring: 1240, alterations: 640 },
    { label: "2025", bills: 2340, tailoring: 1580, alterations: 790 },
    { label: "2026", bills: 2810, tailoring: 1920, alterations: 940 },
  ],
};

export function OverviewPage() {
  const [range, setRange] = useState("Monthly");
  const [kpis, setKpis] = useState({ bills: 0, tailoring: 0, alterations: 0, gatePasses: 0, returnsCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiClient
      .get("/dashboard/summary", { skipGlobalLoader: true })
      .then((r) => setKpis(r.data.kpis))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: "Manual Bills", value: kpis.bills, delta: "+14.2%", positive: true },
    { label: "Tailoring Orders", value: kpis.tailoring, delta: "+9.8%", positive: true },
    { label: "Alterations", value: kpis.alterations, delta: "+6.4%", positive: true },
    { label: "Gate Passes", value: kpis.gatePasses, delta: "-2.1%", positive: false },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Analytics Overview</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Multi-branch billing, tailoring, alteration, and gate pass telemetry.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c, idx) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="card-surface rounded-2xl p-4"
          >
            <div className="text-xs font-medium text-[var(--text-secondary)]">{c.label}</div>
            {loading ? (
              <div className="mt-3 h-8 w-24 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
            ) : (
              <div className="mt-2 flex items-baseline justify-between tabular-nums">
                <span className="text-2xl font-bold">{Number(c.value || 0).toLocaleString()}</span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    c.positive ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"
                  }`}
                >
                  {c.delta}
                </span>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <ActivityChart data={SERIES[range]} range={range} onRangeChange={setRange} />
    </div>
  );
}
