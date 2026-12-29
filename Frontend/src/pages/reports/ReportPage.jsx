import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Search, Pencil } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { useQueryResource } from "../../hooks/useQueryResource";
import { DataTable } from "../../components/table/DataTable";
import { FormDatePicker, FormInput } from "../../components/form/FormKit";
import { Drawer } from "../../components/ui/Drawer";
import { ImportExportModal } from "../../components/ui/ImportExportModal";
import { downloadRowsAsCsv, statusMeta } from "../../utils/formatters";

const TAILORING_STAGES = [
  "booked",
  "sent_to_tailor",
  "received_from_tailor",
  "trial",
  "delivery",
  "delivered",
];
const ALTERATION_STAGES = ["booked", "altered", "delivery", "delivered"];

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

function RecordDetailsView({ row }) {
  const skipKeys = new Set([
    "_id",
    "id",
    "__v",
    "customer",
    "items",
    "dates",
    "meta",
  ]);
  const entries = Object.entries(row || {}).filter(
    ([k, v]) => !skipKeys.has(k) && (typeof v !== "object" || v === null),
  );

  const customer =
    row?.customer && typeof row.customer === "object" ? row.customer : null;
  const items = Array.isArray(row?.items) ? row.items : [];
  const dates =
    row?.dates && typeof row.dates === "object"
      ? Object.entries(row.dates).filter(([, v]) => Boolean(v))
      : [];

  return (
    <div className="space-y-4">
      {/* Main Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entries.map(([key, val]) => (
          <div
            key={key}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3"
          >
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              {formatLabel(key)}
            </div>
            <div className="mt-1 text-sm font-medium break-words">
              {key === "stage" || key === "status" ? (
                <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1b4332]/10 text-[#1b4332]">
                  {statusMeta(String(val)).label}
                </span>
              ) : (
                formatValue(key, val)
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Customer Details */}
      {customer && Object.values(customer).some(Boolean) && (
        <div className="rounded-xl border border-[var(--border-hairline)] p-3.5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Customer Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            {Object.entries(customer).map(([k, v]) =>
              v ? (
                <div key={k}>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {formatLabel(k)}:{" "}
                  </span>
                  <span className="font-medium">{String(v)}</span>
                </div>
              ) : null,
            )}
          </div>
        </div>
      )}

      {/* Items Table */}
      {items.length > 0 && (
        <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
          <div className="px-3.5 py-2.5 bg-[var(--bg-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Items ({items.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2">Barcode</th>
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">Tailor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-mono">{it.barcode || "—"}</td>
                    <td className="px-3 py-2 font-medium">
                      {it.itemName || "—"}
                    </td>
                    <td className="px-3 py-2">
                      {it.itemDesc || it.remark || "—"}
                    </td>
                    <td className="px-3 py-2">{it.qty || it.quantity || 1}</td>
                    <td className="px-3 py-2">{it.tailorName || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Timeline / Dates */}
      {dates.length > 0 && (
        <div className="rounded-xl border border-[var(--border-hairline)] p-3.5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Timeline Dates
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {dates.map(([k, v]) => (
              <div key={k}>
                <span className="text-[var(--text-secondary)]">
                  {formatLabel(k)}:{" "}
                </span>
                <span className="font-medium">{formatValue(k, v)}</span>
              </div>
            ))}
          </div>
        </div>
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
  const [selectedRow, setSelectedRow] = useState(null);
  const [ioOpen, setIoOpen] = useState(false);

  const storageKey = `himaira_table_pref_${type}`;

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

  const loadPrefs = useCallback(async () => {
    // 1. Instant local restore so refresh never flickers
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

    // 2. Sync with backend /table-prefs/:type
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

  const savePrefs = async (nextOrder, nextPinned, nextVisibility) => {
    setColumnOrder(nextOrder);
    setPinned(nextPinned);
    setColumnVisibility(nextVisibility);

    // Save full state locally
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

    // Backend schema expects hiddenColumns array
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
  };

  const togglePin = (colId, side) => {
    const nextPinned = { ...pinned };
    if (!side) delete nextPinned[colId];
    else nextPinned[colId] = side;
    savePrefs(columnOrder, nextPinned, columnVisibility);
  };

  const handleSortChange = (field, dir) => {
    setSortField(field);
    setSortDir(dir);
    setPage(1);
  };

  const handleExportCsv = async () => {
    try {
      const blob = await apiClient.get(`/reports/${type}`, {
        params: { ...queryParams, export: "csv" },
        responseType: "blob",
        silentError: true,
      });
      if (blob instanceof Blob && blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${type}-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        return;
      }
      downloadRowsAsCsv(`${type}.csv`, data);
    } catch {
      downloadRowsAsCsv(`${type}.csv`, data);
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
    await apiClient.post("/reports/compare-bills/import", { rows });
    toast.success(`Imported ${rows.length} rows`);
    refresh();
  };

  const decoratedColumns = useMemo(
    () =>
      columns.map((c) => {
        const colId = c.accessorKey || c.id;
        return {
          ...c,
          id: colId,
          meta: { pinned: pinned[colId] || null },
        };
      }),
    [columns, pinned],
  );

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
        <div className="flex flex-wrap items-center gap-2">
          <FormDatePicker
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            placeholder="From date"
            className="w-40"
          />
          <FormDatePicker
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            placeholder="To date"
            className="w-40"
          />
          <FormInput
            icon={Search}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order, phone..."
            className="w-56"
          />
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
        onRowClick={setSelectedRow}
        columnOrder={columnOrder}
        onColumnOrderChange={(o) => savePrefs(o, pinned, columnVisibility)}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={(v) => savePrefs(columnOrder, pinned, v)}
        pinnedColumns={pinned}
        onTogglePin={togglePin}
        sortField={sortField}
        sortDir={sortDir}
        onSortChange={handleSortChange}
        page={meta.page || page}
        limit={limit}
        total={meta.total || 0}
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
        allowImport
        onImportRows={handleImportRows}
      />

      <Drawer
        open={!!selectedRow}
        onClose={() => setSelectedRow(null)}
        title="Record Inspector"
        subtitle={
          selectedRow?.alteringNo ||
          selectedRow?.tailoringNo ||
          selectedRow?.orderId ||
          selectedRow?.gatePassNo ||
          ""
        }
      >
        {selectedRow && (
          <div className="space-y-4">
            {(type === "alterations" || type === "tailoring") && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedRow._id || selectedRow.id;
                    setSelectedRow(null);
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
              </div>
            )}

            <RecordDetailsView row={selectedRow} />
          </div>
        )}
      </Drawer>
    </div>
  );
}
