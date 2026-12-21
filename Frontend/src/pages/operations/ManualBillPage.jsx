import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "../../api/apiClient";
import { FormField, FormInput, FormSelect, FormLineBuilder } from "../../components/form/FormKit";

export function ManualBillPage() {
  const [orderId, setOrderId] = useState(`MB-${Date.now().toString().slice(-6)}`);
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [cashierId, setCashierId] = useState("CASH-01");
  const [draft, setDraft] = useState({ barcode: "", qty: 1, mrp: 0, discount: 0 });
  const [items, setItems] = useState([]);

  const addItem = () => {
    if (!draft.barcode) return toast.error("Barcode is required");
    setItems((prev) => [
      ...prev,
      { ...draft, qty: Number(draft.qty || 1), mrp: Number(draft.mrp || 0), discount: Number(draft.discount || 0) },
    ]);
    setDraft({ barcode: "", qty: 1, mrp: 0, discount: 0 });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!items.length) return toast.error("Add at least one line item");
    await apiClient.post("/manual-bills", { orderId, customer, paymentMode, cashierId, items });
    toast.success("Manual bill saved");
    setItems([]);
    setOrderId(`MB-${Date.now().toString().slice(-6)}`);
  };

  return (
    <form onSubmit={submit} className="card-surface rounded-2xl p-6 space-y-5">
      <h1 className="text-xl font-bold">Add Manual Bill</h1>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <FormField label="Order ID" required><FormInput value={orderId} onChange={(e) => setOrderId(e.target.value)} /></FormField>
        <FormField label="Customer Name"><FormInput value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} /></FormField>
        <FormField label="Customer Phone" required><FormInput value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} required /></FormField>
        <FormField label="Payment Mode" required>
          <FormSelect value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} options={[{ value: "UPI", label: "UPI" }, { value: "Cash", label: "Cash" }, { value: "Card", label: "Card" }]} />
        </FormField>
      </div>

      <FormLineBuilder
        rows={items}
        columns={[{ key: "barcode", label: "Barcode" }, { key: "qty", label: "Qty" }, { key: "mrp", label: "MRP" }, { key: "discount", label: "Discount" }]}
        onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}
      >
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <FormField label="Barcode"><FormInput value={draft.barcode} onChange={(e) => setDraft({ ...draft, barcode: e.target.value })} /></FormField>
          <FormField label="Qty"><FormInput type="number" value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: e.target.value })} /></FormField>
          <FormField label="MRP"><FormInput type="number" value={draft.mrp} onChange={(e) => setDraft({ ...draft, mrp: e.target.value })} /></FormField>
          <FormField label="Discount"><FormInput type="number" value={draft.discount} onChange={(e) => setDraft({ ...draft, discount: e.target.value })} /></FormField>
          <button type="button" onClick={addItem} className="py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-teal)] text-white hover:opacity-95 transition">+ Add Line</button>
        </div>
      </FormLineBuilder>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <FormField label="Cashier ID" required className="w-48"><FormInput value={cashierId} onChange={(e) => setCashierId(e.target.value)} required /></FormField>
        <button type="submit" className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white hover:opacity-95 transition">Submit Bill</button>
      </div>
    </form>
  );
}
