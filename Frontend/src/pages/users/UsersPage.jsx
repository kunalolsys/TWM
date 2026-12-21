import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormSelect } from "../../components/form/FormKit";

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "staff", employeeCode: "" });

  const load = () => apiClient.get("/users").then((r) => setUsers(r.data || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await apiClient.post("/users", form);
    toast.success("User created");
    setForm({ username: "", email: "", password: "", role: "staff", employeeCode: "" });
    load();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="card-surface rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <FormField label="Username" required><FormInput value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></FormField>
        <FormField label="Email" required><FormInput type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></FormField>
        <FormField label="Password" required><FormInput type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></FormField>
        <FormField label="Role">
          <FormSelect value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={[{ value: "staff", label: "Staff" }, { value: "report", label: "Report" }, { value: "admin", label: "Admin" }]} />
        </FormField>
        <FormField label="Employee Code"><FormInput value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} /></FormField>
        <button className="py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Create User</button>
      </form>
      <div className="card-surface rounded-2xl p-4 space-y-2">
        {users.map((u) => (
          <div key={u._id} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm">
            <span>{u.username} ({u.email})</span>
            <span className="text-xs text-[var(--text-secondary)]">{u.role} · {u.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
