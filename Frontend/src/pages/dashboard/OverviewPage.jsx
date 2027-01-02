import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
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
  Receipt,
  RefreshCw,
  TrendingUp,
  Clock,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  CalendarDays,
  MapPin,
  Users,
  Building2,
  Scale,
} from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  currency,
  greetingByHour,
  shortDate,
  statusMeta,
} from "../../utils/formatters";
import { CardSkeleton } from "../../components/ui/Loader";

const PAYMENT_COLORS = ["#1b4332", "#2d6a4f", "#b45309", "#40916c", "#626b65"];

const TAILORING_STAGE_META = [
  { key: "booked", label: "Booked", color: "#626b65" },
  { key: "sent_to_tailor", label: "With Tailor", color: "#1b4332" },
  { key: "received_from_tailor", label: "Received", color: "#2d6a4f" },
  { key: "trial", label: "In Trial", color: "#b45309" },
  { key: "delivery", label: "Ready", color: "#40916c" },
  { key: "delivered", label: "Delivered", color: "#143527" },
];

const ALTERATION_STAGE_META = [
  { key: "booked", label: "Booked", color: "bg-[#626b65]" },
  { key: "altered", label: "Altered", color: "bg-[#b45309]" },
  { key: "delivery", label: "Ready", color: "bg-[#40916c]" },
  { key: "delivered", label: "Delivered", color: "bg-[#143527]" },
];

// 1. RECENT_TABS
const RECENT_TABS = [
  { key: "bills", label: "Bills", to: "/reports/manual-bills" },
  { key: "tailoring", label: "Tailoring", to: "/tailoring/queues" },
  { key: "alterations", label: "Alterations", to: "/alteration/queues" },
  { key: "gatePasses", label: "Gate Passes", to: "/gate-passes/items" },
  { key: "returns", label: "Returns", to: "/reports/returns" },
];

export function OverviewPage() {
  const ctx = useOutletContext() || {};
  const navigate = useNavigate();
  const [range, setRange] = useState("7D");
  const [recentTab, setRecentTab] = useState("bills");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState(null);

  const load = useCallback((isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    apiClient
      .get("/dashboard/summary", {
        skipGlobalLoader: true,
        silentError: true,
      })
      .then((r) => {
        if (r?.data) setSummary(r.data);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load, ctx.branchTick]);

  const kpis = summary?.kpis || {
    bills: 0,
    tailoring: 0,
    alterations: 0,
    gatePasses: 0,
    returns: 0,
    totalReturnedQty: 0,
    reconciliationRows: 0,
  };
  const pending = summary?.pending || {
    pendingBills: 0,
    openTailoring: 0,
    openAlterations: 0,
    dispatchedGatePasses: 0,
  };
  const deliveries = summary?.deliveries || {
    overdue: { tailoring: 0, alterations: 0, gatePasses: 0, total: 0 },
    upcoming3Days: { tailoring: 0, alterations: 0, gatePasses: 0, total: 0 },
  };
  const periods = summary?.periods || {
    today: {
      bills: 0,
      tailoring: 0,
      alterations: 0,
      gatePasses: 0,
      returns: 0,
      revenue: 0,
      collected: 0,
    },
    last7Days: { bills: 0, revenue: 0, collected: 0 },
    thisMonth: { bills: 0, revenue: 0, collected: 0 },
  };
  const revenue = summary?.revenue || {
    totalNet: 0,
    totalPaid: 0,
    totalAdvance: 0,
    totalDue: 0,
    avgBillValue: 0,
    paymentModes: [],
    hoVsStore: [],
  };
  const stages = summary?.stages || {
    tailoring: {},
    alterations: {},
    manualBills: {},
    gatePasses: {},
  };
  const leaderboards = summary?.leaderboards || {
    topSalespersons: [],
    topTailors: [],
  };
  const locations = Array.isArray(summary?.locations) ? summary.locations : [];
  const recent = summary?.recent || {
    bills: [],
    tailoring: [],
    alterations: [],
    gatePasses: [],
    returns: [],
  };

  // 1. Revenue Trend Series (7D / 30D)
  const series = useMemo(() => {
    const raw = Array.isArray(summary?.trends?.last30DaysRevenue)
      ? summary.trends.last30DaysRevenue
      : [];
    const sliced = range === "7D" ? raw.slice(-7) : raw;
    return sliced.map((d) => ({
      label: d._id ? d._id.slice(5) : "—",
      revenue: Number(d.revenue || 0),
      collected: Number(d.collected || 0),
      bills: Number(d.bills || 0),
    }));
  }, [summary, range]);

  const seriesTotalRev = series.reduce((s, d) => s + d.revenue, 0);
  const seriesTotalBills = series.reduce((s, d) => s + d.bills, 0);

  // 2. Payment Mix Donut
  const paymentMix = useMemo(() => {
    const modes = Array.isArray(revenue.paymentModes)
      ? revenue.paymentModes
      : [];
    const totalAmt = modes.reduce((s, m) => s + Number(m.amount || 0), 0);
    if (totalAmt === 0) return [];
    return modes.map((m, i) => ({
      name: m._id || "Other",
      amount: Number(m.amount || 0),
      value: Math.round((Number(m.amount || 0) / totalAmt) * 100),
      color: PAYMENT_COLORS[i % PAYMENT_COLORS.length],
    }));
  }, [revenue.paymentModes]);

  const topPayment = paymentMix[0];

  // 3. HO vs Store split
  const hoVsStore = useMemo(() => {
    const arr = Array.isArray(revenue.hoVsStore) ? revenue.hoVsStore : [];
    const ho = arr.find((x) => x._id === "HO") || { count: 0, amount: 0 };
    const store = arr.find((x) => x._id === "Store") || { count: 0, amount: 0 };
    const total = Math.max(1, ho.amount + store.amount);
    return {
      ho,
      store,
      hoPct: Math.round((ho.amount / total) * 100),
      storePct: Math.round((store.amount / total) * 100),
    };
  }, [revenue.hoVsStore]);

  // 4. Tailoring & Alteration pipelines
  const pipelineStages = useMemo(
    () =>
      TAILORING_STAGE_META.map((s) => ({
        ...s,
        count: Number(stages.tailoring?.[s.key] || 0),
      })),
    [stages.tailoring],
  );

  const alterationStages = useMemo(
    () =>
      ALTERATION_STAGE_META.map((s) => ({
        ...s,
        count: Number(stages.alterations?.[s.key] || 0),
      })),
    [stages.alterations],
  );

  // 5. Store Revenue Bar Chart Data
  const locationChartData = useMemo(
    () =>
      locations.slice(0, 6).map((loc) => ({
        name:
          (loc.locationName || "Unknown").length > 14
            ? `${loc.locationName.slice(0, 14)}…`
            : loc.locationName || "Unknown",
        fullName: loc.locationName || "Unknown",
        revenue: Number(loc.revenue || 0),
        collected: Number(loc.collected || 0),
        bills: Number(loc.bills || 0),
      })),
    [locations],
  );

  // Completion & Collection
  const deliveredTailoring = Number(stages.tailoring?.delivered || 0);
  const completionPct =
    kpis.tailoring > 0
      ? Number(((deliveredTailoring / kpis.tailoring) * 100).toFixed(1))
      : 0;
  const collectionPct =
    revenue.totalNet > 0
      ? Number(((revenue.totalPaid / revenue.totalNet) * 100).toFixed(1))
      : 0;

  const cards = [
    {
      label: "Manual Billing",
      value:
        revenue.totalNet > 0
          ? currency(revenue.totalNet)
          : `${kpis.bills} Bills`,
      sub: `${kpis.bills} bills • Due ${currency(revenue.totalDue)}`,
      trend: `${periods.today?.bills || 0} today`,
      icon: Receipt,
      iconBg:
        "bg-[#eef6f2] text-[#1b4332] dark:bg-[#1b4332]/30 dark:text-[#74c69d]",
      to: "/reports/manual-bills",
      bar: "bg-[#1b4332] dark:bg-[#52b788]",
      pct: `${Math.min(100, Math.max(8, Math.round(collectionPct)))}%`,
    },
    {
      label: "Tailoring Studio",
      value: `${kpis.tailoring} Orders`,
      sub: `${pending.openTailoring} active in queue`,
      trend: `${periods.today?.tailoring || 0} today`,
      icon: Scissors,
      iconBg: "bg-[#fdf4ed] text-[#b45309] dark:bg-[#b45309]/20",
      to: "/tailoring/queues",
      bar: "bg-[#b45309]",
      pct: `${
        kpis.tailoring > 0
          ? Math.min(
              100,
              Math.max(
                10,
                Math.round((pending.openTailoring / kpis.tailoring) * 100),
              ),
            )
          : 0
      }%`,
    },
    {
      label: "Alteration Hub",
      value: `${kpis.alterations} Jobs`,
      sub: `${pending.openAlterations} pending completion`,
      trend: `${periods.today?.alterations || 0} today`,
      icon: Wand2,
      iconBg:
        "bg-[#eef6f2] text-[#2d6a4f] dark:bg-[#2d6a4f]/25 dark:text-[#95d5b2]",
      to: "/alteration/queues",
      bar: "bg-[#2d6a4f] dark:bg-[#52b788]",
      pct: `${
        kpis.alterations > 0
          ? Math.min(
              100,
              Math.max(
                10,
                Math.round((pending.openAlterations / kpis.alterations) * 100),
              ),
            )
          : 0
      }%`,
    },
    {
      label: "Dispatch & Returns",
      value: `${kpis.gatePasses} Passes`,
      sub: `${pending.dispatchedGatePasses} dispatched • ${kpis.totalReturnedQty} qty returned`,
      trend: `${kpis.returns} returns`,
      icon: Truck,
      iconBg: "bg-[#fdf4ed] text-[#b45309] dark:bg-[#b45309]/20",
      to: "/gate-passes/items",
      bar: "bg-[#b45309]",
      pct: `${
        kpis.gatePasses > 0
          ? Math.min(
              100,
              Math.max(
                10,
                Math.round(
                  (pending.dispatchedGatePasses / kpis.gatePasses) * 100,
                ),
              ),
            )
          : 0
      }%`,
    },
  ];

  const periodSnapshots = [
    {
      label: "Today",
      revenue: periods.today?.revenue || 0,
      collected: periods.today?.collected || 0,
      bills: periods.today?.bills || 0,
      extra: `${periods.today?.gatePasses || 0} GP • ${periods.today?.returns || 0} Ret`,
    },
    {
      label: "Last 7 Days",
      revenue: periods.last7Days?.revenue || 0,
      collected: periods.last7Days?.collected || 0,
      bills: periods.last7Days?.bills || 0,
      extra: "Manual Billing",
    },
    {
      label: "This Month",
      revenue: periods.thisMonth?.revenue || 0,
      collected: periods.thisMonth?.collected || 0,
      bills: periods.thisMonth?.bills || 0,
      extra: `Avg ${currency(revenue.avgBillValue)}`,
    },
  ];

  // 3. Action Center items
  const actionItems = [
    {
      title: "Overdue Deliveries",
      desc: "Tailoring, alteration & gate passes past due",
      count: deliveries.overdue.total,
      to: "/tailoring/queues",
      icon: AlertTriangle,
      tone: "text-[#92400e] bg-[#fdf4ed] dark:bg-[#b45309]/25",
    },
    {
      title: "Due in Next 3 Days",
      desc: "Upcoming pickups & dispatches",
      count: deliveries.upcoming3Days.total,
      to: "/tailoring/queues",
      icon: Clock,
      tone: "text-[#b45309] bg-[#fdf4ed] dark:bg-[#b45309]/20",
    },
    {
      title: "Pending Manual Bills",
      desc: "Awaiting settlement or HO sync",
      count: pending.pendingBills,
      to: "/reports/manual-bills",
      icon: Receipt,
      tone: "text-[#1b4332] bg-[#eef6f2] dark:bg-[#1b4332]/30 dark:text-[#74c69d]",
    },
    {
      title: "Compare Bills Rows",
      desc: "Ginesys reconciliation dataset",
      count: kpis.reconciliationRows,
      to: "/reports/compare-bills",
      icon: Scale,
      tone: "text-[#1b4332] bg-[#eef6f2] dark:bg-[#1b4332]/30 dark:text-[#74c69d]",
    },
  ];

  const activeRecentTabMeta = RECENT_TABS.find((t) => t.key === recentTab);
  const activeRecentList = Array.isArray(recent[recentTab])
    ? recent[recentTab]
    : [];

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
                      className={`h-full origin-left rounded-full ${c.bar}`}
                      style={{ width: c.pct }}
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

      {/* Period Snapshot Strip (Today / 7D / This Month) + HO vs Store */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
        {periodSnapshots.map((p) => (
          <div
            key={p.label}
            className="apex-card p-4 flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {p.label}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] font-semibold">
                {p.bills} bills
              </span>
            </div>
            <div className="text-xl font-display font-semibold text-[#1b4332] dark:text-[#52b788]">
              {currency(p.revenue)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Collected: {currency(p.collected)}</span>
              <span>{p.extra}</span>
            </div>
          </div>
        ))}

        {/* HO vs Store Split */}
        <div className="apex-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[var(--text-secondary)] inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> HO vs Store
            </span>
            <span className="text-[var(--text-secondary)]">
              {hoVsStore.ho.count + hoVsStore.store.count} bills
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
            <div
              className="h-full bg-[#1b4332]"
              style={{ width: `${hoVsStore.hoPct}%` }}
            />
            <div
              className="h-full bg-[#b45309]"
              style={{ width: `${hoVsStore.storePct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span>
              <strong className="text-[#1b4332] dark:text-[#52b788]">
                HO {hoVsStore.hoPct}%
              </strong>{" "}
              ({currency(hoVsStore.ho.amount)})
            </span>
            <span>
              <strong className="text-[#b45309]">
                Store {hoVsStore.storePct}%
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Charts Row: Revenue Flow + Payment Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 apex-card p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-display font-semibold">
                Revenue Flow
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {seriesTotalBills} bills • {currency(seriesTotalRev)} net billed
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
            {series.length === 0 ? (
              <div className="h-[270px] flex items-center justify-center text-xs text-[var(--text-secondary)]">
                No billing trend data for this period yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={270}>
                <ComposedChart
                  data={series}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pineArea" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#1b4332"
                        stopOpacity={0.22}
                      />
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
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      name === "Bills" ? value : currency(value),
                      name,
                    ]}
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
                    dataKey="revenue"
                    name="Net Revenue"
                    stroke="#1b4332"
                    strokeWidth={2.4}
                    fill="url(#pineArea)"
                  />
                  <Bar
                    dataKey="collected"
                    name="Collected"
                    fill="#b45309"
                    radius={[6, 6, 0, 0]}
                    barSize={18}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Payment Mix Donut */}
        <div className="lg:col-span-4 apex-card p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-lg font-display font-semibold">Payment Mix</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Actual settlement share ({currency(revenue.totalPaid)})
            </p>
          </div>

          {paymentMix.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[var(--text-secondary)]">
              No payment records yet.
            </div>
          ) : (
            <>
              <div className="relative h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentMix}
                      dataKey="value"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {paymentMix.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, _n, props) => [
                        `${v}% (${currency(props.payload.amount)})`,
                        props.payload.name,
                      ]}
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
                  <span className="text-lg font-display font-semibold text-[#1b4332] dark:text-[#52b788]">
                    {topPayment?.name} {topPayment?.value}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                {paymentMix.slice(0, 3).map((p) => (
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
                    <div className="text-[10.5px] text-[var(--text-secondary)] font-medium truncate">
                      {p.name}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Studio Pipelines Bar Chart + Completion Ring + Action Center */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 apex-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-display font-semibold">
                Tailoring Stage Workload
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any bar to jump to that stage queue
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/tailoring/queues")}
              className="text-xs font-semibold text-[#1b4332] dark:text-[#52b788] hover:underline"
            >
              All →
            </button>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pipelineStages}
                margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-hairline)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  fontSize={10.5}
                  stroke="var(--text-secondary)"
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  fontSize={11}
                  stroke="var(--text-secondary)"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Orders"
                  radius={[6, 6, 0, 0]}
                  cursor="pointer"
                  onClick={() => navigate("/tailoring/queues")}
                >
                  {pipelineStages.map((s) => (
                    <Cell key={s.key} fill={s.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Alteration Mini Chips */}
          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-secondary)] uppercase tracking-wider text-[10.5px]">
                Alteration Stages
              </span>
              <button
                type="button"
                onClick={() => navigate("/alteration/queues")}
                className="text-[#1b4332] dark:text-[#52b788] font-semibold hover:underline"
              >
                View →
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 tabular-nums">
              {alterationStages.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => navigate("/alteration/queues")}
                  className="p-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[#1b4332]/10 transition text-center"
                >
                  <div className="text-sm font-bold">{a.count}</div>
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    {a.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Completion Ring */}
        <div className="lg:col-span-3 apex-card p-5 sm:p-6 flex flex-col items-center justify-between text-center space-y-3">
          <div className="w-full flex items-center justify-between text-left">
            <div>
              <h2 className="text-base font-display font-semibold">
                Studio Completion
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Delivered vs total orders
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
                animate={{
                  strokeDashoffset: 314 * (1 - completionPct / 100),
                }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
              <span className="text-2xl font-display font-semibold text-[#1b4332] dark:text-[#52b788]">
                {completionPct}%
              </span>
              <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                Delivered
              </span>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 text-[11px] tabular-nums pt-2 border-t border-[var(--border-hairline)]">
            <div>
              <div className="font-bold text-[var(--text-primary)]">
                {currency(revenue.avgBillValue)}
              </div>
              <div className="text-[var(--text-secondary)]">Avg. Bill</div>
            </div>
            <div>
              <div className="font-bold text-[#1b4332] dark:text-[#52b788]">
                {collectionPct}%
              </div>
              <div className="text-[var(--text-secondary)]">Collected</div>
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

      {/* Store Revenue Chart + Leaderboards */}
      {(locationChartData.length > 0 ||
        leaderboards.topSalespersons.length > 0 ||
        leaderboards.topTailors.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Store Revenue Horizontal Bar Chart */}
          <div className="lg:col-span-6 apex-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#1b4332] dark:text-[#52b788]" />
              <h3 className="text-sm font-display font-semibold">
                Store Revenue Comparison
              </h3>
            </div>
            {locationChartData.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-[var(--text-secondary)]">
                No store data yet.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={locationChartData}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border-hairline)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      fontSize={10.5}
                      stroke="var(--text-secondary)"
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      fontSize={10.5}
                      stroke="var(--text-secondary)"
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(val, name) => [currency(val), name]}
                      labelFormatter={(_label, payload) =>
                        payload?.[0]?.payload?.fullName || ""
                      }
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-hairline)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      name="Revenue"
                      fill="#1b4332"
                      radius={[0, 6, 6, 0]}
                      barSize={14}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Top Salespersons */}
          <div className="lg:col-span-3 apex-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1b4332] dark:text-[#52b788]" />
              <h3 className="text-sm font-display font-semibold">
                Top Salespersons
              </h3>
            </div>
            <div className="divide-y divide-[var(--border-hairline)] text-xs tabular-nums">
              {leaderboards.topSalespersons.map((sp) => (
                <div
                  key={sp._id}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <span className="font-medium truncate">{sp._id}</span>
                  <span className="text-[var(--text-secondary)] shrink-0">
                    {sp.qty} •{" "}
                    <strong className="text-[var(--text-primary)]">
                      {currency(sp.revenue)}
                    </strong>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Tailors */}
          <div className="lg:col-span-3 apex-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Scissors className="w-4 h-4 text-[#b45309]" />
              <h3 className="text-sm font-display font-semibold">
                Top Tailors
              </h3>
            </div>
            <div className="divide-y divide-[var(--border-hairline)] text-xs tabular-nums">
              {leaderboards.topTailors.map((t) => (
                <div
                  key={t._id}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <span className="font-medium truncate">{t._id}</span>
                  <span className="text-[var(--text-secondary)] shrink-0">
                    {t.openOrders} open /{" "}
                    <strong className="text-[var(--text-primary)]">
                      {t.totalOrders}
                    </strong>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity Tabs */}
      <div className="apex-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-display font-semibold">
              Recent Activity
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Latest records across all modules
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {RECENT_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setRecentTab(t.key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                  recentTab === t.key
                    ? "bg-[#1b4332] text-white"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                navigate(activeRecentTabMeta?.to || "/reports/manual-bills")
              }
              className="ml-2 text-xs font-semibold text-[#1b4332] dark:text-[#52b788] hover:underline"
            >
              View all →
            </button>
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] tabular-nums">
          {activeRecentList.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No recent {activeRecentTabMeta?.label.toLowerCase()} records yet.
            </div>
          ) : (
            activeRecentList.map((item) => {
              const titleText =
                item.orderId ||
                item.tailoringNo ||
                item.alteringNo ||
                item.gatePassNo ||
                item.barcode ||
                "—";
              const subtitleParts = [
                item.customer?.name || item.customer?.phone || item.sendTo,
                item.paymentMode,
                item.locationName,
                shortDate(item.createdAt || item.returnDate),
              ].filter(Boolean);
              const badgeVal = item.status || item.stage;
              const st = badgeVal ? statusMeta(badgeVal) : null;
              const rightValue =
                recentTab === "bills"
                  ? currency(item.netAmount)
                  : recentTab === "tailoring" || recentTab === "alterations"
                    ? currency(item.balanceAmount || 0)
                    : recentTab === "returns"
                      ? `Qty ${item.quantity || 1}`
                      : shortDate(item.deliveryDate || item.createdAt);

              return (
                <div
                  key={item._id}
                  onClick={() => navigate(activeRecentTabMeta?.to || "/")}
                  className="py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)]/50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d] text-xs font-bold grid place-items-center shrink-0">
                      {String(titleText)[0]?.toUpperCase() || "•"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {titleText}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {subtitleParts.join(" • ")}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {st && (
                      <span className={`apex-pill ${st.cls}`}>{st.label}</span>
                    )}
                    <span className="text-xs font-bold min-w-[68px] text-right">
                      {rightValue}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
