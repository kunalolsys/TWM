import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext, useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Search } from "lucide-react";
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

export function ReportPage({ type, title, columns, defaultStage }) {
  const paramsRoute = useParams();
  const navigate = useNavigate();
  const ctx = useOutletContext() || {};
  const stage = paramsRoute.stage || defaultStage || "";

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
    setPage(1);
  }, [type, stage]);

  const queryParams = useMemo(
    () => ({
      search,
      page,
      limit,
      sortField,
      sortDir,
      ...(stage ? { stage } : {}),
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    }),
    [search, page, limit, sortField, sortDir, stage, fromDate, toDate],
  );

  const { data, meta, loading, refresh } = useQueryResource(
    `/reports/${type}`,
    queryParams,
    [type, stage, ctx.branchTick],
  );

  const loadPrefs = useCallback(async () => {
    // 1. Instant local restore so refresh never flickers
    try {
      const localRaw = localStorage.getItem(storageKey);
      if (localRaw) {
        const local = JSON.parse(localRaw);
        if (Array.isArray(local.columnOrder)) setColumnOrder(local.columnOrder);
        if (local.columnVisibility) setColumnVisibility(local.columnVisibility);
        if (local.pinnedColumns) setPinned(local.pinnedColumns);
      }
    } catch {}

    // 2. Sync with backend /table-prefs/:type
    try {
      const pref = await apiClient.get(`/table-prefs/${type}`, {
        skipGlobalLoader: true,
        silentError: true,
      });
      const d = pref?.data || {};
      if (Array.isArray(d.columnOrder) && d.columnOrder.length)
        setColumnOrder(d.columnOrder);
      if (d.columnVisibility && typeof d.columnVisibility === "object")
        setColumnVisibility(d.columnVisibility);
      if (d.pinnedColumns && typeof d.pinnedColumns === "object")
        setPinned(d.pinnedColumns);
    } catch {}
  }, [type, storageKey]);

  useEffect(() => {
    loadPrefs();
  }, [loadPrefs]);

  const savePrefs = async (nextOrder, nextPinned, nextVisibility) => {
    setColumnOrder(nextOrder);
    setPinned(nextPinned);
    setColumnVisibility(nextVisibility);
    const payload = {
      columnOrder: nextOrder,
      pinnedColumns: nextPinned,
      columnVisibility: nextVisibility,
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {}
    try {
      await apiClient.put(`/table-prefs/${type}`, payload, {
        skipGlobalLoader: true,
        silentError: true,
      });
    } catch {}
  };

  const togglePin = (colId) => {
    const next = { ...pinned };
    if (next[colId]) delete next[colId];
    else next[colId] = "left";
    savePrefs(columnOrder, next, columnVisibility);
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
      columns.map((c) => ({
        ...c,
        id: c.accessorKey || c.id,
        meta: { pinned: pinned[c.accessorKey || c.id] },
      })),
    [columns, pinned],
  );

  const availableStages =
    type === "tailoring"
      ? TAILORING_STAGES
      : type === "alterations"
        ? ALTERATION_STAGES
        : [];

  const updateRowStage = async (row, nextStage) => {
    const ep =
      type === "tailoring"
        ? `/tailoring/${row._id}/stage`
        : `/alterations/${row._id}/stage`;
    try {
      await apiClient.patch(ep, { stage: nextStage });
      toast.success(`Moved to ${statusMeta(nextStage).label}`);
      setSelectedRow({ ...row, stage: nextStage });
      refresh();
    } catch {}
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-semibold">{title}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Backend sorting • Drag columns to reorder • Hide/show & pin saved
            automatically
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
            onClick={() =>
              navigate(
                type === "tailoring"
                  ? "/reports/tailoring"
                  : "/reports/alterations",
              )
            }
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              !stage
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
              onClick={() =>
                navigate(
                  type === "tailoring"
                    ? `/tailoring/queues/${st}`
                    : `/alteration/queues/${st}`,
                )
              }
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                stage === st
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

      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
        <span>Total records: {meta.total}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-ghost px-3 py-1.5 text-xs disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-2 py-1 font-semibold text-[var(--text-primary)]">
            Page {meta.page}
          </span>
          <button
            type="button"
            disabled={page * meta.limit >= meta.total}
            onClick={() => setPage((p) => p + 1)}
            className="btn-ghost px-3 py-1.5 text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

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
        subtitle={selectedRow?._id || selectedRow?.orderId || ""}
      >
        {selectedRow && (
          <div className="space-y-5">
            {availableStages.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Transition Workflow Stage
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableStages.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateRowStage(selectedRow, st)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        (selectedRow.stage || "booked") === st
                          ? "bg-[#1b4332] text-white border-[#1b4332]"
                          : "border-[var(--border-hairline)] hover:border-[#2d6a4f]"
                      }`}
                    >
                      {statusMeta(st).label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <pre className="text-xs rounded-xl bg-[var(--bg-subtle)] p-4 overflow-x-auto font-mono leading-relaxed">
              {JSON.stringify(selectedRow, null, 2)}
            </pre>
          </div>
        )}
      </Drawer>
    </div>
  );
}
