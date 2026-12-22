import { currency, shortDate, statusMeta } from "../utils/formatters";

function StatusPill({ value }) {
  const m = statusMeta(value);
  return (
    <span className={`apex-pill ${m.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

export const BILL_COLS = [
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ getValue }) => (
      <span className="text-[var(--text-secondary)]">
        {shortDate(getValue())}
      </span>
    ),
  },
  {
    accessorKey: "orderId",
    header: "Order ID",
    cell: ({ getValue }) => (
      <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
        {getValue() || "—"}
      </span>
    ),
  },
  {
    accessorKey: "customer",
    header: "Customer",
    cell: ({ row }) => {
      const c = row.original?.customer;
      return (
        <div>
          <div className="font-medium">{c?.name || "Walk-in"}</div>
          {(c?.phone || c?.email) && (
            <div className="text-[11px] text-[var(--text-secondary)]">
              {[c?.phone, c?.email].filter(Boolean).join(" • ")}
            </div>
          )}
        </div>
      );
    },
  },
  { accessorKey: "paymentMode", header: "Payment Mode" },
  {
    accessorKey: "cashierId",
    header: "Cashier ID",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "advanceAmount",
    header: "Advance",
    cell: ({ getValue }) => currency(getValue()),
  },
  {
    accessorKey: "paidAmount",
    header: "Paid Amount",
    cell: ({ getValue }) => currency(getValue()),
  },
  {
    accessorKey: "netAmount",
    header: "Net Amount",
    cell: ({ getValue }) => (
      <span className="font-bold">{currency(getValue())}</span>
    ),
  },
  {
    accessorKey: "issueByHO",
    header: "Issue By HO",
    cell: ({ getValue }) => (getValue() ? "Yes (HO)" : "No"),
  },
  {
    accessorKey: "ginesysInvoiceNo",
    header: "Ginesys Inv No",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "ginesysInvoiceDate",
    header: "Ginesys Date",
    cell: ({ getValue }) => shortDate(getValue()),
  },
  {
    accessorKey: "createdBy",
    header: "Created By",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => <StatusPill value={getValue() || "Pending"} />,
  },
];

export const TAILORING_COLS = [
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ getValue }) => (
      <span className="text-[var(--text-secondary)]">
        {shortDate(getValue())}
      </span>
    ),
  },
  {
    accessorKey: "tailoringNo",
    header: "Tailoring No",
    cell: ({ getValue }) => (
      <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
        {getValue() || "—"}
      </span>
    ),
  },
  {
    accessorKey: "possOrderNo",
    header: "POSS Order No",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "manualBillNo",
    header: "Manual Bill No",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "tailorName",
    header: "Tailor Name",
    cell: ({ getValue }) => getValue() || "Unassigned",
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ getValue }) => getValue() || "Trial And Delivery",
  },
  {
    accessorKey: "customer",
    header: "Customer",
    cell: ({ row }) => {
      const c = row.original?.customer;
      return (
        <div>
          <div className="font-medium">{c?.name || "—"}</div>
          {c?.phone && (
            <div className="text-[11px] text-[var(--text-secondary)]">
              {c.phone}
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "items",
    header: "Items",
    cell: ({ row }) =>
      `${Array.isArray(row.original?.items) ? row.original.items.length : 0} item(s)`,
  },
  {
    accessorKey: "balanceAmount",
    header: "Balance",
    cell: ({ getValue }) => (
      <span className="font-semibold">{currency(getValue())}</span>
    ),
  },
  {
    accessorKey: "stage",
    header: "Stage",
    cell: ({ getValue }) => <StatusPill value={getValue() || "booked"} />,
  },
];

export const ALTERATION_COLS = [
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ getValue }) => (
      <span className="text-[var(--text-secondary)]">
        {shortDate(getValue())}
      </span>
    ),
  },
  {
    accessorKey: "alteringNo",
    header: "Altering No",
    cell: ({ getValue }) => (
      <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
        {getValue() || "—"}
      </span>
    ),
  },
  {
    accessorKey: "invoiceNo",
    header: "Invoice No",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "receiptNo",
    header: "Receipt No",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "tailorName",
    header: "Tailor Name",
    cell: ({ row, getValue }) =>
      getValue() || row.original?.items?.[0]?.tailorName || "—",
  },
  {
    accessorKey: "customer",
    header: "Customer",
    cell: ({ row }) => {
      const c = row.original?.customer;
      return (
        <div>
          <div className="font-medium">{c?.name || "—"}</div>
          {c?.phone && (
            <div className="text-[11px] text-[var(--text-secondary)]">
              {c.phone}
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "items",
    header: "Items",
    cell: ({ row }) =>
      `${Array.isArray(row.original?.items) ? row.original.items.length : 0} item(s)`,
  },
  {
    accessorKey: "balanceAmount",
    header: "Balance",
    cell: ({ getValue }) => (
      <span className="font-semibold">{currency(getValue())}</span>
    ),
  },
  {
    accessorKey: "stage",
    header: "Stage",
    cell: ({ getValue }) => <StatusPill value={getValue() || "booked"} />,
  },
];

export const COMPARE_COLS = [
  {
    accessorKey: "ginesysNumber",
    header: "Ginesys No",
    cell: ({ getValue }) => (
      <span className="font-mono text-xs">{getValue() || "—"}</span>
    ),
  },
  {
    accessorKey: "ginesysDate",
    header: "Ginesys Date",
    cell: ({ getValue }) => shortDate(getValue()),
  },
  {
    accessorKey: "invoiceNo",
    header: "Invoice No",
    cell: ({ getValue }) => (
      <span className="font-semibold">{getValue() || "—"}</span>
    ),
  },
  {
    accessorKey: "orderId",
    header: "Order ID",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "phone",
    header: "Phone",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "location",
    header: "Location",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "division",
    header: "Division",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "section",
    header: "Section",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "brand",
    header: "Brand",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "lot",
    header: "Lot",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "size",
    header: "Size",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "barcode",
    header: "Barcode",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "qty",
    header: "Qty",
    cell: ({ getValue }) => getValue() ?? 1,
  },
  {
    accessorKey: "mrp",
    header: "MRP",
    cell: ({ getValue }) => currency(getValue()),
  },
  {
    accessorKey: "disc",
    header: "Discount",
    cell: ({ getValue }) => currency(getValue()),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "price",
    header: "Net Price",
    cell: ({ getValue }) => (
      <span className="font-bold">{currency(getValue())}</span>
    ),
  },
  {
    accessorKey: "person",
    header: "Sales Person",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "source",
    header: "Source",
    cell: ({ getValue }) => <StatusPill value={getValue() || "Processing"} />,
  },
];

export const GATEPASS_COLS = [
  {
    accessorKey: "deliveryDate",
    header: "Delivery Date",
    cell: ({ getValue }) => shortDate(getValue()),
  },
  {
    accessorKey: "gatePassNo",
    header: "Gate Pass No",
    cell: ({ getValue }) => (
      <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
        {getValue() || "—"}
      </span>
    ),
  },
  {
    accessorKey: "sendTo",
    header: "Send To",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "items",
    header: "Articles",
    cell: ({ row }) =>
      `${Array.isArray(row.original?.items) ? row.original.items.length : 0} item(s)`,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => <StatusPill value={getValue() || "Dispatched"} />,
  },
];

export const ORDER_ITEM_COLS = [
  {
    accessorKey: "orderId",
    header: "Order ID",
    cell: ({ getValue }) => (
      <span className="font-semibold text-[#1b4332] dark:text-[#52b788]">
        {getValue() || "—"}
      </span>
    ),
  },
  { accessorKey: "barcode", header: "Barcode" },
  {
    accessorKey: "division",
    header: "Division",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "section",
    header: "Section",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "subSection",
    header: "Sub Section",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "brand",
    header: "Brand",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "lotNo",
    header: "Lot No",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "size",
    header: "Size",
    cell: ({ getValue }) => getValue() || "—",
  },
  { accessorKey: "qty", header: "Qty" },
  {
    accessorKey: "mrp",
    header: "MRP",
    cell: ({ getValue }) => currency(getValue()),
  },
  {
    accessorKey: "discountType",
    header: "Disc Type",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "discount",
    header: "Discount",
    cell: ({ getValue }) => currency(getValue()),
  },
  {
    accessorKey: "salePrice",
    header: "Sale Price",
    cell: ({ getValue }) => (
      <span className="font-semibold">{currency(getValue())}</span>
    ),
  },
  {
    accessorKey: "salesPerson",
    header: "Sales Person",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "issue",
    header: "Issue",
    cell: ({ getValue }) => getValue() || "—",
  },
  {
    accessorKey: "remark",
    header: "Remark",
    cell: ({ getValue }) => getValue() || "—",
  },
];

export const RETURN_COLS = [
  {
    accessorKey: "returnDate",
    header: "Return Date",
    cell: ({ row, getValue }) =>
      shortDate(getValue() || row.original?.createdAt),
  },
  {
    accessorKey: "barcode",
    header: "Article Barcode",
    cell: ({ getValue }) => (
      <span className="font-semibold font-mono">{getValue() || "—"}</span>
    ),
  },
  { accessorKey: "quantity", header: "Quantity" },
];
