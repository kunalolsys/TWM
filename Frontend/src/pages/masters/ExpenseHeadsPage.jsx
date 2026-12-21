import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput } from "../../components/form/FormKit";

export function ExpenseHeadsPage() {
  const [rows, setRows] = useState([]);
  const [name, setName] = useState("");

  const load = () => apiClient.get("/expense-heads").then((r) => setRows(r.data || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await apiClient.post("/expense-heads", { name });
    toast.success("Expense head added");
    setName("");
    load();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="card-surface rounded-2xl p-6 flex gap-3 items-end">
        <FormField label="Expense Head Name" required className="flex-1"><FormInput value={name} onChange={(e) => setName(e.target.value)} required /></FormField>
        <button className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Add Head</button>
      </form>
      <div className="card-surface rounded-2xl p-4 space-y-2">
        {rows.map((r) => <div key={r._id} className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-sm">{r.name}</div>)}
      </div>
    </div>
  );
}
