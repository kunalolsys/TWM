import { useCallback, useEffect, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  ArrowUpRight,
  Plus,
  Scissors,
  Wand2,
  Truck,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { currency, shortDate, statusMeta } from "../../utils/formatters";
import { CardSkeleton } from "../../components/ui/Loader";

const VOLUME_SERIES = {
  "7D": [
    { label: "Mon", bills: 18, studio: 11 },
    { label: "Tue", bills: 24, studio: 14 },
    { label: "Wed", bills: 21, studio: 16 },
    { label: "Thu", bills: 29, studio: 19 },
    { label: "Fri", bills: 34, studio: 22 },
    { label: "Sat", bills: 41, studio: 26 },
    { label: "Sun", bills: 28, studio: 15 },
  ],
  "30D": [
    { label: "Week 1", bills: 120, studio: 64 },
    { label: "Week 2", bills: 148, studio: 79 },
    { label: "Week 3", bills: 136, studio: 88 },
    { label: "Week 4", bills: 174, studio: 95 },
  ],
};

const PAYMENT_MIX = [
  { name: "UPI", value: 58, color: "#1b4332" },
  { name: "Card", value: 26, color: "#2d6a4f" },
  { name: "Cash", value: 16, color: "#b45309" },
];

export function OverviewPage() {
  const ctx = useOutletContext() || {};
  const navigate = useNavigate();
  const [range, setRange] = useState("7D");
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({
    bills: 0,
    tailoring: 0,
    alterations: 0,
    gatePasses: 0,
    returnsCount: 0,
  });
  const [recentBills, setRecentBills] = useState([]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      apiClient
        .get("/dashboard/summary", {
          skipGlobalLoader: true,
          silentError: true,
        })
        .then((r) => {
          if (r?.data?.kpis) setKpis(r.data.kpis);
        })
        .catch(() => {}),
      apiClient
        .get("/reports/manual-bills", {
          params: { page: 1, limit: 6 },
          skipGlobalLoader: true,
          silentError: true,
        })
        .then((r) => setRecentBills(Array.isArray(r?.data) ? r.data : []))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, ctx.branchTick]);

  const recentTotal = recentBills.reduce(
    (s, b) => s + Number(b?.netAmount || 0),
    0,
  );

  const cards = [
    {
      label: "Manual Billing",
      value: recentTotal > 0 ? currency(recentTotal) : `${kpis.bills} Bills`,
      sub: `${kpis.bills} synced records`,
      to: "/reports/manual-bills",
      accent: "text-[#1b4332] dark:text-[#52b788]",
      bar: "bg-[#1b4332] dark:bg-[#52b788]",
      pct: "w-[82%]",
    },
    {
      label: "Tailoring Studio",
      value: `${kpis.tailoring} Orders`,
      sub: "6-stage active queue",
      to: "/reports/tailoring",
      accent: "text-[#b45309]",
      bar: "bg-[#b45309]",
      pct: "w-[68%]",
    },
    {
      label: "Alteration Hub",
      value: `${kpis.alterations} Jobs`,
      sub: "Ready & in-progress",
      to: "/reports/alterations",
      accent: "text-[#2d6a4f] dark:text-[#52b788]",
      bar: "bg-[#2d6a4f] dark:bg-[#52b788]",
      pct: "w-[56%]",
    },
    {
      label: "Dispatch & Returns",
      value: `${kpis.gatePasses} Passes`,
      sub: `${kpis.returnsCount} returns scanned`,
      to: "/reports/gate-passes",
      accent: "text-[#b45309]",
      bar: "bg-[#b45309]",
      pct: "w-[48%]",
    },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b45309] mb-1">
            Daily Ledger
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-semibold tracking-tight">
            Atelier Operations
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/billing/new")}
            className="btn-pine px-4 py-2 rounded-full text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> New Bill
          </button>
          <button
            type="button"
            onClick={() => navigate("/tailoring/new")}
            className="btn-ghost px-3.5 py-2 rounded-full text-xs"
          >
            <Scissors className="w-3.5 h-3.5 text-[#1b4332] dark:text-[#52b788]" />{" "}
            Tailoring
          </button>
          <button
            type="button"
            onClick={() => navigate("/alteration/new")}
            className="btn-ghost px-3.5 py-2 rounded-full text-xs"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#b45309]" /> Alteration
          </button>
          <button
            type="button"
            onClick={() => navigate("/gate-passes/new")}
            className="btn-ghost px-3.5 py-2 rounded-full text-xs"
          >
            <Truck className="w-3.5 h-3.5 text-[#1b4332] dark:text-[#52b788]" />{" "}
            Gate Pass
          </button>
          <button
            type="button"
            onClick={() => navigate("/returns/scan")}
            className="btn-ghost px-3.5 py-2 rounded-full text-xs"
          >
            <QrCode className="w-3.5 h-3.5 text-[#b45309]" /> Return Scan
          </button>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {cards.map((c, idx) => (
            <motion.button
              key={c.label}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.05 }}
              onClick={() => navigate(c.to)}
              className="apex-card p-5 text-left hover:border-[#1b4332]/45 hover:-translate-y-0.5 transition-all space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>{c.label}</span>
                <ArrowUpRight className={`w-4 h-4 ${c.accent}`} />
              </div>
              <div className="text-2xl font-display font-semibold tabular-nums">
                {c.value}
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div className={`h-full rounded-full ${c.bar} ${c.pct}`} />
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {c.sub}
              </div>
            </motion.button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 apex-card p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-display font-semibold">
                Activity Flow
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Manual bills vs studio bookings
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-subtle)]">
              {["7D", "30D"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRange(opt)}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                    range === opt
                      ? "bg-[var(--bg-surface)] text-[#1b4332] dark:text-[#52b788] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full min-w-0">
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart
                data={VOLUME_SERIES[range]}
                margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="pineArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1b4332" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1b4332" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-hairline)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bills"
                  name="Manual Bills"
                  stroke="#1b4332"
                  strokeWidth={2.4}
                  fill="url(#pineArea)"
                />
                <Bar
                  dataKey="studio"
                  name="Studio Orders"
                  fill="#b45309"
                  radius={[6, 6, 0, 0]}
                  barSize={16}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 apex-card p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-lg font-display font-semibold">Payment Mix</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Settlement mode share
            </p>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={PAYMENT_MIX}
                  dataKey="value"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {PAYMENT_MIX.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
            {PAYMENT_MIX.map((p) => (
              <div
                key={p.name}
                className="p-2 rounded-xl bg-[var(--bg-subtle)]"
              >
                <div className="font-bold" style={{ color: p.color }}>
                  {p.value}%
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {p.name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="apex-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-semibold">Recent Bills</h2>
          <button
            type="button"
            onClick={() => navigate("/reports/manual-bills")}
            className="text-xs font-semibold text-[#1b4332] dark:text-[#52b788] hover:underline"
          >
            View all →
          </button>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] tabular-nums">
          {recentBills.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No manual bills yet. Click <strong>New Bill</strong> above to add
              one.
            </div>
          ) : (
            recentBills.map((b) => {
              const st = statusMeta(b.status || "Completed");
              return (
                <div
                  key={b._id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {b.orderId}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {b.customer?.name || b.customer?.phone || b.paymentMode} •{" "}
                      {shortDate(b.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`apex-pill ${st.cls}`}>{st.label}</span>
                    <span className="text-xs font-bold">
                      {currency(b.netAmount)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1b4332] dark:text-[#52b788]" />
            Universal Query Mediator Linked
          </span>
          <button
            type="button"
            onClick={() => navigate("/system/mediator")}
            className="font-semibold text-[#b45309] hover:underline"
          >
            Open Mediator Console →
          </button>
        </div>
      </div>
    </div>
  );
}
