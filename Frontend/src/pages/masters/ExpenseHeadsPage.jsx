import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Wallet, Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormField,
  FormInput,
  FormSection,
} from "../../components/form/FormKit";
import { DataTable } from "../../components/table/DataTable";
import { Drawer } from "../../components/ui/Drawer";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

const TABLE_PREF_KEY = "expense-heads";
const PREF_STORAGE_KEY = `himaira_table_pref_${TABLE_PREF_KEY}`;

const schema = Yup.object({
  name: Yup.string().trim().required("Expense head name is required"),
  code: Yup.string().trim(),
});

export function ExpenseHeadsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [columnOrder, setColumnOrder] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pinned, setPinned] = useState({ actions: "right" });

  const load = useCallback(() => {
    setLoading(true);
    apiClient
      .get("/expense-heads", {
        params: { page, limit },
        silentError: true,
      })
      .then((r) => {
        const list = Array.isArray(r?.data) ? r.data : [];
        setRows(list);
        setTotal(
          typeof r?.meta?.total === "number" ? r.meta.total : list.length,
        );
      })
      .catch(() => {
        setRows([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [page, limit]);

  const loadPrefs = useCallback(async () => {
    try {
      const localRaw = localStorage.getItem(PREF_STORAGE_KEY);
      if (localRaw) {
        const local = JSON.parse(localRaw);
        if (Array.isArray(local.columnOrder)) setColumnOrder(local.columnOrder);
        if (local.columnVisibility) setColumnVisibility(local.columnVisibility);
        if (local.pinnedColumns) setPinned(local.pinnedColumns);
      }
    } catch {}
    try {
      const pref = await apiClient.get(`/table-prefs/${TABLE_PREF_KEY}`, {
        skipGlobalLoader: true,
        silentError: true,
      });
      const d = pref?.data || {};
      if (Array.isArray(d.columnOrder) && d.columnOrder.length)
        setColumnOrder(d.columnOrder);
      if (Array.isArray(d.hiddenColumns)) {
        const vis = {};
        d.hiddenColumns.forEach((colId) => {
          vis[colId] = false;
        });
        setColumnVisibility(vis);
      }
      if (d.pinnedColumns && typeof d.pinnedColumns === "object")
        setPinned(d.pinnedColumns);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    loadPrefs();
  }, [load, loadPrefs]);

  const savePrefs = useCallback(
    async (nextOrder, nextPinned, nextVisibility) => {
      setColumnOrder(nextOrder);
      setPinned(nextPinned);
      setColumnVisibility(nextVisibility);
      try {
        localStorage.setItem(
          PREF_STORAGE_KEY,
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
          `/table-prefs/${TABLE_PREF_KEY}`,
          {
            columnOrder: nextOrder,
            pinnedColumns: nextPinned,
            hiddenColumns,
          },
          { skipGlobalLoader: true, silentError: true },
        );
      } catch {}
    },
    [],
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

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: editingRow?.name || "",
      code: editingRow?.code || "",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        if (editingRow?._id) {
          await apiClient.patch(`/expense-heads/${editingRow._id}`, values);
          toast.success("Expense head updated");
        } else {
          await apiClient.post("/expense-heads", values);
          toast.success("Expense head created");
        }
        resetForm();
        setEditingRow(null);
        setDrawerOpen(false);
        load();
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
  });

  const openCreate = () => {
    setEditingRow(null);
    formik.resetForm();
    setDrawerOpen(true);
  };

  // Edit mode: GET by ID se fresh detail fetch karke form pre-fill karein
  const openEdit = async (row) => {
    const id = row?._id || row?.id;
    setEditingRow(row);
    setDrawerOpen(true);
    if (!id) return;

    setLoadingDetail(true);
    try {
      const res = await apiClient.get(`/expense-heads/${id}`, {
        skipGlobalLoader: true,
      });
      const detail = res?.data?.data || res?.data;
      if (detail) {
        setEditingRow(detail);
        formik.setValues({
          name: detail.name || "",
          code: detail.code || "",
        });
      }
    } catch {
      toast.error("Failed to load expense head details");
    } finally {
      setLoadingDetail(false);
    }
  };

  const confirmDeleteExpenseHead = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/expense-heads/${deleteTarget._id}`);
      toast.success(`Expense head "${deleteTarget.name}" removed`);
      setDeleteTarget(null);
      load();
    } catch {
      // handled by interceptor
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        id: "srNo",
        header: "Sr. No.",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {(page - 1) * limit + row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: "Expense Head Name",
        cell: ({ getValue }) => (
          <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
            {getValue()}
          </span>
        ),
      },
      {
        accessorKey: "code",
        header: "Ledger Code",
        cell: ({ getValue }) => (
          <span className="font-mono text-xs">{getValue() || "—"}</span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        meta: { pinned: "right" },
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[#1b4332] dark:hover:text-[#52b788]"
              title="View expense head"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
              title="Edit expense head"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(row.original)}
              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-500"
              title="Delete expense head"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [page, limit],
  );

  const decoratedColumns = useMemo(
    () =>
      columns.map((c) => {
        const colId = c.accessorKey || c.id;
        return {
          ...c,
          id: colId,
          meta: { ...c.meta, pinned: pinned[colId] ?? c.meta?.pinned ?? null },
        };
      }),
    [columns, pinned],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#fdf4ed] text-[#b45309] grid place-items-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              Expense Head List
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Accounting ledgers for store petty cash &amp; workshop payouts
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-pine px-4 py-2.5 text-xs"
        >
          <Plus className="w-3.5 h-3.5" /> Add Expense Head
        </button>
      </div>

      <DataTable
        columns={decoratedColumns}
        data={rows}
        loading={loading}
        onRefresh={load}
        page={page}
        limit={limit}
        total={total}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        columnOrder={columnOrder}
        onColumnOrderChange={(o) => savePrefs(o, pinned, columnVisibility)}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={(v) => savePrefs(columnOrder, pinned, v)}
        pinnedColumns={pinned}
        onTogglePin={togglePin}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRow ? "Edit Expense Head" : "Add Expense Head"}
        subtitle={editingRow ? editingRow._id : "Create accounting ledger head"}
        icon={Wallet}
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn-ghost px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="expense-form"
              disabled={formik.isSubmitting || loadingDetail}
              className="btn-pine px-5 py-2 text-xs"
            >
              {formik.isSubmitting
                ? "Saving..."
                : editingRow
                  ? "Update Head"
                  : "Save Head"}
            </button>
          </div>
        }
      >
        <form
          id="expense-form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="space-y-5"
        >
          <FormSection title="Ledger Details">
            {loadingDetail ? (
              <div className="space-y-3 py-2">
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              </div>
            ) : (
              <>
                <FormField
                  label="Expense Head Name"
                  required
                  error={formik.touched.name && formik.errors.name}
                >
                  <FormInput
                    name="name"
                    value={formik.values.name}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Workshop Thread & Trims"
                  />
                </FormField>
                <FormField label="Ledger Code">
                  <FormInput
                    name="code"
                    value={formik.values.code}
                    onChange={formik.handleChange}
                    placeholder="EXP-104"
                  />
                </FormField>
              </>
            )}
          </FormSection>
        </form>
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDeleteExpenseHead}
        loading={deleting}
        title="Delete Expense Head?"
        description={
          <>
            Are you sure you want to delete expense head{" "}
            <strong className="text-[var(--text-primary)]">
              {deleteTarget?.name}
            </strong>
            ? This action cannot be undone.
          </>
        }
        confirmText="Yes, Delete Head"
      />
    </div>
  );
}
