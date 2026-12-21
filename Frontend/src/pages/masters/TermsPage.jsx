import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormSelect } from "../../components/form/FormKit";

export function TermsPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ kind: "item", name: "", relations: "" });

  const load = () => apiClient.get("/terms").then((r) => setRows(r.data || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await apiClient.post("/terms", form);
    toast.success("Term saved");
    setForm({ ...form, name: "", relations: "" });
    load();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="card-surface rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <FormField label="Kind">
          <FormSelect value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} options={[{ value: "item", label: "Item" }, { value: "send_to", label: "Send To" }, { value: "gate_pass_item", label: "Gate Pass Item" }]} />
        </FormField>
        <FormField label="Name" required><FormInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
        <FormField label="Relations"><FormInput value={form.relations} onChange={(e) => setForm({ ...form, relations: e.target.value })} /></FormField>
        <button className="py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Save Term</button>
      </form>
      <div className="card-surface rounded-2xl p-4 space-y-2">
        {rows.map((r) => (
          <div key={r._id} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm">
            <span>{r.name}</span>
            <span className="text-xs text-[var(--text-secondary)]">{r.kind}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
