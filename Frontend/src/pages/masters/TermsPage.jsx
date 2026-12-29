import { useEffect, useMemo, useState } from "react";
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

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/terms", { silentError: true })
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

  const openEdit = (row) => {
    setEditingRow(row);
    setDrawerOpen(true);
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
    [],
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
              Terms & Item Master
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Garment types, send-to destinations & gate-pass items
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[var(--bg-subtle)] p-1 rounded-xl text-xs">
            {["all", "item", "send_to", "gate_pass_item"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKind(k)}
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
        columns={columns}
        data={visible}
        loading={loading}
        onRefresh={load}
        page={1}
        limit={10}
        total={visible.length}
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
              disabled={formik.isSubmitting}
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
