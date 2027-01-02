import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";

function formatSlipDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d
    .toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/\s+/g, "-"); // e.g. 24-Dec-2026
}

function formatNumericDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`; // e.g. 24-12-2026
}

function formatSlipTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d
    .toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
}

export function TailoringSlip({ row, open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  if (!open || !row) return null;

  const slipNo = row.tailoringNo || row.slipNo || row.orderId || "—";
  const slipDate = formatSlipDate(row.dates?.booking || row.createdAt);
  const tailorName = row.tailorName || "—";
  const attendedBy = row.attendedBy || row.createdBy || row.salesPerson || "—";

  const customerName = row.customer?.name || "—";
  const customerPhone = row.customer?.phone || "—";
  const trialDateRaw = row.dates?.trial || null;
  const trialDate = formatNumericDate(trialDateRaw);
  const deliveryDateRaw = row.dates?.delivery || null;
  const deliveryDate = formatNumericDate(deliveryDateRaw);
  const deliveryTime = row.deliveryTime || formatSlipTime(deliveryDateRaw);

  const totalAmt = Number(row.totalAmount ?? row.netAmount ?? 0);
  const advanceAmt = Number(row.advanceAmount ?? 0);
  const balanceAmt = Number(row.balanceAmount ?? 0);

  const items = Array.isArray(row.items) ? row.items : [];
  const totalQty = items.reduce(
    (sum, it) => sum + Number(it.qty || it.quantity || 1),
    0,
  );

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div className="tailoring-slip-print-portal fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto print:static print:bg-white print:p-0 print:block">
      <style>{`
        @media print {
          @page {
            size: auto;
            margin: 10mm;
          }
          body > *:not(.tailoring-slip-print-portal) {
            display: none !important;
          }
          .tailoring-slip-print-portal {
            position: static !important;
            inset: auto !important;
            display: flex !important;
            justify-content: center !important;
            align-items: flex-start !important;
            background: #fff !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            width: 100% !important;
          }
          .tailoring-slip-card {
            width: 100% !important;
            max-width: 400px !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            border: 1px solid #d1d5db !important;
            border-radius: 6px !important;
            background: #fff !important;
          }
          #tailoring-slip-print {
            padding: 20px !important;
            color: #111827 !important;
            background: #fff !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="tailoring-slip-card w-full max-w-[500px] my-auto bg-white text-neutral-900 rounded-xl shadow-2xl border border-neutral-200 overflow-hidden">
        {/* Action Bar (Hidden in Print) */}
        <div className="no-print flex items-center justify-between px-4 py-3 bg-neutral-50 border-b border-neutral-200">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">
            Tailoring Slip
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b4332] text-white text-xs font-medium hover:bg-[#143527] transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-neutral-200 text-neutral-500 transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Slip Body */}
        <div
          id="tailoring-slip-print"
          className="p-6 font-sans text-neutral-900"
        >
          {/* Header */}
          <div className="text-center pb-4 mb-4 border-b border-neutral-900">
            <h1 className="text-[15px] font-bold tracking-[0.12em] uppercase">
              Himaira Stores Pvt. Ltd.
            </h1>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500 mt-1">
              Tailoring Slip
            </p>
          </div>

          {/* Slip Meta */}
          <div className="grid grid-cols-2 gap-y-2 text-xs mb-4 pb-3 border-b border-neutral-200">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                Slip No
              </div>
              <div className="font-mono font-semibold text-[13px]">
                {slipNo}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                Booking Date
              </div>
              <div className="font-medium">{slipDate}</div>
            </div>
            <div className="col-span-2 pt-1 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400">
                Tailor Name
              </span>
              <span className="font-medium">{tailorName}</span>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-xs border-collapse mb-4">
            <thead>
              <tr className="border-b border-neutral-900 text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="py-2 pr-2 text-left font-semibold">Item</th>
                <th className="py-2 px-2 text-center font-semibold w-12">
                  Qty
                </th>
                <th className="py-2 pl-2 text-right font-semibold w-20">Job</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-4 text-center text-neutral-400 italic"
                  >
                    No items
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => {
                  const itemLabel =
                    it.itemName ||
                    [it.division, it.section, it.subSection]
                      .filter(Boolean)
                      .join(" • ") ||
                    it.itemDesc ||
                    it.barcode ||
                    "—";
                  const qty = Number(it.qty || it.quantity || 1);
                  const job = it.job || it.workType || "Tailoring";

                  return (
                    <tr key={it._id || idx}>
                      <td className="py-2 pr-2 align-top font-medium uppercase leading-snug">
                        {itemLabel}
                      </td>
                      <td className="py-2 px-2 text-center align-top tabular-nums">
                        {qty}
                      </td>
                      <td className="py-2 pl-2 text-right align-top text-neutral-600">
                        {job}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-neutral-900 font-semibold">
                <td className="py-2 pr-2 text-[11px] uppercase tracking-wider">
                  Total Qty
                </td>
                <td className="py-2 px-2 text-center tabular-nums">
                  {totalQty}
                </td>
                <td className="py-2 pl-2" />
              </tr>
            </tfoot>
          </table>

          {/* Customer & Timeline Details */}
          <div className="space-y-2 text-xs py-3 border-t border-neutral-200">
            <div className="flex justify-between gap-3">
              <span className="text-neutral-500">Customer Name</span>
              <span className="font-medium text-right uppercase">
                {customerName}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-neutral-500">Mobile No.</span>
              <span className="font-medium text-right tabular-nums">
                {customerPhone}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-neutral-500">Attended By</span>
              <span className="font-medium text-right">{attendedBy}</span>
            </div>
            {trialDateRaw && (
              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">Trial Date</span>
                <span className="font-medium text-right tabular-nums">
                  {trialDate}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-neutral-500">Delivery Date</span>
              <span className="font-medium text-right tabular-nums">
                {deliveryDate}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-neutral-500">Delivery Time</span>
              <span className="font-medium text-right tabular-nums">
                {deliveryTime}
              </span>
            </div>
          </div>

          {/* Payment Summary Box */}
          <div className="mt-2 px-3 py-2.5 rounded-md bg-neutral-100 border border-neutral-200 space-y-1.5">
            {(totalAmt > 0 || advanceAmt > 0) && (
              <>
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>Total Amount</span>
                  <span className="tabular-nums font-medium">
                    ₹{totalAmt.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-600 pb-1.5 border-b border-neutral-300">
                  <span>Advance Paid</span>
                  <span className="tabular-nums font-medium">
                    ₹{advanceAmt.toLocaleString("en-IN")}
                  </span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-700">
                Balance Amount
              </span>
              <span className="text-sm font-bold tabular-nums">
                ₹{balanceAmt.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-5 pt-3 border-t border-neutral-200 text-center space-y-1">
            <p className="text-[10px] text-neutral-500">
              HIMAIRA is not responsible after 30 days.
            </p>
            <p className="text-xs font-semibold tracking-wider uppercase">
              Thank You
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
