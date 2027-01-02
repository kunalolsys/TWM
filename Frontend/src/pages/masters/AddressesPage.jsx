import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Building2, Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormField,
  FormInput,
  FormPhoneInput,
  FormSection,
  FormTextarea,
  FormToggle,
} from "../../components/form/FormKit";
import { DataTable } from "../../components/table/DataTable";
import { Drawer } from "../../components/ui/Drawer";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

const TABLE_PREF_KEY = "locations";
const PREF_STORAGE_KEY = `himaira_table_pref_${TABLE_PREF_KEY}`;

const schema = Yup.object({
  name: Yup.string().trim().required("Branch name is required"),
  code: Yup.string().trim(),
  phone: Yup.string()
    .trim()
    .matches(/^$|^[0-9]{10}$/, "Enter a valid 10-digit phone number"),
  email: Yup.string().trim().email("Enter a valid email"),
  gstin: Yup.string().trim(),
  cinNo: Yup.string().trim(),
  serialNo: Yup.string().trim(),
  relations: Yup.string().trim(),
  sortOrder: Yup.number(),
  addressHtml: Yup.string().trim(),
});

export function AddressesPage() {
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
      .get("/locations", {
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
      phone: editingRow?.phone || "",
      email: editingRow?.email || "",
      gstin: editingRow?.gstin || "",
      cinNo: editingRow?.cinNo || "",
      serialNo: editingRow?.serialNo || "",
      relations: editingRow?.relations || "",
      sortOrder: editingRow?.sortOrder ?? 0,
      isActive: editingRow?.isActive ?? true,
      addressHtml: editingRow?.addressHtml || "",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        const payload = { ...values, sortOrder: Number(values.sortOrder || 0) };
        if (editingRow?._id) {
          await apiClient.patch(`/locations/${editingRow._id}`, payload);
          toast.success("Branch location updated");
        } else {
          await apiClient.post("/locations", payload);
          toast.success("Branch location created");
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
      const res = await apiClient.get(`/locations/${id}`, {
        skipGlobalLoader: true,
      });
      const detail = res?.data?.data || res?.data;
      if (detail) {
        setEditingRow(detail);
        formik.setValues({
          name: detail.name || "",
          code: detail.code || "",
          phone: detail.phone || "",
          email: detail.email || "",
          gstin: detail.gstin || "",
          cinNo: detail.cinNo || "",
          serialNo: detail.serialNo || "",
          relations: detail.relations || "",
          sortOrder: detail.sortOrder ?? 0,
          isActive: detail.isActive ?? true,
          addressHtml: detail.addressHtml || "",
        });
      }
    } catch {
      toast.error("Failed to load location details");
    } finally {
      setLoadingDetail(false);
    }
  };

  const confirmDeleteLocation = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/locations/${deleteTarget._id}`);
      toast.success(`Location "${deleteTarget.name}" deleted`);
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
        header: "Branch Name",
        cell: ({ getValue }) => (
          <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
            {getValue()}
          </span>
        ),
      },
      {
        accessorKey: "code",
        header: "Code",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "gstin",
        header: "GSTIN",
        cell: ({ getValue }) => (
          <span className="font-mono text-xs">{getValue() || "—"}</span>
        ),
      },
      {
        accessorKey: "cinNo",
        header: "CIN No",
        cell: ({ getValue }) => (
          <span className="font-mono text-xs">{getValue() || "—"}</span>
        ),
      },
      {
        accessorKey: "serialNo",
        header: "Serial No",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "isActive",
        header: "Active",
        cell: ({ getValue }) => (getValue() === false ? "No" : "Yes"),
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
              title="View location"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
              title="Edit location"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(row.original)}
              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-500"
              title="Delete location"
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
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              Master Location
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete Location model schema synced
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-pine px-4 py-2.5 text-xs"
        >
          <Plus className="w-3.5 h-3.5" /> Add Location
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
        title={editingRow ? "Edit Location" : "Create Location"}
        subtitle={editingRow ? editingRow._id : "Add branch or warehouse"}
        icon={Building2}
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
              form="location-form"
              disabled={formik.isSubmitting || loadingDetail}
              className="btn-pine px-5 py-2 text-xs"
            >
              {formik.isSubmitting
                ? "Saving..."
                : editingRow
                  ? "Update Location"
                  : "Save Location"}
            </button>
          </div>
        }
      >
        <form
          id="location-form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="space-y-6"
        >
          {loadingDetail ? (
            <div className="space-y-4 py-2">
              <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-9 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              </div>
              <div className="h-20 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
            </div>
          ) : (
            <>
              <FormSection title="Branch Identity">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    label="Branch Name"
                    required
                    error={formik.touched.name && formik.errors.name}
                  >
                    <FormInput
                      name="name"
                      value={formik.values.name}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                    />
                  </FormField>
                  <FormField label="Code">
                    <FormInput
                      name="code"
                      value={formik.values.code}
                      onChange={formik.handleChange}
                    />
                  </FormField>
                  <FormField
                    label="Phone"
                    error={formik.touched.phone && formik.errors.phone}
                  >
                    <FormPhoneInput
                      name="phone"
                      value={formik.values.phone}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                    />
                  </FormField>
                  <FormField
                    label="Email"
                    error={formik.touched.email && formik.errors.email}
                  >
                    <FormInput
                      type="email"
                      name="email"
                      value={formik.values.email}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                    />
                  </FormField>
                  <FormField label="GSTIN">
                    <FormInput
                      name="gstin"
                      value={formik.values.gstin}
                      onChange={formik.handleChange}
                    />
                  </FormField>
                  <FormField label="CIN No">
                    <FormInput
                      name="cinNo"
                      value={formik.values.cinNo}
                      onChange={formik.handleChange}
                    />
                  </FormField>
                  <FormField label="Serial No">
                    <FormInput
                      name="serialNo"
                      value={formik.values.serialNo}
                      onChange={formik.handleChange}
                    />
                  </FormField>
                  <FormField label="Sort Order">
                    <FormInput
                      type="number"
                      name="sortOrder"
                      value={formik.values.sortOrder}
                      onChange={formik.handleChange}
                    />
                  </FormField>
                </div>
                <FormField label="Relations">
                  <FormInput
                    name="relations"
                    value={formik.values.relations}
                    onChange={formik.handleChange}
                  />
                </FormField>
                <FormToggle
                  checked={formik.values.isActive}
                  onChange={(val) => formik.setFieldValue("isActive", val)}
                  label="Location Active"
                />
              </FormSection>

              <FormSection title="Address">
                <FormField label="Address HTML / Text">
                  <FormTextarea
                    rows={3}
                    name="addressHtml"
                    value={formik.values.addressHtml}
                    onChange={formik.handleChange}
                  />
                </FormField>
              </FormSection>
            </>
          )}
        </form>
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDeleteLocation}
        loading={deleting}
        title="Delete Location?"
        description={
          <>
            Are you sure you want to delete location{" "}
            <strong className="text-[var(--text-primary)]">
              {deleteTarget?.name}
            </strong>
            ? This action cannot be undone.
          </>
        }
        confirmText="Yes, Delete Location"
      />
    </div>
  );
}
