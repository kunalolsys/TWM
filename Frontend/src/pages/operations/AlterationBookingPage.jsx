import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormTextarea, FormLineBuilder } from "../../components/form/FormKit";

export function AlterationBookingPage() {
  const [form, setForm] = useState({ alteringNo: `AB-${Date.now().toString().slice(-6)}`, invoiceNo: "", customerPhone: "", balanceAmount: 0, measurementDetails: "" });
  const [draft, setDraft] = useState({ barcode: "", itemName: "SUIT", qty: 1, tailorName: "" });
  const [items, setItems] = useState([]);

  const add = () => {
    if (!draft.barcode) return toast.error("Barcode required");
    setItems((p) => [...p, { ...draft, qty: Number(draft.qty || 1) }]);
    setDraft({ barcode: "", itemName: "SUIT", qty: 1, tailorName: "" });
  };

  const submit = async (e) => {
    e.preventDefault();
    await apiClient.post("/alterations", {
      alteringNo: form.alteringNo,
      invoiceNo: form.invoiceNo,
      customer: { phone: form.customerPhone },
      balanceAmount: Number(form.balanceAmount || 0),
      measurementDetails: form.measurementDetails,
      items,
    });
    toast.success("Alteration booking saved");
    setItems([]);
  };

  return (
    <form onSubmit={submit} className="card-surface rounded-2xl p-6 space-y-4">
      <h1 className="text-xl font-bold">Alteration Booking</h1>
      <FormLineBuilder rows={items} columns={[{ key: "barcode", label: "Barcode" }, { key: "itemName", label: "Item" }, { key: "qty", label: "Qty" }, { key: "tailorName", label: "Tailor" }]} onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <FormField label="Barcode"><FormInput value={draft.barcode} onChange={(e) => setDraft({ ...draft, barcode: e.target.value })} /></FormField>
          <FormField label="Item Name"><FormInput value={draft.itemName} onChange={(e) => setDraft({ ...draft, itemName: e.target.value })} /></FormField>
          <FormField label="Qty"><FormInput type="number" value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: e.target.value })} /></FormField>
          <FormField label="Tailor"><FormInput value={draft.tailorName} onChange={(e) => setDraft({ ...draft, tailorName: e.target.value })} /></FormField>
          <button type="button" onClick={add} className="py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-teal)] text-white">+ Add</button>
        </div>
      </FormLineBuilder>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormField label="Altering No" required><FormInput value={form.alteringNo} onChange={(e) => setForm({ ...form, alteringNo: e.target.value })} /></FormField>
        <FormField label="Invoice No"><FormInput value={form.invoiceNo} onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })} /></FormField>
        <FormField label="Customer Phone" required><FormInput value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} required /></FormField>
      </div>
      <FormField label="Measurement Details"><FormTextarea rows={3} value={form.measurementDetails} onChange={(e) => setForm({ ...form, measurementDetails: e.target.value })} /></FormField>
      <button type="submit" className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white">Submit Alteration</button>
    </form>
  );
}
