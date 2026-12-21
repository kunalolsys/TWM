import { useCallback, useEffect, useState } from "react";
import { apiClient } from "../../api/apiClient";
import { useQueryResource } from "../../hooks/useQueryResource";
import { DataTable } from "../../components/table/DataTable";
import { FormInput } from "../../components/form/FormKit";

export function ReportPage({ type, title, columns, extraParams = {} }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [columnOrder, setColumnOrder] = useState([]);
  const [pinned, setPinned] = useState({});

  const params = { search, page, limit: 25, ...extraParams };
  const { data, meta, loading, refresh } = useQueryResource(`/reports/${type}`, params, [type, JSON.stringify(extraParams)]);

  const loadPrefs = useCallback(async () => {
    const pref = await apiClient.get(`/table-prefs/${type}`, { skipGlobalLoader: true, silentError: true });
    setColumnOrder(pref.data?.columnOrder || []);
    setPinned(pref.data?.pinnedColumns || {});
  }, [type]);

  useEffect(() => { loadPrefs(); }, [loadPrefs]);

  const savePrefs = async (nextOrder, nextPinned) => {
    setColumnOrder(nextOrder);
    setPinned(nextPinned);
    await apiClient.put(`/table-prefs/${type}`, { columnOrder: nextOrder, pinnedColumns: nextPinned }, { skipGlobalLoader: true });
  };

  const togglePin = (colId) => {
    const nextPinned = { ...pinned };
    if (nextPinned[colId]) delete nextPinned[colId];
    else nextPinned[colId] = "left";
    savePrefs(columnOrder, nextPinned);
  };

  const decoratedColumns = columns.map((c) => ({
    ...c,
    id: c.accessorKey || c.id,
    meta: { pinned: pinned[c.accessorKey || c.id] },
  }));

  const exportCsv = () =>
    window.open(`${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/reports/${type}?export=csv`, "_blank");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{title}</h1>
        <div className="w-72">
          <FormInput
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order, phone, invoice..."
          />
        </div>
      </div>

      <DataTable
        columns={decoratedColumns}
        data={data}
        loading={loading}
        onRefresh={refresh}
        onExportCsv={exportCsv}
        columnOrder={columnOrder}
        onColumnOrderChange={(nextOrder) => savePrefs(nextOrder, pinned)}
        onTogglePin={togglePin}
      />

      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
        <span>Total records: {meta.total}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] disabled:opacity-40"
          >
            Prev
          </button>
          <span className="px-2 py-1">Page {meta.page}</span>
          <button
            type="button"
            disabled={page * meta.limit >= meta.total}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
