import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormTextarea, FormLineBuilder } from "../../components/form/FormKit";

export function TailoringBookingPage() {
  const [form, setForm] = useState({
    tailoringNo: `TB-${Date.now().toString().slice(-6)}`,
    manualBillNo: "",
    tailorName: "",
    customerPhone: "",
    balanceAmount: 0,
    measurementDetails: "",
  });
  const [draft, setDraft] = useState({ possOrderNo: "", itemName: "KURTA", barcode: "", qty: 1 });
  const [items, setItems] = useState([]);

  const add = () => {
    if (!draft.barcode) return toast.error("Barcode required");
    setItems((p) => [...p, { ...draft, qty: Number(draft.qty || 1) }]);
    setDraft({ possOrderNo: "", itemName: "KURTA", barcode: "", qty: 1 });
  };

  const submit = async (e) => {
    e.preventDefault();
    await apiClient.post("/tailoring", {
      tailoringNo: form.tailoringNo,
      manualBillNo: form.manualBillNo,
      tailorName: form.tailorName,
      customer: { phone: form.customerPhone },
      balanceAmount: Number(form.balanceAmount || 0),
      measurementDetails: form.measurementDetails,
      items,
    });
    toast.success("Tailoring booking saved");
    setItems([]);
  };

  return (
    <form onSubmit={submit} className="card-surface rounded-2xl p-6 space-y-4">
      <h1 className="text-xl font-bold">Tailoring Booking</h1>
      <FormLineBuilder rows={items} columns={[{ key: "possOrderNo", label: "POSS Order" }, { key: "itemName", label: "Item" }, { key: "barcode", label: "Barcode" }, { key: "qty", label: "Qty" }]} onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <FormField label="POSS Order No"><FormInput value={draft.possOrderNo} onChange={(e) => setDraft({ ...draft, possOrderNo: e.target.value })} /></FormField>
          <FormField label="Item Name"><FormInput value={draft.itemName} onChange={(e) => setDraft({ ...draft, itemName: e.target.value })} /></FormField>
          <FormField label="Barcode"><FormInput value={draft.barcode} onChange={(e) => setDraft({ ...draft, barcode: e.target.value })} /></FormField>
          <FormField label="Qty"><FormInput type="number" value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: e.target.value })} /></FormField>
          <button type="button" onClick={add} className="py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-teal)] text-white">+ Add</button>
        </div>
      </FormLineBuilder>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <FormField label="Tailoring No" required><FormInput value={form.tailoringNo} onChange={(e) => setForm({ ...form, tailoringNo: e.target.value })} /></FormField>
        <FormField label="Manual Bill No"><FormInput value={form.manualBillNo} onChange={(e) => setForm({ ...form, manualBillNo: e.target.value })} /></FormField>
        <FormField label="Tailor Name"><FormInput value={form.tailorName} onChange={(e) => setForm({ ...form, tailorName: e.target.value })} /></FormField>
        <FormField label="Customer Phone" required><FormInput value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} required /></FormField>
      </div>
      <FormField label="Measurement Details"><FormTextarea rows={3} value={form.measurementDetails} onChange={(e) => setForm({ ...form, measurementDetails: e.target.value })} /></FormField>
      <button type="submit" className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Submit Booking</button>
    </form>
  );
}
