import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Pencil, Printer } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { useQueryResource } from "../../hooks/useQueryResource";
import { DataTable } from "../../components/table/DataTable";
import { FormDatePicker } from "../../components/form/FormKit";
import { Drawer } from "../../components/ui/Drawer";
import { ImportExportModal } from "../../components/ui/ImportExportModal";
import { GatePassSlip } from "../../components/ui/GatePassSlip";
import { AlteringSlip } from "../../components/ui/AlteringSlip";
import { TailoringSlip } from "../../components/ui/TailoringSlip";
import { statusMeta } from "../../utils/formatters";

const TAILORING_STAGES = [
  "booked",
  "sent_to_tailor",
  "received_from_tailor",
  "trial",
  "delivery",
  "delivered",
];
const ALTERATION_STAGES = ["booked", "altered", "delivery", "delivered"];

const IMPORT_ENDPOINT_MAP = {
  alterations: "/alterations/import",
  tailoring: "/tailoring/import",
  "compare-bills": "/reports/compare-bills/import",
  "gate-passes": "/gate-passes/import",
  returns: "/returns/import",
};

const DETAIL_ENDPOINT_MAP = {
  alterations: "/alterations",
  tailoring: "/tailoring",
  "manual-bills": "/manual-bills",
  "gate-passes": "/gate-passes",
  returns: "/returns",
};

function formatLabel(key = "") {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function formatValue(key, val) {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (
    typeof val === "string" &&
    (/date|At$/i.test(key) || /^\d{4}-\d{2}-\d{2}T/.test(val))
  ) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }
  if (
    /amount|price|mrp|discount|balance/i.test(key) &&
    !Number.isNaN(Number(val))
  ) {
    return `₹${Number(val).toLocaleString("en-IN")}`;
  }
  return String(val);
}

function RecordDetailsSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex justify-end">
        <div className="h-8 w-40 rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 space-y-2"
          >
            <div className="h-2.5 w-20 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-4 w-3/4 rounded bg-black/10 dark:bg-white/10" />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] p-3.5 space-y-3">
        <div className="h-3 w-28 rounded bg-[var(--bg-subtle)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="h-3.5 w-2/3 rounded bg-[var(--bg-subtle)]" />
          <div className="h-3.5 w-1/2 rounded bg-[var(--bg-subtle)]" />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
        <div className="px-3.5 py-2.5 bg-[var(--bg-subtle)]">
          <div className="h-3 w-20 rounded bg-black/10 dark:bg-white/10" />
        </div>
        <div className="p-3 space-y-2.5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="grid grid-cols-5 gap-3">
              <div className="h-3 rounded bg-[var(--bg-subtle)] col-span-1" />
              <div className="h-3 rounded bg-[var(--bg-subtle)] col-span-1" />
              <div className="h-3 rounded bg-[var(--bg-subtle)] col-span-2" />
              <div className="h-3 rounded bg-[var(--bg-subtle)] col-span-1" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function RecordDetailsView({ row }) {
  const [copied, setCopied] = useState(false);
  if (!row) return null;

  const docNo =
    row.alteringNo ||
    row.tailoringNo ||
    row.orderId ||
    row.gatePassNo ||
    row.barcode ||
    "—";
  const statusVal = row.stage || row.status;
  const locationLabel =
    row.locationName ||
    (row.locationId && typeof row.locationId === "object"
      ? row.locationId.name
      : "");

  const customer =
    row.customer && typeof row.customer === "object" ? row.customer : null;
  const hasCustomer = customer && Object.values(customer).some(Boolean);

  const items = Array.isArray(row.items) ? row.items : [];
  const totalQty = items.reduce(
    (sum, it) => sum + Number(it.qty || it.quantity || 1),
    0,
  );

  const dates =
    row.dates && typeof row.dates === "object"
      ? Object.entries(row.dates).filter(([, v]) => Boolean(v))
      : [];

  const financeKeys = [
    "totalAmount",
    "netAmount",
    "advanceAmount",
    "paidAmount",
    "balanceAmount",
    "dueAmount",
  ];
  const financeEntries = financeKeys
    .filter((k) => row[k] !== undefined && row[k] !== null && row[k] !== "")
    .map((k) => [k, Number(row[k] || 0)]);

  const skipKeys = new Set([
    "_id",
    "id",
    "__v",
    "customer",
    "items",
    "dates",
    "meta",
    "locationId",
    "locationName",
    "alteringNo",
    "tailoringNo",
    "orderId",
    "gatePassNo",
    "stage",
    "status",
    ...financeKeys,
  ]);

  const otherEntries = Object.entries(row).filter(
    ([k, v]) =>
      !skipKeys.has(k) &&
      (typeof v !== "object" || v === null) &&
      v !== "" &&
      v !== null &&
      v !== undefined,
  );

  const handleCopyDocNo = () => {
    if (!docNo || docNo === "—") return;
    navigator.clipboard?.writeText(String(docNo));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      {/* 1. Compact Hero Reference Card */}
      <div className="rounded-xl border border-[#1b4332]/20 bg-gradient-to-br from-[#eef6f2] via-white to-[#f7faf8] dark:from-[#1b4332]/30 dark:via-[var(--bg-surface)] dark:to-[var(--bg-surface)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#1b4332] dark:text-[#74c69d]">
              Reference No.
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-lg font-mono font-bold tracking-tight truncate">
                {docNo}
              </span>
              {docNo !== "—" && (
                <button
                  type="button"
                  onClick={handleCopyDocNo}
                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold border border-[#1b4332]/20 text-[#1b4332] dark:text-[#74c69d] hover:bg-[#1b4332]/10 transition cursor-pointer shrink-0"
                  title="Copy reference number"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              )}
            </div>
          </div>

          {statusVal && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wide bg-[#1b4332] text-white shadow-sm shrink-0">
              {statusMeta(String(statusVal)).label}
            </span>
          )}
        </div>

        {(locationLabel || row.createdAt) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 pt-2.5 border-t border-[#1b4332]/10 text-[11px] text-[var(--text-secondary)]">
            {locationLabel && (
              <span>
                Branch:{" "}
                <strong className="text-[var(--text-primary)]">
                  {locationLabel}
                </strong>
              </span>
            )}
            {row.createdAt && (
              <span>
                Created:{" "}
                <strong className="text-[var(--text-primary)] tabular-nums">
                  {formatValue("createdAt", row.createdAt)}
                </strong>
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. Financial Summary Strip */}
      {financeEntries.length > 0 && (
        <div
          className={`grid gap-2.5 tabular-nums ${
            financeEntries.length === 1
              ? "grid-cols-1"
              : financeEntries.length === 2
                ? "grid-cols-2"
                : "grid-cols-2 sm:grid-cols-3"
          }`}
        >
          {financeEntries.map(([key, val]) => {
            const isBalance = key === "balanceAmount" || key === "dueAmount";
            return (
              <div
                key={key}
                className={`rounded-xl border px-3.5 py-2.5 ${
                  isBalance
                    ? "border-[#b45309]/35 bg-[#fdf4ed] dark:bg-[#b45309]/15"
                    : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50"
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  {formatLabel(key)}
                </div>
                <div
                  className={`text-base font-display font-bold mt-0.5 ${
                    isBalance
                      ? "text-[#b45309]"
                      : "text-[#1b4332] dark:text-[#74c69d]"
                  }`}
                >
                  ₹{val.toLocaleString("en-IN")}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Customer & Timeline Side-by-Side */}
      {(hasCustomer || dates.length > 0) && (
        <div
          className={`grid gap-3 ${
            hasCustomer && dates.length > 0
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1"
          }`}
        >
          {hasCustomer && (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col">
              <div className="px-3.5 py-2 bg-[var(--bg-subtle)]/80 border-b border-[var(--border-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Customer Details
              </div>
              <div className="p-3.5 space-y-2.5 flex-1">
                {Object.entries(customer).map(([k, v]) => {
                  if (!v) return null;
                  const isPhone = /phone|mobile/i.test(k);
                  return (
                    <div key={k} className="space-y-0.5">
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        {formatLabel(k)}
                      </div>
                      {isPhone ? (
                        <a
                          href={`tel:${v}`}
                          className="inline-block text-xs font-semibold font-mono text-[#1b4332] dark:text-[#74c69d] hover:underline"
                        >
                          {String(v)}
                        </a>
                      ) : (
                        <div className="text-xs font-semibold break-words uppercase">
                          {String(v)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {dates.length > 0 && (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col">
              <div className="px-3.5 py-2 bg-[var(--bg-subtle)]/80 border-b border-[var(--border-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Timeline
              </div>
              <div className="p-3.5 space-y-2.5 flex-1">
                {dates.map(([k, v], idx) => (
                  <div key={k} className="flex items-start gap-2.5">
                    <div className="flex flex-col items-center pt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1b4332] dark:bg-[#52b788] shrink-0" />
                      {idx < dates.length - 1 && (
                        <span className="w-px h-4 bg-[var(--border-hairline)] mt-1" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-[var(--text-secondary)] text-[11px] truncate">
                        {formatLabel(k)}
                      </span>
                      <span className="font-semibold tabular-nums text-[11.5px] text-right shrink-0">
                        {formatValue(k, v)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 4. Items Table */}
      {items.length > 0 && (
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-3.5 py-2 bg-[var(--bg-subtle)]/80 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Order Items
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1b4332]/10 text-[#1b4332] dark:bg-[#52b788]/20 dark:text-[#74c69d] tabular-nums">
              {items.length} row{items.length > 1 ? "s" : ""} • {totalQty} qty
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/30 text-[9.5px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2">Barcode</th>
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2 text-center">Qty</th>
                  <th className="px-3 py-2">Job / Remark</th>
                  <th className="px-3 py-2">Tailor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {items.map((it, idx) => {
                  const itemTitle =
                    it.itemName ||
                    [it.division, it.section, it.subSection]
                      .filter(Boolean)
                      .join(" • ") ||
                    "—";
                  return (
                    <tr
                      key={it._id || idx}
                      className="hover:bg-[var(--bg-subtle)]/40 transition"
                    >
                      <td className="px-3 py-2 font-mono text-[10.5px] whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">
                          {it.barcode || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-medium">{itemTitle}</td>
                      <td className="px-3 py-2 text-center font-bold tabular-nums">
                        {it.qty || it.quantity || 1}
                      </td>
                      <td className="px-3 py-2 text-[var(--text-secondary)]">
                        {it.job || it.itemDesc || it.remark || "—"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {it.tailorName || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 font-semibold">
                <tr>
                  <td
                    colSpan={2}
                    className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Total Quantity
                  </td>
                  <td className="px-3 py-1.5 text-center font-bold tabular-nums">
                    {totalQty}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {/* 5. Compact 2-Column Additional Details */}
      {otherEntries.length > 0 && (
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-3.5 py-2 bg-[var(--bg-subtle)]/80 border-b border-[var(--border-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Additional Details
          </div>
          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            {otherEntries.map(([key, val]) => (
              <div
                key={key}
                className="flex flex-col space-y-0.5 pb-2 border-b border-dashed border-[var(--border-hairline)]"
              >
                <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {formatLabel(key)}
                </span>
                <span className="font-medium break-words">
                  {formatValue(key, val)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
export function ReportPage({ type, title, columns, defaultStage }) {
  const navigate = useNavigate();
  const paramsRoute = useParams();
  const ctx = useOutletContext() || {};

  const [activeStage, setActiveStage] = useState(
    paramsRoute.stage || defaultStage || "",
  );
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortField, setSortField] = useState("createdAt");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [columnOrder, setColumnOrder] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pinned, setPinned] = useState({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [slipOpen, setSlipOpen] = useState(false);
  const [ioOpen, setIoOpen] = useState(false);

  const storageKey = `himaira_table_pref_${type}`;

  const hasSlip =
    type === "gate-passes" || type === "alterations" || type === "tailoring";
  const hasEdit = type === "alterations" || type === "tailoring";
  const handleEditRow = useCallback(
    (row, e) => {
      e?.stopPropagation();
      const id = row?._id || row?.id;
      if (!id) return;
      navigate(
        type === "alterations"
          ? `/alteration/new?id=${id}`
          : `/tailoring/new?id=${id}`,
      );
    },
    [navigate, type],
  );
  useEffect(() => {
    setActiveStage(paramsRoute.stage || defaultStage || "");
    setPage(1);
  }, [type, paramsRoute.stage, defaultStage]);

  const queryParams = useMemo(
    () => ({
      search,
      page,
      limit,
      sortField,
      sortDir,
      ...(activeStage ? { stage: activeStage } : {}),
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    }),
    [search, page, limit, sortField, sortDir, activeStage, fromDate, toDate],
  );

  const { data, meta, loading, refresh } = useQueryResource(
    `/reports/${type}`,
    queryParams,
    [type, activeStage, ctx.branchTick],
  );

  const handleRowClick = useCallback(
    async (row) => {
      const id = row?._id || row?.id;
      const detailBaseUrl = DETAIL_ENDPOINT_MAP[type];

      setDrawerOpen(true);
      setSelectedRow(null);

      if (!id || !detailBaseUrl) {
        setSelectedRow(row);
        return;
      }

      setDetailLoading(true);
      try {
        const res = await apiClient.get(`${detailBaseUrl}/${id}`, {
          skipGlobalLoader: true,
        });
        setSelectedRow(res?.data || null);
      } catch {
        toast.error("Failed to load record details");
        setDrawerOpen(false);
      } finally {
        setDetailLoading(false);
      }
    },
    [type],
  );

  // Direct Slip Print / Save as PDF without opening Drawer
  const handlePrintSlip = useCallback(
    async (row, e) => {
      e?.stopPropagation();
      const id = row?._id || row?.id;
      const detailBaseUrl = DETAIL_ENDPOINT_MAP[type];

      setDrawerOpen(false);
      setSelectedRow(row);

      if (id && detailBaseUrl) {
        try {
          const res = await apiClient.get(`${detailBaseUrl}/${id}`, {
            skipGlobalLoader: true,
          });
          if (res?.data) setSelectedRow(res.data);
        } catch {
          toast.error("Failed to load slip details");
          return;
        }
      }

      setSlipOpen(true);
    },
    [type],
  );

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
    setSelectedRow(null);
    setSlipOpen(false);
  }, []);

  const loadPrefs = useCallback(async () => {
    try {
      const localRaw = localStorage.getItem(storageKey);
      if (localRaw) {
        const local = JSON.parse(localRaw);
        if (Array.isArray(local.columnOrder)) setColumnOrder(local.columnOrder);
        if (local.columnVisibility) setColumnVisibility(local.columnVisibility);
        if (local.pinnedColumns && typeof local.pinnedColumns === "object") {
          setPinned(local.pinnedColumns);
        }
      }
    } catch {}

    try {
      const pref = await apiClient.get(`/table-prefs/${type}`, {
        skipGlobalLoader: true,
        silentError: true,
      });
      const d = pref?.data || {};
      if (Array.isArray(d.columnOrder) && d.columnOrder.length) {
        setColumnOrder(d.columnOrder);
      }
      if (Array.isArray(d.hiddenColumns)) {
        const vis = {};
        d.hiddenColumns.forEach((colId) => {
          vis[colId] = false;
        });
        setColumnVisibility(vis);
      } else if (d.columnVisibility && typeof d.columnVisibility === "object") {
        setColumnVisibility(d.columnVisibility);
      }
      if (d.pinnedColumns && typeof d.pinnedColumns === "object") {
        setPinned(d.pinnedColumns);
      }
    } catch {}
  }, [type, storageKey]);

  useEffect(() => {
    loadPrefs();
  }, [loadPrefs]);

  const savePrefs = useCallback(
    async (nextOrder, nextPinned, nextVisibility) => {
      setColumnOrder(nextOrder);
      setPinned(nextPinned);
      setColumnVisibility(nextVisibility);

      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            columnOrder: nextOrder,
            pinnedColumns: nextPinned,
            columnVisibility: nextVisibility,
          }),
        );
      } catch {}

      const hiddenColumns = Object.entries(nextVisibility || {})
        .filter(([, visible]) => visible === false)
        .map(([colId]) => colId);

      try {
        await apiClient.put(
          `/table-prefs/${type}`,
          {
            columnOrder: nextOrder,
            pinnedColumns: nextPinned,
            hiddenColumns,
          },
          {
            skipGlobalLoader: true,
            silentError: true,
          },
        );
      } catch {}
    },
    [storageKey, type],
  );

  const togglePin = useCallback(
    (colId, side) => {
      const nextPinned = { ...pinned };
      if (!side) delete nextPinned[colId];
      else nextPinned[colId] = side;
      savePrefs(columnOrder, nextPinned, columnVisibility);
    },
    [pinned, columnOrder, columnVisibility, savePrefs],
  );

  const handleSortChange = (field, dir) => {
    setSortField(field);
    setSortDir(dir);
    setPage(1);
  };

  const handleSearchChange = useCallback((val) => {
    setSearch(val);
    setPage(1);
  }, []);

  const handleExportCsv = async () => {
    const { page: _p, limit: _l, ...filterParams } = queryParams;
    const filename = `${type}-${new Date().toISOString().slice(0, 10)}.csv`;

    try {
      const blob = await apiClient.get(`/reports/${type}`, {
        params: { ...filterParams, export: "csv" },
        responseType: "blob",
      });

      if (blob instanceof Blob && blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success("CSV exported successfully");
        return;
      }
      toast.error("No data returned for CSV export");
    } catch {
      // handled by apiClient interceptor
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportRows = async (rows) => {
    const importUrl = IMPORT_ENDPOINT_MAP[type];
    if (!importUrl) {
      toast.error(`Import is not configured for "${title}" yet`);
      return;
    }
    await apiClient.post(importUrl, { rows });
    toast.success(`Imported ${rows.length} rows`);
    refresh();
  };

  const currentPage = meta.page || page;

  const decoratedColumns = useMemo(() => {
    const srCol = {
      id: "srNo",
      header: "Sr. No.",
      meta: { pinned: pinned.srNo ?? null },
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {(currentPage - 1) * limit + row.index + 1}
        </span>
      ),
    };

    const rest = columns.map((c) => {
      const colId = c.accessorKey || c.id;
      return {
        ...c,
        id: colId,
        meta: { ...c.meta, pinned: pinned[colId] ?? c.meta?.pinned ?? null },
      };
    });

    return [srCol, ...rest];
  }, [columns, pinned, currentPage, limit]);

  const availableStages =
    type === "tailoring"
      ? TAILORING_STAGES
      : type === "alterations"
        ? ALTERATION_STAGES
        : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-semibold">{title}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Backend sorting • Drag columns to reorder • Hide/show &amp; pin
            saved automatically
          </p>
        </div>
        <div className="flex items-center gap-2 flex-nowrap shrink-0">
          <div className="w-40 shrink-0">
            <FormDatePicker
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setFromDate(nextFrom);
                if (toDate && nextFrom && toDate < nextFrom) {
                  setToDate(nextFrom);
                }
                setPage(1);
              }}
              placeholder="From date"
              className="w-full"
            />
          </div>

          <div className="w-40 shrink-0">
            <FormDatePicker
              value={toDate}
              min={fromDate || undefined}
              disabled={!fromDate}
              align="right"
              onChange={(e) => {
                const nextTo = e.target.value;
                if (fromDate && nextTo && nextTo < fromDate) {
                  setToDate(fromDate);
                } else {
                  setToDate(nextTo);
                }
                setPage(1);
              }}
              placeholder="To date"
              className="w-full"
            />
          </div>
        </div>
      </div>

      {availableStages.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveStage("");
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              !activeStage
                ? "bg-[#1b4332] text-white border-[#1b4332]"
                : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
            }`}
          >
            All Stages
          </button>
          {availableStages.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setActiveStage(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                activeStage === st
                  ? "bg-[#1b4332] text-white border-[#1b4332]"
                  : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[#2d6a4f]"
              }`}
            >
              {statusMeta(st).label}
            </button>
          ))}
        </div>
      )}

      <DataTable
        columns={decoratedColumns}
        data={data}
        loading={loading}
        onRefresh={refresh}
        onOpenImportExport={() => setIoOpen(true)}
        onRowClick={handleRowClick}
        renderRowActions={
          hasSlip || hasEdit
            ? (row) => (
                <div className="flex items-center gap-1.5">
                  {hasSlip && (
                    <button
                      type="button"
                      onClick={(e) => handlePrintSlip(row, e)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#1b4332]/10 hover:bg-[#1b4332] text-[#1b4332] dark:text-[#74c69d] hover:text-white transition cursor-pointer"
                      title="Print / Save Slip as PDF"
                    >
                      <Printer className="w-3.5 h-3.5" /> Slip
                    </button>
                  )}

                  {hasEdit && (
                    <button
                      type="button"
                      onClick={(e) => handleEditRow(row, e)}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[#1b4332] dark:hover:text-[#74c69d] hover:bg-[#1b4332]/10 transition cursor-pointer"
                      title="Edit Order & Stage"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            : undefined
        }
        search={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Search order, phone, barcode..."
        columnOrder={columnOrder}
        onColumnOrderChange={(o) => savePrefs(o, pinned, columnVisibility)}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={(v) => savePrefs(columnOrder, pinned, v)}
        pinnedColumns={pinned}
        onTogglePin={togglePin}
        sortField={sortField}
        sortDir={sortDir}
        onSortChange={handleSortChange}
        page={currentPage}
        limit={limit}
        total={meta.total || 0}
        totalPages={meta.totalPages}
        onPageChange={setPage}
        onLimitChange={(sz) => {
          setLimit(sz);
          setPage(1);
        }}
      />

      <ImportExportModal
        open={ioOpen}
        onClose={() => setIoOpen(false)}
        title={`${title} — Import / Export`}
        onExportCsv={handleExportCsv}
        onExportJson={handleExportJson}
        allowImport={Boolean(IMPORT_ENDPOINT_MAP[type])}
        onImportRows={handleImportRows}
      />

      <Drawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        title="Record Inspector"
        subtitle={
          detailLoading
            ? "Loading..."
            : selectedRow?.alteringNo ||
              selectedRow?.tailoringNo ||
              selectedRow?.orderId ||
              selectedRow?.gatePassNo ||
              ""
        }
      >
        {detailLoading ? (
          <RecordDetailsSkeleton />
        ) : (
          selectedRow && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-end gap-2">
                {type === "gate-passes" && (
                  <button
                    type="button"
                    onClick={() => setSlipOpen(true)}
                    className="btn-pine px-4 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" /> Generate Gate Pass Slip
                  </button>
                )}

                {type === "alterations" && (
                  <button
                    type="button"
                    onClick={() => setSlipOpen(true)}
                    className="btn-ghost px-4 py-2 text-xs inline-flex items-center gap-1.5 border border-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d]"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Altering Slip
                  </button>
                )}

                {type === "tailoring" && (
                  <button
                    type="button"
                    onClick={() => setSlipOpen(true)}
                    className="btn-ghost px-4 py-2 text-xs inline-flex items-center gap-1.5 border border-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d]"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Tailoring Slip
                  </button>
                )}

                {(type === "alterations" || type === "tailoring") && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedRow._id || selectedRow.id;
                      handleCloseDrawer();
                      navigate(
                        type === "alterations"
                          ? `/alteration/new?id=${id}`
                          : `/tailoring/new?id=${id}`,
                      );
                    }}
                    className="btn-pine px-4 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit Order &amp; Stage
                  </button>
                )}
              </div>

              <RecordDetailsView row={selectedRow} />
            </div>
          )
        )}
      </Drawer>

      {type === "gate-passes" && (
        <GatePassSlip
          row={selectedRow}
          open={slipOpen}
          onClose={() => setSlipOpen(false)}
        />
      )}

      {type === "alterations" && (
        <AlteringSlip
          row={selectedRow}
          open={slipOpen}
          onClose={() => setSlipOpen(false)}
        />
      )}

      {type === "tailoring" && (
        <TailoringSlip
          row={selectedRow}
          open={slipOpen}
          onClose={() => setSlipOpen(false)}
        />
      )}
    </div>
  );
}
