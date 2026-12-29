import { useEffect, useMemo, useState } from "react";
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

const schema = Yup.object({
  name: Yup.string().trim().required("Expense head name is required"),
  code: Yup.string().trim(),
});

export function ExpenseHeadsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/expense-heads", { silentError: true })
      .then((r) => setRows(Array.isArray(r?.data) ? r.data : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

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

  const openEdit = (row) => {
    setEditingRow(row);
    setDrawerOpen(true);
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
    [],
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
              Accounting ledgers for store petty cash & workshop payouts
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
        columns={columns}
        data={rows}
        loading={loading}
        onRefresh={load}
        page={1}
        limit={10}
        total={rows.length}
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
              disabled={formik.isSubmitting}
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
