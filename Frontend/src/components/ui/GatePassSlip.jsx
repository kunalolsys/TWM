import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";

export function GatePassSlip({ row, open, onClose }) {
  if (!open || !row) return null;

  const items = Array.isArray(row.items) ? row.items : [];
  const totalQty = items.reduce(
    (sum, it) => sum + Number(it.qty || it.quantity || 1),
    0,
  );

  const formatDate = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    return Number.isNaN(d.getTime())
      ? String(val)
      : d.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  };

  return createPortal(
    <>
      {/* Print-only CSS: sirf slip print hogi, top se zero extra gap */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body * {
            visibility: hidden !important;
          }
          #gate-pass-printable,
          #gate-pass-printable * {
            visibility: visible !important;
          }
          #gate-pass-printable {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 12px !important;
            background: #ffffff !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
        <div
          id="gate-pass-printable"
          className="w-full max-w-2xl rounded-2xl bg-white text-black shadow-2xl overflow-hidden"
        >
          {/* Top Action Bar (Print mein hide hoga) */}
          <div className="no-print flex items-center justify-between border-b px-5 py-3 bg-gray-50">
            <h2 className="text-sm font-semibold text-gray-800">
              Gate Pass Slip Preview
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#143326]"
              >
                <Printer className="w-3.5 h-3.5" /> Print Slip
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Printable Slip Body */}
          <div className="p-6 space-y-5 text-sm">
            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-gray-800 pb-3">
              <div>
                <h1 className="text-xl font-bold tracking-wide uppercase">
                  HIMAIRA
                </h1>
                <p className="text-xs text-gray-600">
                  Outward / Dispatch Gate Pass
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500 uppercase">
                  Gate Pass No.
                </div>
                <div className="text-base font-mono font-bold">
                  {row.gatePassNo || "—"}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Date: {formatDate(row.createdAt)}
                </div>
              </div>
            </div>

            {/* Meta Info */}
            <div className="grid grid-cols-3 gap-4 rounded-lg border border-gray-300 p-3 text-xs">
              <div>
                <span className="text-gray-500 block">Send To</span>
                <span className="font-semibold text-gray-900">
                  {row.sendTo || "—"}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Delivery Date</span>
                <span className="font-semibold text-gray-900">
                  {formatDate(row.deliveryDate)}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Status</span>
                <span className="font-semibold uppercase text-gray-900">
                  {row.status || "Dispatched"}
                </span>
              </div>
            </div>

            {/* Items Table */}
            <div className="border border-gray-300 rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-gray-100 border-b border-gray-300">
                  <tr>
                    <th className="px-3 py-2 w-10">#</th>
                    <th className="px-3 py-2">Barcode</th>
                    <th className="px-3 py-2">Item Name</th>
                    <th className="px-3 py-2">Remark / Desc</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {items.length > 0 ? (
                    items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2 font-mono">
                          {it.barcode || "—"}
                        </td>
                        <td className="px-3 py-2 font-medium">
                          {it.itemName || "—"}
                        </td>
                        <td className="px-3 py-2">
                          {it.itemDesc || it.remark || "—"}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {it.qty || it.quantity || 1}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-4 text-center text-gray-400"
                      >
                        No items listed
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-gray-50 border-t border-gray-300 font-semibold">
                  <tr>
                    <td colSpan={4} className="px-3 py-2 text-right">
                      Total Quantity
                    </td>
                    <td className="px-3 py-2 text-right">{totalQty}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-6 pt-10 text-center text-xs text-gray-600">
              <div className="border-t border-gray-400 pt-1.5">Prepared By</div>
              <div className="border-t border-gray-400 pt-1.5">
                Security / Gate Check
              </div>
              <div className="border-t border-gray-400 pt-1.5">Received By</div>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
