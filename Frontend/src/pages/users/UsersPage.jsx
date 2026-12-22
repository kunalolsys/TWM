import { useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Users, Plus, Shield, Pencil, Trash2 } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormField,
  FormInput,
  FormPhoneInput,
  FormSection,
  FormSelect,
} from "../../components/form/FormKit";
import { DataTable } from "../../components/table/DataTable";
import { Drawer } from "../../components/ui/Drawer";
import { statusMeta } from "../../utils/formatters";

const ROLE_OPTIONS = [
  { value: "superadmin", label: "Super Admin" },
  { value: "admin", label: "Branch Administrator" },
  { value: "report", label: "Report Analyst" },
  { value: "staff", label: "Staff (Operations)" },
];

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/users", { silentError: true })
      .then((r) => setUsers(Array.isArray(r?.data) ? r.data : []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const schema = useMemo(
    () =>
      Yup.object({
        username: Yup.string()
          .trim()
          .min(2, "Min 2 chars")
          .required("Username is required"),
        email: Yup.string()
          .trim()
          .email("Valid email required")
          .required("Email is required"),
        password: editingRow
          ? Yup.string().min(6, "Minimum 6 characters")
          : Yup.string()
              .min(6, "Minimum 6 characters")
              .required("Password is required"),
        role: Yup.string().required("Role is required"),
        mobile: Yup.string()
          .trim()
          .matches(/^$|^[0-9]{10}$/, "Enter a valid 10-digit mobile number"),
        employeeCode: Yup.string().trim(),
        accountantLevel: Yup.string().trim(),
        avatarUrl: Yup.string().trim(),
        status: Yup.string(),
      }),
    [editingRow],
  );

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      username: editingRow?.username || "",
      email: editingRow?.email || "",
      password: "",
      role: editingRow?.role || "staff",
      employeeCode: editingRow?.employeeCode || "",
      mobile: editingRow?.mobile || "",
      accountantLevel: editingRow?.accountantLevel || "",
      avatarUrl: editingRow?.avatarUrl || "",
      status: editingRow?.status || "Active",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        if (editingRow?._id) {
          const payload = { ...values };
          if (!payload.password) delete payload.password;
          await apiClient.patch(`/users/${editingRow._id}`, payload);
          toast.success("User updated");
        } else {
          await apiClient.post("/users", values);
          toast.success(`User ${values.username} created`);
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

  const columns = useMemo(
    () => [
      {
        accessorKey: "username",
        header: "Username",
        cell: ({ getValue }) => (
          <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
            {getValue()}
          </span>
        ),
      },
      { accessorKey: "email", header: "Email" },
      {
        accessorKey: "mobile",
        header: "Mobile",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "employeeCode",
        header: "Emp Code",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "accountantLevel",
        header: "Acc Level",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ getValue }) => (
          <span className="apex-pill bg-[#eef6f2] text-[#1b4332]">
            <Shield className="w-3 h-3" /> {getValue()}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => {
          const st = statusMeta(getValue() || "Active");
          return <span className={`apex-pill ${st.cls}`}>{st.label}</span>;
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div
              className="flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => openEdit(u)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[#1b4332] dark:text-[#52b788]"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiClient.delete(`/users/${u._id}`);
                  toast.success("User deleted");
                  load();
                }}
                className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#fdf4ed] text-[#b45309] grid place-items-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              User List & Registration
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete User model schema synced
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-pine px-4 py-2.5 text-xs"
        >
          <Plus className="w-3.5 h-3.5" /> Register New User
        </button>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        onRefresh={load}
        onRowClick={openEdit}
        page={1}
        limit={10}
        total={users.length}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRow ? "Edit User" : "Register User"}
        subtitle={editingRow ? editingRow.email : "Create RBAC user account"}
        icon={Users}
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
              form="user-form"
              disabled={formik.isSubmitting}
              className="btn-pine px-5 py-2 text-xs"
            >
              {formik.isSubmitting
                ? "Saving..."
                : editingRow
                  ? "Update User"
                  : "Create User"}
            </button>
          </div>
        }
      >
        <form
          id="user-form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="space-y-5"
        >
          <FormSection title="Credentials">
            <FormField
              label="Username"
              required
              error={formik.touched.username && formik.errors.username}
            >
              <FormInput
                name="username"
                value={formik.values.username}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField
              label="Email"
              required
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
            <FormField
              label={editingRow ? "New Password (optional)" : "Password"}
              required={!editingRow}
              error={formik.touched.password && formik.errors.password}
            >
              <FormInput
                type="password"
                name="password"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
          </FormSection>

          <FormSection title="Profile & Role">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Role" required>
                <FormSelect
                  name="role"
                  value={formik.values.role}
                  onChange={formik.handleChange}
                  options={ROLE_OPTIONS}
                  searchable={false}
                />
              </FormField>
              <FormField label="Status">
                <FormSelect
                  name="status"
                  value={formik.values.status}
                  onChange={formik.handleChange}
                  searchable={false}
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Blocked", label: "Blocked" },
                  ]}
                />
              </FormField>
              <FormField
                label="Mobile"
                error={formik.touched.mobile && formik.errors.mobile}
              >
                <FormPhoneInput
                  name="mobile"
                  value={formik.values.mobile}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                />
              </FormField>
              <FormField label="Employee Code">
                <FormInput
                  name="employeeCode"
                  value={formik.values.employeeCode}
                  onChange={formik.handleChange}
                />
              </FormField>
              <FormField label="Accountant Level">
                <FormInput
                  name="accountantLevel"
                  value={formik.values.accountantLevel}
                  onChange={formik.handleChange}
                />
              </FormField>
              <FormField label="Avatar URL">
                <FormInput
                  name="avatarUrl"
                  value={formik.values.avatarUrl}
                  onChange={formik.handleChange}
                  placeholder="https://..."
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Drawer>
    </div>
  );
}
