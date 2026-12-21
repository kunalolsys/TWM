import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput } from "../../components/form/FormKit";

export function ReturnScanPage() {
  const [barcode, setBarcode] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [recent, setRecent] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    const res = await apiClient.post("/returns/scan", { barcode, quantity: Number(quantity || 1) });
    setRecent((prev) => [res.data, ...prev]);
    setBarcode("");
    setQuantity(1);
    toast.success("Return article scanned");
  };

  return (
    <div className="card-surface rounded-2xl p-6 space-y-4">
      <h1 className="text-xl font-bold">Scan Return Article</h1>
      <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <FormField label="Barcode" required><FormInput value={barcode} onChange={(e) => setBarcode(e.target.value)} required /></FormField>
        <FormField label="Quantity" required><FormInput type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} required /></FormField>
        <button type="submit" className="py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Scan & Save</button>
      </form>
      <div className="text-xs text-[var(--text-secondary)] tabular-nums">Scanned in this session: {recent.length}</div>
    </div>
  );
}
