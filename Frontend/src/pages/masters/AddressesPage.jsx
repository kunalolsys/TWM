import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormTextarea } from "../../components/form/FormKit";

export function AddressesPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ name: "", phone: "", gstin: "", addressHtml: "" });

  const load = () => apiClient.get("/locations").then((r) => setRows(r.data || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await apiClient.post("/locations", form);
    toast.success("Location saved");
    setForm({ name: "", phone: "", gstin: "", addressHtml: "" });
    load();
  };

  const remove = async (id) => {
    await apiClient.delete(`/locations/${id}`);
    toast.success("Location removed");
    load();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="card-surface rounded-2xl p-6 space-y-3">
        <h1 className="text-xl font-bold">Master Addresses</h1>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField label="Branch Name" required><FormInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
          <FormField label="Phone"><FormInput value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="GSTIN"><FormInput value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></FormField>
        </div>
        <FormField label="Address HTML"><FormTextarea rows={2} value={form.addressHtml} onChange={(e) => setForm({ ...form, addressHtml: e.target.value })} /></FormField>
        <button className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Save Location</button>
      </form>
      <div className="card-surface rounded-2xl p-4 space-y-2">
        {rows.map((r) => (
          <div key={r._id} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm">
            <div>
              <div className="font-medium">{r.name}</div>
              <div className="text-xs text-[var(--text-secondary)]">{r.gstin || r.code || "Branch"}</div>
            </div>
            <button type="button" onClick={() => remove(r._id)} className="text-xs text-rose-500 hover:underline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
