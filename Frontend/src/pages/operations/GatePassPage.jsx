import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormLineBuilder } from "../../components/form/FormKit";

export function GatePassPage() {
  const [gatePassNo, setGatePassNo] = useState(`GP-${Date.now().toString().slice(-6)}`);
  const [sendTo, setSendTo] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("2026-12-21");
  const [draft, setDraft] = useState({ barcode: "", itemName: "COAT", quantity: 1 });
  const [items, setItems] = useState([]);

  const add = () => {
    if (!draft.barcode) return toast.error("Barcode required");
    setItems((p) => [...p, { ...draft, quantity: Number(draft.quantity || 1) }]);
    setDraft({ barcode: "", itemName: "COAT", quantity: 1 });
  };

  const submit = async (e) => {
    e.preventDefault();
    await apiClient.post("/gate-passes", { gatePassNo, sendTo, deliveryDate, items });
    toast.success("Gate pass created");
    setItems([]);
  };

  return (
    <form onSubmit={submit} className="card-surface rounded-2xl p-6 space-y-4">
      <h1 className="text-xl font-bold">New Gate Pass</h1>
      <FormLineBuilder rows={items} columns={[{ key: "barcode", label: "Barcode" }, { key: "itemName", label: "Item" }, { key: "quantity", label: "Qty" }]} onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <FormField label="Barcode"><FormInput value={draft.barcode} onChange={(e) => setDraft({ ...draft, barcode: e.target.value })} /></FormField>
          <FormField label="Item Name"><FormInput value={draft.itemName} onChange={(e) => setDraft({ ...draft, itemName: e.target.value })} /></FormField>
          <FormField label="Qty"><FormInput type="number" value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: e.target.value })} /></FormField>
          <button type="button" onClick={add} className="py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-teal)] text-white">+ Add</button>
        </div>
      </FormLineBuilder>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormField label="Gate Pass No"><FormInput value={gatePassNo} onChange={(e) => setGatePassNo(e.target.value)} /></FormField>
        <FormField label="Send To"><FormInput value={sendTo} onChange={(e) => setSendTo(e.target.value)} /></FormField>
        <FormField label="Delivery Date" required><FormInput type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} required /></FormField>
      </div>
      <button type="submit" className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Submit Gate Pass</button>
    </form>
  );
}
