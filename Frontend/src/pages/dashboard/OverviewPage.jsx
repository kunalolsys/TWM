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
  Receipt,
  RefreshCw,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  currency,
  greetingByHour,
  shortDate,
  statusMeta,
} from "../../utils/formatters";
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

const PIPELINE_STAGES = [
  { key: "booked", label: "Booked", count: 14, color: "bg-[#626b65]" },
  {
    key: "sent_to_tailor",
    label: "With Tailor",
    count: 22,
    color: "bg-[#1b4332]",
  },
  {
    key: "received_from_tailor",
    label: "Received",
    count: 9,
    color: "bg-[#2d6a4f]",
  },
  { key: "trial", label: "In Trial", count: 7, color: "bg-[#b45309]" },
  { key: "delivery", label: "Ready", count: 11, color: "bg-[#40916c]" },
  { key: "delivered", label: "Delivered", count: 38, color: "bg-[#143527]" },
];

export function OverviewPage() {
  const ctx = useOutletContext() || {};
  const navigate = useNavigate();
  const [range, setRange] = useState("7D");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState({
    bills: 0,
    tailoring: 0,
    alterations: 0,
    gatePasses: 0,
    returnsCount: 0,
  });
  const [recentBills, setRecentBills] = useState([]);

  const load = useCallback((isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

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
    ]).finally(() => {
      setLoading(false);
      setRefreshing(false);
    });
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
      trend: "+12.4%",
      icon: Receipt,
      iconBg:
        "bg-[#eef6f2] text-[#1b4332] dark:bg-[#1b4332]/30 dark:text-[#74c69d]",
      to: "/reports/manual-bills",
      bar: "bg-[#1b4332] dark:bg-[#52b788]",
      pct: "w-[82%]",
    },
    {
      label: "Tailoring Studio",
      value: `${kpis.tailoring} Orders`,
      sub: "6-stage active queue",
      trend: "Active",
      icon: Scissors,
      iconBg: "bg-[#fdf4ed] text-[#b45309] dark:bg-[#b45309]/20",
      to: "/reports/tailoring",
      bar: "bg-[#b45309]",
      pct: "w-[68%]",
    },
    {
      label: "Alteration Hub",
      value: `${kpis.alterations} Jobs`,
      sub: "Ready & in-progress",
      trend: "On track",
      icon: Wand2,
      iconBg:
        "bg-[#eef6f2] text-[#2d6a4f] dark:bg-[#2d6a4f]/25 dark:text-[#95d5b2]",
      to: "/reports/alterations",
      bar: "bg-[#2d6a4f] dark:bg-[#52b788]",
      pct: "w-[56%]",
    },
    {
      label: "Dispatch & Returns",
      value: `${kpis.gatePasses} Passes`,
      sub: `${kpis.returnsCount} returns scanned`,
      trend: "Live",
      icon: Truck,
      iconBg: "bg-[#fdf4ed] text-[#b45309] dark:bg-[#b45309]/20",
      to: "/reports/gate-passes",
      bar: "bg-[#b45309]",
      pct: "w-[48%]",
    },
  ];

  const actionItems = [
    {
      title: "Ready for Delivery",
      desc: "Confirm pickups & settle balance dues",
      count: PIPELINE_STAGES.find((s) => s.key === "delivery")?.count || 0,
      to: "/tailoring/queues/delivery",
      icon: CheckCircle2,
      tone: "text-[#1b4332] bg-[#eef6f2] dark:bg-[#1b4332]/30 dark:text-[#74c69d]",
    },
    {
      title: "Trials Pending Today",
      desc: "Customer fittings awaiting confirmation",
      count: PIPELINE_STAGES.find((s) => s.key === "trial")?.count || 0,
      to: "/tailoring/queues/trial",
      icon: Clock,
      tone: "text-[#b45309] bg-[#fdf4ed] dark:bg-[#b45309]/20",
    },
    {
      title: "Compare Bill Reconciliation",
      desc: "Check Ginesys vs Manual Bill mismatches",
      count: 2,
      to: "/reports/compare-bills",
      icon: AlertTriangle,
      tone: "text-[#92400e] bg-[#fdf4ed] dark:bg-[#b45309]/25",
    },
  ];

  const series = VOLUME_SERIES[range];
  const totalBillsInSeries = series.reduce((s, d) => s + d.bills, 0);
  const totalStudioInSeries = series.reduce((s, d) => s + d.studio, 0);
  const maxStage = Math.max(...PIPELINE_STAGES.map((s) => s.count), 1);

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#b45309] mb-1">
            <CalendarDays className="w-3.5 h-3.5" />
            {greetingByHour()} • {shortDate(new Date())}
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-semibold tracking-tight">
            Atelier Operations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => load(true)}
            className="btn-ghost p-2 rounded-full"
            title="Refresh dashboard"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
          </button>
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

      {/* KPI Cards */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {cards.map((c, idx) => {
            const Icon = c.icon;
            return (
              <motion.button
                key={c.label}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.05 }}
                onClick={() => navigate(c.to)}
                className="group apex-card p-5 text-left hover:border-[#1b4332]/45 hover:-translate-y-0.5 transition-all space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${c.iconBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                    <TrendingUp className="w-3 h-3 text-[#2d6a4f] dark:text-[#52b788]" />
                    {c.trend}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    {c.label}
                  </div>
                  <div className="flex items-end justify-between mt-0.5">
                    <span className="text-2xl font-display font-semibold tabular-nums">
                      {c.value}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[#1b4332] dark:group-hover:text-[#52b788] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.55, delay: 0.1 + idx * 0.05 }}
                      className={`h-full origin-left rounded-full ${c.bar} ${c.pct}`}
                    />
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {c.sub}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Activity Flow Chart */}
        <div className="lg:col-span-8 apex-card p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-display font-semibold">
                Activity Flow
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Manual bills ({totalBillsInSeries}) vs studio bookings (
                {totalStudioInSeries})
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-subtle)]">
              {["7D", "30D"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRange(opt)}
                  className="relative px-3.5 py-1 rounded-full text-xs font-semibold transition"
                >
                  {range === opt && (
                    <motion.span
                      layoutId="overviewRangePill"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-sm"
                    />
                  )}
                  <span
                    className={`relative z-10 ${
                      range === opt
                        ? "text-[#1b4332] dark:text-[#52b788]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {opt}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="w-full min-w-0">
            <ResponsiveContainer width="100%" height={270}>
              <ComposedChart
                data={series}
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
                    boxShadow: "0 12px 24px -10px rgba(27,67,50,0.18)",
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
                  barSize={18}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Mix Donut */}
        <div className="lg:col-span-4 apex-card p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-lg font-display font-semibold">Payment Mix</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Settlement mode share
            </p>
          </div>

          <div className="relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={PAYMENT_MIX}
                  dataKey="value"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  stroke="none"
                >
                  {PAYMENT_MIX.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => [`${v}%`, "Share"]}
                  contentStyle={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Top Mode
              </span>
              <span className="text-xl font-display font-semibold text-[#1b4332] dark:text-[#52b788]">
                UPI 58%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
            {PAYMENT_MIX.map((p) => (
              <div
                key={p.name}
                className="p-2.5 rounded-xl bg-[var(--bg-subtle)] space-y-0.5"
              >
                <div className="inline-flex items-center gap-1.5 font-bold">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>{p.value}%</span>
                </div>
                <div className="text-[10.5px] text-[var(--text-secondary)] font-medium">
                  {p.name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Studio Pipeline + SLA Efficiency + Action Center */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 6-Stage Tailoring Pipeline */}
        <div className="lg:col-span-5 apex-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-display font-semibold">
                Tailoring Pipeline
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any stage to jump to queue
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/reports/tailoring")}
              className="text-xs font-semibold text-[#1b4332] dark:text-[#52b788] hover:underline"
            >
              All →
            </button>
          </div>

          <div className="space-y-2.5 tabular-nums">
            {PIPELINE_STAGES.map((stage) => {
              const widthPct = Math.max(
                8,
                Math.round((stage.count / maxStage) * 100),
              );
              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => navigate(`/tailoring/queues/${stage.key}`)}
                  className="w-full group text-left space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition">
                      {stage.label}
                    </span>
                    <span className="font-bold">{stage.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: widthPct / 100 }}
                      transition={{ duration: 0.45 }}
                      className={`h-full w-full origin-left rounded-full ${stage.color}`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Efficiency Ring */}
        <div className="lg:col-span-3 apex-card p-5 sm:p-6 flex flex-col items-center justify-between text-center space-y-3">
          <div className="w-full flex items-center justify-between text-left">
            <div>
              <h2 className="text-base font-display font-semibold">
                Studio SLA
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                On-time completion
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-[#b45309]" />
          </div>

          <div className="relative w-32 h-32 my-1">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth="10"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#1b4332"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={314}
                initial={{ strokeDashoffset: 314 }}
                animate={{ strokeDashoffset: 314 * (1 - 0.946) }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
              <span className="text-2xl font-display font-semibold text-[#1b4332] dark:text-[#52b788]">
                94.6%
              </span>
              <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                On-Time
              </span>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 text-[11px] tabular-nums pt-2 border-t border-[var(--border-hairline)]">
            <div>
              <div className="font-bold text-[var(--text-primary)]">2.1d</div>
              <div className="text-[var(--text-secondary)]">Avg. Turn</div>
            </div>
            <div>
              <div className="font-bold text-[#1b4332] dark:text-[#52b788]">
                99.2%
              </div>
              <div className="text-[var(--text-secondary)]">Synced</div>
            </div>
          </div>
        </div>

        {/* Action Center */}
        <div className="lg:col-span-4 apex-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-display font-semibold">
              Action Center
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Items needing attention today
            </p>
          </div>

          <div className="space-y-2.5">
            {actionItems.map((it) => {
              const Icon = it.icon;
              return (
                <button
                  key={it.title}
                  type="button"
                  onClick={() => navigate(it.to)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border-hairline)] hover:border-[#1b4332]/40 hover:bg-[var(--bg-subtle)]/40 transition text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${it.tone}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {it.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {it.desc}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[11px] font-bold tabular-nums">
                      {it.count}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Bills Feed */}
      <div className="apex-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-display font-semibold">Recent Bills</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Latest manual billing entries across your branch
            </p>
          </div>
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
              const initial = (b.customer?.name ||
                b.orderId ||
                "B")[0].toUpperCase();
              return (
                <div
                  key={b._id}
                  onClick={() => navigate("/reports/manual-bills")}
                  className="py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)]/50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d] text-xs font-bold grid place-items-center shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {b.orderId}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {b.customer?.name || b.customer?.phone || "Walk-in"} •{" "}
                        {b.paymentMode} • {shortDate(b.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`apex-pill ${st.cls}`}>{st.label}</span>
                    <span className="text-xs font-bold min-w-[64px] text-right">
                      {currency(b.netAmount)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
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
