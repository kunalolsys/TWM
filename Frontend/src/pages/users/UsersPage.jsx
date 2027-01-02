import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import {
  Plus,
  Upload,
  Download,
  User as UserIcon,
  Pencil,
  Trash2,
  Shield,
  ShieldCheck,
  KeyRound,
  BadgeInfo,
} from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { useAuth } from "../../auth/AuthContext";
import { DataTable } from "../../components/table/DataTable";
import { Drawer } from "../../components/ui/Drawer";
import {
  FormField,
  FormInput,
  FormSelect,
  FormMultiSelect,
} from "../../components/form/FormKit";
import { PasswordStrengthMeter } from "../../components/form/PasswordStrengthMeter";
import { PermissionMatrix } from "../../components/rbac/PermissionMatrix";
import { downloadBackendFile } from "../../utils/downloadFile";
import { resolveAssetUrl, shortDate } from "../../utils/formatters";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

const TABLE_PREF_KEY = "users";
const PREF_STORAGE_KEY = `himaira_table_pref_${TABLE_PREF_KEY}`;

const getUserSchema = (isEdit) =>
  Yup.object({
    username: Yup.string().trim().required("Username is required"),
    email: Yup.string().email("Invalid email").required("Email is required"),
    mobile: Yup.string()
      .matches(/^\d{10}$/, "Enter valid 10-digit mobile")
      .nullable(),
    employeeCode: Yup.string().trim().nullable(),
    accountantLevel: Yup.string().trim().nullable(),
    role: Yup.string().required("Role is required"),
    status: Yup.string().oneOf(["Active", "Blocked"]).required(),
    locations: Yup.array().of(Yup.string()),
    headUserId: Yup.string().nullable(),
    password: isEdit
      ? Yup.string()
          .trim()
          .test(
            "strong-optional-password",
            "Password must be 8+ chars with uppercase, lowercase, number & special char",
            (val) => {
              if (!val) return true; // Edit mein blank allowed hai
              return (
                val.length >= 8 &&
                /[A-Z]/.test(val) &&
                /[a-z]/.test(val) &&
                /\d/.test(val) &&
                /[^A-Za-z0-9]/.test(val)
              );
            },
          )
      : Yup.string()
          .trim()
          .required("Password is required")
          .min(8, "At least 8 characters")
          .matches(/[A-Z]/, "Add an uppercase letter")
          .matches(/[a-z]/, "Add a lowercase letter")
          .matches(/\d/, "Add a number")
          .matches(/[^A-Za-z0-9]/, "Add a special character"),
  });

function LocationsCell({ value }) {
  const triggerRef = useRef(null);
  const [pos, setPos] = useState(null);

  if (!Array.isArray(value) || value.length === 0) return "—";

  const names = value
    .map((l) => (l && typeof l === "object" ? l.name : l))
    .filter(Boolean);

  if (names.length === 0) return "—";

  const handleEnter = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + 6,
      left: rect.left,
    });
  };

  const handleLeave = () => setPos(null);

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className="inline-flex items-center gap-1.5 cursor-default max-w-[200px]"
    >
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-primary)] truncate max-w-[130px]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1b4332] dark:bg-[#52b788] shrink-0" />
        <span className="truncate">{names[0]}</span>
      </span>

      {names.length > 1 && (
        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#1b4332]/10 text-[#1b4332] dark:bg-[#52b788]/20 dark:text-[#74c69d] shrink-0">
          +{names.length - 1}
        </span>
      )}

      {/* Portal Hover Popover (table overflow se kabhi clip nahi hoga) */}
      {pos &&
        names.length > 1 &&
        createPortal(
          <div
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-[9999] w-56 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl p-2.5 pointer-events-none"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1.5 pb-1.5 mb-1 border-b border-[var(--border-hairline)]">
              All Locations ({names.length})
            </div>
            <ul className="space-y-0.5 max-h-52 overflow-y-auto">
              {names.map((name, idx) => (
                <li
                  key={`${name}-${idx}`}
                  className="text-xs px-1.5 py-1 rounded-md flex items-center gap-2 text-[var(--text-primary)]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1b4332] dark:bg-[#52b788] shrink-0" />
                  <span className="truncate">{name}</span>
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}

function FormSection({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/25 p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-hairline)]">
        <div className="w-7 h-7 rounded-lg bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d] grid place-items-center shrink-0">
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] text-[var(--text-secondary)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

export function UsersPage() {
  const { can } = useAuth();
  const canCreate = can("users", "create");
  const canUpdate = can("users", "update");
  const canDelete = can("users", "delete");

  const [users, setUsers] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const [locationsList, setLocationsList] = useState([]);
  const [catalog, setCatalog] = useState({ modules: [], actions: [] });
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [permDrawerUser, setPermDrawerUser] = useState(null);
  const [overrideValue, setOverrideValue] = useState([]);
  const [roleBasePerms, setRoleBasePerms] = useState([]);
  const [savingPerms, setSavingPerms] = useState(false);

  const [columnOrder, setColumnOrder] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pinned, setPinned] = useState({ userActions: "right" });

  const validationSchema = useMemo(() => getUserSchema(!!editing), [editing]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiClient.get("/users", {
        params: { page, limit },
        skipGlobalLoader: true,
      });
      const list = Array.isArray(r?.data) ? r.data : [];
      setUsers(list);
      setTotal(typeof r?.meta?.total === "number" ? r.meta.total : list.length);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  const fetchMeta = useCallback(async () => {
    try {
      const [locRes, roleRes, catRes] = await Promise.all([
        apiClient.get("/locations", {
          skipGlobalLoader: true,
          silentError: true,
        }),
        apiClient.get("/roles", { skipGlobalLoader: true, silentError: true }),
        apiClient.get("/roles/modules", {
          skipGlobalLoader: true,
          silentError: true,
        }),
      ]);
      setLocationsList(Array.isArray(locRes?.data) ? locRes.data : []);
      setRolesList(Array.isArray(roleRes?.data) ? roleRes.data : []);
      if (catRes?.data) setCatalog(catRes.data);
    } catch {}
  }, []);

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
    fetchUsers();
    fetchMeta();
    loadPrefs();
  }, [fetchUsers, fetchMeta, loadPrefs]);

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

  const roleOptions = useMemo(
    () =>
      rolesList.map((r) => ({
        value: r._id,
        label: r.label || r.name,
      })),
    [rolesList],
  );

  const locationOptions = useMemo(
    () =>
      locationsList.map((l) => ({
        value: l._id || l.id,
        label: l.name || l.code || l._id,
      })),
    [locationsList],
  );

  const headUserOptions = useMemo(
    () => [
      { value: "", label: "None" },
      ...users
        .filter((u) => !editing || u._id !== editing._id)
        .map((u) => {
          const roleLabel =
            typeof u.role === "object" ? u.role?.label || u.role?.name : u.role;
          return {
            value: u._id,
            label: `${u.username} (${roleLabel || "—"})`,
          };
        }),
    ],
    [users, editing],
  );

  const openPermissionDrawer = async (user) => {
    setPermDrawerUser(user);
    try {
      const r = await apiClient.get(`/roles/user/${user._id}/effective`);
      setOverrideValue(r?.data?.overrides || []);
      setRoleBasePerms(r?.data?.user?.role?.permissions || []);
    } catch {
      setOverrideValue([]);
      setRoleBasePerms([]);
    }
  };

  const saveUserOverrides = async () => {
    if (!permDrawerUser) return;
    setSavingPerms(true);
    try {
      await apiClient.patch(`/roles/user/${permDrawerUser._id}/overrides`, {
        permissionOverrides: overrideValue,
      });
      toast.success("User permissions updated");
      setPermDrawerUser(null);
      fetchUsers();
    } catch {
      // handled by interceptor
    } finally {
      setSavingPerms(false);
    }
  };

  const formik = useFormik({
    enableReinitialize: true,
    validationSchema,
    initialValues: {
      username: editing?.username || "",
      email: editing?.email || "",
      mobile: editing?.mobile || "",
      employeeCode: editing?.employeeCode || "",
      accountantLevel: editing?.accountantLevel || "",
      role:
        typeof editing?.role === "object"
          ? editing?.role?._id || ""
          : editing?.role || rolesList[0]?._id || "",
      status: editing?.status || "Active",
      locations: Array.isArray(editing?.locations)
        ? editing.locations.map((l) => (typeof l === "object" ? l._id : l))
        : [],
      headUserId:
        typeof editing?.headUserId === "object"
          ? editing?.headUserId?._id || ""
          : editing?.headUserId || "",
      password: "",
    },
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        const fd = new FormData();
        fd.append("username", values.username.trim());
        fd.append("email", values.email.trim());
        fd.append("mobile", values.mobile || "");
        fd.append("employeeCode", values.employeeCode || "");
        fd.append("accountantLevel", values.accountantLevel || "");
        fd.append("role", values.role);
        fd.append("status", values.status);
        fd.append("headUserId", values.headUserId || "");
        fd.append("locations", JSON.stringify(values.locations || []));

        if (values.password && values.password.trim()) {
          fd.append("password", values.password.trim());
        }
        if (avatarFile) fd.append("avatar", avatarFile);

        if (editing) {
          await apiClient.patch(`/users/${editing._id}`, fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          toast.success("User updated successfully");
        } else {
          await apiClient.post("/users", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          toast.success("User created successfully");
        }

        setConfirmDiscardOpen(false);
        setDrawerOpen(false);
        setEditing(null);
        setAvatarFile(null);
        setAvatarPreview("");
        resetForm();
        fetchUsers();
      } catch {
        // handled by interceptor
      } finally {
        setSubmitting(false);
      }
    },
  });

  const hasUnsavedChanges = useMemo(() => {
    if (avatarFile) return true;
    if (editing) return formik.dirty;
    const v = formik.values;
    const filledCount = [
      v.username,
      v.email,
      v.mobile,
      v.employeeCode,
      v.accountantLevel,
      v.password,
      v.headUserId,
      v.locations?.length ? "yes" : "",
    ].filter(Boolean).length;
    return formik.dirty || filledCount >= 2;
  }, [formik.dirty, formik.values, avatarFile, editing]);

  const forceCloseDrawer = () => {
    setConfirmDiscardOpen(false);
    setDrawerOpen(false);
    setEditing(null);
    setAvatarFile(null);
    setAvatarPreview("");
    formik.resetForm();
  };

  const requestCloseDrawer = () => {
    if (hasUnsavedChanges) {
      setConfirmDiscardOpen(true);
      return;
    }
    forceCloseDrawer();
  };

  const openCreate = () => {
    setEditing(null);
    setAvatarFile(null);
    setAvatarPreview("");
    setDrawerOpen(true);
  };

  // Edit mode: GET by ID se fresh detail fetch karke form pre-fill karein
  const openEdit = async (row) => {
    const id = row?._id || row?.id;
    setEditing(row);
    setAvatarFile(null);
    setAvatarPreview(row.avatarUrl ? resolveAssetUrl(row.avatarUrl) : "");
    setDrawerOpen(true);
    if (!id) return;

    setLoadingDetail(true);
    try {
      const res = await apiClient.get(`/users/${id}`, {
        skipGlobalLoader: true,
      });
      const detail = res?.data?.data || res?.data;
      if (detail) {
        setEditing(detail);
        setAvatarPreview(
          detail.avatarUrl ? resolveAssetUrl(detail.avatarUrl) : "",
        );
      }
    } catch {
      toast.error("Failed to load user details");
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAvatarPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/users/${deleteTarget._id}`);
      toast.success(`User "${deleteTarget.username}" deleted`);
      setDeleteTarget(null);
      fetchUsers();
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
        accessorKey: "username",
        header: "User",
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="flex items-center gap-2.5 max-w-[240px] min-w-0">
              {u.avatarUrl ? (
                <img
                  src={resolveAssetUrl(u.avatarUrl)}
                  alt={u.username}
                  className="w-8 h-8 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d] grid place-items-center text-xs font-bold shrink-0">
                  {(u.username || "U")[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-xs truncate">
                  {u.username}
                </div>
                <div
                  className="text-[11px] text-[var(--text-secondary)] truncate"
                  title={u.email}
                >
                  {u.email}
                </div>
              </div>
            </div>
          );
        },
      },
      { accessorKey: "employeeCode", header: "Emp Code" },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ getValue }) => {
          const r = getValue();
          return r && typeof r === "object"
            ? r.label || r.name || "—"
            : r || "—";
        },
      },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "accountantLevel", header: "Acc. Level" },
      {
        accessorKey: "locations",
        header: "Locations",
        cell: ({ getValue }) => <LocationsCell value={getValue()} />,
      },
      {
        accessorKey: "lastLoginAt",
        header: "Last Login",
        cell: ({ getValue }) => (getValue() ? shortDate(getValue()) : "Never"),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => {
          const v = getValue();
          return (
            <span
              className={`apex-pill ${
                v === "Active"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
              }`}
            >
              {v}
            </span>
          );
        },
      },
      {
        id: "userActions",
        header: "Actions",
        meta: { pinned: "right" },
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="flex items-center gap-1.5">
              {canUpdate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPermissionDrawer(u);
                  }}
                  className="p-1.5 rounded-lg hover:bg-[#eef6f2] dark:hover:bg-[#1b4332]/25 text-[#1b4332] dark:text-[#74c69d]"
                  title="Manage user permission overrides"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                </button>
              )}
              {u.avatarUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadBackendFile(
                      u.avatarUrl.replace(/^\/api/, ""),
                      `${u.username}-avatar.webp`,
                    );
                  }}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
                  title="Download avatar"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              )}
              {canUpdate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(u);
                  }}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)]"
                  title="Edit user"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(u);
                  }}
                  className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600"
                  title="Delete user"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        },
      },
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
          <h1 className="text-2xl font-display font-semibold">User List</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Manage RBAC users, dynamic roles, locations, avatars &amp;
            user-level permission overrides
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-pine px-4 py-2 rounded-full text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Create User
          </button>
        )}
      </div>

      <DataTable
        columns={decoratedColumns}
        data={users}
        loading={loading}
        onRefresh={fetchUsers}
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
        onClose={requestCloseDrawer}
        widthClass="max-w-3xl"
        closeOnOverlayClick={false}
        icon={UserIcon}
        title={editing ? "Edit User" : "Create User"}
        subtitle={editing ? editing.email : "Add a new ERP workspace user"}
        footer={
          <>
            <button
              type="button"
              onClick={requestCloseDrawer}
              className="btn-ghost px-4 py-2 rounded-xl text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="user-form"
              disabled={formik.isSubmitting || loadingDetail}
              className="btn-pine px-5 py-2 rounded-xl text-xs"
            >
              {formik.isSubmitting
                ? "Saving..."
                : editing
                  ? "Update User"
                  : "Create User"}
            </button>
          </>
        }
      >
        <form
          id="user-form"
          onSubmit={formik.handleSubmit}
          className="space-y-5"
          autoComplete="off"
          noValidate
        >
          <input
            type="text"
            name="prevent_autofill_user"
            autoComplete="username"
            className="hidden"
            tabIndex={-1}
          />
          <input
            type="password"
            name="prevent_autofill_pass"
            autoComplete="current-password"
            className="hidden"
            tabIndex={-1}
          />

          {loadingDetail ? (
            <div className="space-y-4 py-2">
              <div className="h-20 rounded-2xl bg-[var(--bg-subtle)] animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse sm:col-span-2" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-10 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-subtle)]/40 border border-[var(--border-hairline)]">
                <div className="flex items-center gap-4">
                  {avatarPreview ? (
                    <img
                      src={resolveAssetUrl(avatarPreview)}
                      alt="Avatar preview"
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#1b4332]/20"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] grid place-items-center text-[var(--text-secondary)]">
                      <UserIcon className="w-7 h-7" />
                    </div>
                  )}
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Profile Photo
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Auto-compressed to 512×512 WebP (max 5MB)
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1b4332] text-white text-xs font-semibold cursor-pointer hover:opacity-90 transition shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{avatarPreview ? "Change Photo" : "Upload Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarPick}
                    className="hidden"
                  />
                </label>
              </div>

              <FormSection
                icon={BadgeInfo}
                title="Basic Details"
                subtitle="Identity and contact information"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    label="Username"
                    required
                    error={formik.touched.username && formik.errors.username}
                  >
                    <FormInput
                      name="username"
                      autoComplete="off"
                      value={formik.values.username}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="johndoe"
                    />
                  </FormField>
                  <FormField label="Employee Code">
                    <FormInput
                      name="employeeCode"
                      autoComplete="off"
                      value={formik.values.employeeCode}
                      onChange={formik.handleChange}
                      placeholder="EMP-001"
                    />
                  </FormField>
                  <FormField
                    label="Email Address"
                    required
                    error={formik.touched.email && formik.errors.email}
                    className="sm:col-span-2"
                  >
                    <FormInput
                      name="email"
                      type="email"
                      autoComplete="off"
                      value={formik.values.email}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="john@himaira.com"
                    />
                  </FormField>
                  <FormField
                    label="Mobile Number"
                    error={formik.touched.mobile && formik.errors.mobile}
                  >
                    <FormInput
                      name="mobile"
                      type="number"
                      autoComplete="off"
                      value={formik.values.mobile}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="9876543210"
                    />
                  </FormField>
                  <FormField label="Accountant Level">
                    <FormInput
                      name="accountantLevel"
                      autoComplete="off"
                      value={formik.values.accountantLevel}
                      onChange={formik.handleChange}
                      placeholder="L1 / Senior"
                    />
                  </FormField>
                </div>
              </FormSection>

              <FormSection
                icon={Shield}
                title="Access & Hierarchy"
                subtitle="Dynamic Role (from Role collection), reporting manager & branches"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    label="Role"
                    required
                    error={formik.touched.role && formik.errors.role}
                  >
                    <FormSelect
                      name="role"
                      value={formik.values.role}
                      onChange={(e) =>
                        formik.setFieldValue("role", e.target.value)
                      }
                      options={roleOptions}
                      placeholder="Select role..."
                    />
                  </FormField>
                  <FormField label="Status" required>
                    <FormSelect
                      name="status"
                      value={formik.values.status}
                      onChange={(e) =>
                        formik.setFieldValue("status", e.target.value)
                      }
                      options={[
                        { value: "Active", label: "Active" },
                        { value: "Blocked", label: "Blocked" },
                      ]}
                    />
                  </FormField>
                  <FormField
                    label="Reporting Head (Head User)"
                    className="sm:col-span-2"
                  >
                    <FormSelect
                      name="headUserId"
                      value={formik.values.headUserId}
                      onChange={(e) =>
                        formik.setFieldValue("headUserId", e.target.value)
                      }
                      options={headUserOptions}
                    />
                  </FormField>
                  <FormField
                    label="Assigned Locations"
                    className="sm:col-span-2"
                  >
                    <FormMultiSelect
                      value={formik.values.locations}
                      onChange={(vals) =>
                        formik.setFieldValue("locations", vals)
                      }
                      options={locationOptions}
                      placeholder="Select branches..."
                    />
                  </FormField>
                </div>
              </FormSection>

              <FormSection
                icon={KeyRound}
                title="Security"
                subtitle={
                  editing
                    ? "Leave blank to keep the existing password"
                    : "Set a strong password for this user"
                }
              >
                <FormField
                  label={editing ? "New Password (optional)" : "Password"}
                  required={!editing}
                  error={formik.touched.password && formik.errors.password}
                >
                  <FormInput
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    value={formik.values.password}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Enter strong password"
                  />
                  <PasswordStrengthMeter password={formik.values.password} />
                </FormField>
              </FormSection>
            </>
          )}
        </form>
      </Drawer>

      <Drawer
        open={!!permDrawerUser}
        onClose={() => setPermDrawerUser(null)}
        widthClass="max-w-4xl"
        closeOnOverlayClick={false}
        icon={ShieldCheck}
        title={
          permDrawerUser
            ? `Permission Overrides — ${permDrawerUser.username}`
            : "Permission Overrides"
        }
        subtitle="Click any cell to cycle: Inherit → Force Allow → Force Deny"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPermDrawerUser(null)}
              className="btn-ghost px-4 py-2 rounded-xl text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingPerms}
              onClick={saveUserOverrides}
              className="btn-pine px-5 py-2 rounded-xl text-xs"
            >
              {savingPerms ? "Saving..." : "Save Overrides"}
            </button>
          </>
        }
      >
        <PermissionMatrix
          mode="override"
          modules={catalog.modules}
          actions={catalog.actions}
          value={overrideValue}
          onChange={setOverrideValue}
          rolePermissions={roleBasePerms}
        />
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDeleteUser}
        loading={deleting}
        title="Delete User?"
        description={
          <>
            Are you sure you want to delete{" "}
            <strong className="text-[var(--text-primary)]">
              {deleteTarget?.username}
            </strong>
            ? This user will be deactivated and logged out immediately.
          </>
        }
        confirmText="Yes, Delete User"
      />

      {confirmDiscardOpen && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="apex-card w-full max-w-sm p-6 space-y-4 shadow-2xl border border-[var(--border-hairline)]">
            <div className="space-y-1.5">
              <h3 className="text-base font-display font-semibold text-[var(--text-primary)]">
                Discard unsaved changes?
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                You have already filled in user details. Are you sure you want
                to go back? Your entered data will be lost.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
                className="btn-ghost px-3.5 py-2 rounded-xl text-xs font-semibold"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={forceCloseDrawer}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition"
              >
                Yes, Go Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
