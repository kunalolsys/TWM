import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { useAuth } from "../../auth/AuthContext";
import { DataTable } from "../../components/table/DataTable";
import { Drawer } from "../../components/ui/Drawer";
import { FormField, FormInput } from "../../components/form/FormKit";
import { PermissionMatrix } from "../../components/rbac/PermissionMatrix";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

const TABLE_PREF_KEY = "roles";
const PREF_STORAGE_KEY = `himaira_table_pref_${TABLE_PREF_KEY}`;

const roleSchema = Yup.object({
  name: Yup.string()
    .trim()
    .lowercase()
    .matches(/^[a-z0-9_-]+$/, "Use lowercase letters, numbers, _ or - only")
    .required("Role key is required"),
  label: Yup.string().trim().required("Role label is required"),
  description: Yup.string().trim().nullable(),
});

export function RolesPage() {
  const { can } = useAuth();
  const canCreate = can("roles", "create");
  const canUpdate = can("roles", "update");
  const canDelete = can("roles", "delete");

  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState({ modules: [], actions: [] });
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [columnOrder, setColumnOrder] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pinned, setPinned] = useState({ roleActions: "right" });

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, catalogRes] = await Promise.all([
        apiClient.get("/roles", {
          params: { page, limit },
          skipGlobalLoader: true,
        }),
        apiClient.get("/roles/modules", { skipGlobalLoader: true }),
      ]);
      const list = Array.isArray(rolesRes?.data) ? rolesRes.data : [];
      setRoles(list);
      setTotal(
        typeof rolesRes?.meta?.total === "number"
          ? rolesRes.meta.total
          : list.length,
      );
      if (catalogRes?.data) setCatalog(catalogRes.data);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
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
    fetchRoles();
    loadPrefs();
  }, [fetchRoles, loadPrefs]);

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
    validationSchema: roleSchema,
    initialValues: {
      name: editing?.name || "",
      label: editing?.label || "",
      description: editing?.description || "",
      permissions: Array.isArray(editing?.permissions)
        ? editing.permissions
        : [],
    },
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        if (editing) {
          await apiClient.patch(`/roles/${editing._id}`, values);
          toast.success("Role updated successfully");
        } else {
          await apiClient.post("/roles", values);
          toast.success("Role created successfully");
        }
        setDrawerOpen(false);
        setEditing(null);
        resetForm();
        fetchRoles();
      } catch {
        // handled by interceptor
      } finally {
        setSubmitting(false);
      }
    },
  });

  // Edit mode: GET by ID se fresh detail fetch karke form pre-fill karein
  const openEdit = async (row) => {
    const id = row?._id || row?.id;
    setEditing(row);
    setDrawerOpen(true);
    if (!id) return;

    setLoadingDetail(true);
    try {
      const res = await apiClient.get(`/roles/${id}`, {
        skipGlobalLoader: true,
      });
      const detail = res?.data?.data || res?.data;
      if (detail) {
        setEditing(detail);
      }
    } catch {
      toast.error("Failed to load role details");
    } finally {
      setLoadingDetail(false);
    }
  };

  const confirmDeleteRole = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/roles/${deleteTarget._id}`);
      toast.success(`Role "${deleteTarget.label}" deleted`);
      setDeleteTarget(null);
      fetchRoles();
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
        accessorKey: "label",
        header: "Role",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-xs">{row.original.label}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {row.original.name}
            </div>
          </div>
        ),
      },
      { accessorKey: "description", header: "Description" },
      {
        accessorKey: "permissions",
        header: "Modules Configured",
        cell: ({ getValue }) => {
          const arr = getValue();
          if (!Array.isArray(arr) || !arr.length) return "—";
          return `${arr.length} modules`;
        },
      },
      {
        accessorKey: "isSystem",
        header: "Type",
        cell: ({ getValue }) => (
          <span
            className={`apex-pill ${
              getValue()
                ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
            }`}
          >
            {getValue() ? "System" : "Custom"}
          </span>
        ),
      },
      ...(canUpdate || canDelete
        ? [
            {
              id: "roleActions",
              header: "Actions",
              meta: { pinned: "right" },
              cell: ({ row }) => (
                <div className="flex items-center gap-1.5">
                  {canUpdate && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(row.original);
                      }}
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)]"
                      title="Edit role"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && !row.original.isSystem && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (row.original.isSystem) {
                          return toast.error("System role cannot be deleted");
                        }
                        setDeleteTarget(row.original);
                      }}
                      className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600"
                      title="Delete role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ),
            },
          ]
        : []),
    ],
    [canUpdate, canDelete, page, limit],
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-semibold">
            Roles &amp; Permissions
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Configure module-wise CRUD, Import &amp; Export permissions
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
            className="btn-pine px-4 py-2 rounded-full text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Create Role
          </button>
        )}
      </div>

      <DataTable
        columns={decoratedColumns}
        data={roles}
        loading={loading}
        onRefresh={fetchRoles}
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
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        widthClass="max-w-4xl"
        closeOnOverlayClick={false}
        icon={Shield}
        title={editing ? `Edit Role — ${editing.label}` : "Create Role"}
        subtitle="Set module-wise Read, Create, Update, Delete, Import & Export rights"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setEditing(null);
              }}
              className="btn-ghost px-4 py-2 rounded-xl text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="role-form"
              disabled={formik.isSubmitting || loadingDetail}
              className="btn-pine px-5 py-2 rounded-xl text-xs"
            >
              {formik.isSubmitting
                ? "Saving..."
                : editing
                  ? "Update Role"
                  : "Create Role"}
            </button>
          </>
        }
      >
        <form
          id="role-form"
          onSubmit={formik.handleSubmit}
          className="space-y-5"
        >
          {loadingDetail ? (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse sm:col-span-2" />
              </div>
              <div className="h-64 rounded-2xl bg-[var(--bg-subtle)] animate-pulse" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Role Label"
                  required
                  error={formik.touched.label && formik.errors.label}
                >
                  <FormInput
                    name="label"
                    value={formik.values.label}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Branch Admin"
                  />
                </FormField>

                <FormField
                  label="Role Key (slug)"
                  required
                  error={formik.touched.name && formik.errors.name}
                >
                  <FormInput
                    name="name"
                    disabled={!!editing?.isSystem}
                    value={formik.values.name}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="branch_admin"
                  />
                </FormField>

                <FormField label="Description" className="sm:col-span-2">
                  <FormInput
                    name="description"
                    value={formik.values.description}
                    onChange={formik.handleChange}
                    placeholder="Optional description of this role's responsibilities"
                  />
                </FormField>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Permission Matrix
                </h3>
                <PermissionMatrix
                  mode="role"
                  modules={catalog.modules}
                  actions={catalog.actions}
                  value={formik.values.permissions}
                  onChange={(next) => formik.setFieldValue("permissions", next)}
                  disabled={editing?.name === "superadmin"}
                />
              </div>
            </>
          )}
        </form>
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDeleteRole}
        loading={deleting}
        title="Delete Role?"
        description={
          <>
            Are you sure you want to delete role{" "}
            <strong className="text-[var(--text-primary)]">
              {deleteTarget?.label}
            </strong>
            ? Users assigned to this role may lose access to its configured
            permissions.
          </>
        }
        confirmText="Yes, Delete Role"
      />
    </div>
  );
}
