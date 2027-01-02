import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Tags, Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormField,
  FormInput,
  FormSelect,
  FormSection,
} from "../../components/form/FormKit";
import { DataTable } from "../../components/table/DataTable";
import { Drawer } from "../../components/ui/Drawer";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

const TABLE_PREF_KEY = "terms";
const PREF_STORAGE_KEY = `himaira_table_pref_${TABLE_PREF_KEY}`;

const schema = Yup.object({
  kind: Yup.string().required("Category kind is required"),
  name: Yup.string().trim().required("Term name is required"),
  relations: Yup.string().trim(),
});

const KIND_OPTIONS = [
  { value: "item", label: "Garment / Item" },
  { value: "send_to", label: "Send-To Destination" },
  { value: "gate_pass_item", label: "Gate Pass Article" },
];

export function TermsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterKind, setFilterKind] = useState("all");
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
      .get("/terms", {
        params: {
          page,
          limit,
          ...(filterKind !== "all" ? { kind: filterKind } : {}),
        },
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
  }, [page, limit, filterKind]);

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
      kind: editingRow?.kind || "item",
      name: editingRow?.name || "",
      relations: editingRow?.relations || "",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        if (editingRow?._id) {
          await apiClient.patch(`/terms/${editingRow._id}`, values);
          toast.success("Term updated");
        } else {
          await apiClient.post("/terms", values);
          toast.success("Master term saved");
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

  const visible =
    filterKind === "all" ? rows : rows.filter((r) => r.kind === filterKind);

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
      const res = await apiClient.get(`/terms/${id}`, {
        skipGlobalLoader: true,
      });
      const detail = res?.data?.data || res?.data;
      if (detail) {
        setEditingRow(detail);
        formik.setValues({
          kind: detail.kind || "item",
          name: detail.name || "",
          relations: detail.relations || "",
        });
      }
    } catch {
      toast.error("Failed to load term details");
    } finally {
      setLoadingDetail(false);
    }
  };

  const confirmDeleteTerm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/terms/${deleteTarget._id}`);
      toast.success(`Term "${deleteTarget.name}" deleted`);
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
        header: "Name",
        cell: ({ getValue }) => (
          <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
            {getValue()}
          </span>
        ),
      },
      {
        accessorKey: "kind",
        header: "Category Kind",
        cell: ({ getValue }) => (
          <span className="apex-pill bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            {getValue()}
          </span>
        ),
      },
      {
        accessorKey: "relations",
        header: "Relations / Notes",
        cell: ({ getValue }) => getValue() || "—",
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
              title="View term"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
              title="Edit term"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(row.original)}
              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-500"
              title="Delete term"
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
          <div className="w-10 h-10 rounded-xl bg-[#eef6f2] text-[#1b4332] grid place-items-center">
            <Tags className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              Terms &amp; Item Master
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Garment types, send-to destinations &amp; gate-pass items
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[var(--bg-subtle)] p-1 rounded-xl text-xs">
            {["all", "item", "send_to", "gate_pass_item"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setFilterKind(k);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-semibold capitalize ${
                  filterKind === k
                    ? "bg-[var(--bg-surface)] text-[#1b4332] dark:text-[#52b788]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {k.replace(/_/g, " ")}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="btn-pine px-4 py-2 text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Term
          </button>
        </div>
      </div>

      <DataTable
        columns={decoratedColumns}
        data={visible}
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
        title={editingRow ? "Edit Master Term" : "Create Master Term"}
        subtitle={
          editingRow
            ? editingRow._id
            : "Add garment, destination, or gate-pass item"
        }
        icon={Tags}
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
              form="term-form"
              disabled={formik.isSubmitting || loadingDetail}
              className="btn-pine px-5 py-2 text-xs"
            >
              {formik.isSubmitting
                ? "Saving..."
                : editingRow
                  ? "Update Term"
                  : "Save Term"}
            </button>
          </div>
        }
      >
        <form
          id="term-form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="space-y-5"
        >
          <FormSection title="Term Details">
            {loadingDetail ? (
              <div className="space-y-3 py-2">
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              </div>
            ) : (
              <>
                <FormField
                  label="Category Kind"
                  required
                  error={formik.touched.kind && formik.errors.kind}
                >
                  <FormSelect
                    name="kind"
                    value={formik.values.kind}
                    onChange={formik.handleChange}
                    options={KIND_OPTIONS}
                    searchable={true}
                  />
                </FormField>
                <FormField
                  label="Name"
                  required
                  error={formik.touched.name && formik.errors.name}
                >
                  <FormInput
                    name="name"
                    value={formik.values.name}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="SHERWANI / WORKSHOP-A"
                  />
                </FormField>
                <FormField label="Relations / Notes">
                  <FormInput
                    name="relations"
                    value={formik.values.relations}
                    onChange={formik.handleChange}
                    placeholder="Optional tag or link"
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
        onConfirm={confirmDeleteTerm}
        loading={deleting}
        title="Delete Term?"
        description={
          <>
            Are you sure you want to delete term{" "}
            <strong className="text-[var(--text-primary)]">
              {deleteTarget?.name}
            </strong>
            ? This action cannot be undone.
          </>
        }
        confirmText="Yes, Delete Term"
      />
    </div>
  );
}
