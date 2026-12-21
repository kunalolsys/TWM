export const BILL_COLS = [
  { accessorKey: "orderId", header: "Order ID" },
  { accessorKey: "paymentMode", header: "Payment" },
  { accessorKey: "advanceAmount", header: "Advance" },
  { accessorKey: "paidAmount", header: "Paid" },
  { accessorKey: "netAmount", header: "Net Amount" },
  { accessorKey: "ginesysInvoiceNo", header: "Ginesys Inv" },
  { accessorKey: "status", header: "Status" },
];

export const TAILORING_COLS = [
  { accessorKey: "tailoringNo", header: "Tailoring No" },
  { accessorKey: "manualBillNo", header: "Manual Bill" },
  { accessorKey: "tailorName", header: "Tailor" },
  { accessorKey: "type", header: "Type" },
  { accessorKey: "balanceAmount", header: "Balance" },
  { accessorKey: "stage", header: "Stage" },
];

export const ALTERATION_COLS = [
  { accessorKey: "alteringNo", header: "Altering No" },
  { accessorKey: "invoiceNo", header: "Invoice No" },
  { accessorKey: "tailorName", header: "Tailor" },
  { accessorKey: "balanceAmount", header: "Balance" },
  { accessorKey: "stage", header: "Stage" },
];

export const COMPARE_COLS = [
  { accessorKey: "invoiceNo", header: "Invoice No" },
  { accessorKey: "orderId", header: "Order ID" },
  { accessorKey: "phone", header: "Phone" },
  { accessorKey: "location", header: "Location" },
  { accessorKey: "barcode", header: "Barcode" },
  { accessorKey: "qty", header: "Qty" },
  { accessorKey: "mrp", header: "MRP" },
  { accessorKey: "price", header: "Price" },
  { accessorKey: "source", header: "Source" },
];

export const GATEPASS_COLS = [
  { accessorKey: "gatePassNo", header: "Gate Pass No" },
  { accessorKey: "sendTo", header: "Send To" },
  { accessorKey: "status", header: "Status" },
];

export const ORDER_ITEM_COLS = [
  { accessorKey: "orderId", header: "Order ID" },
  { accessorKey: "barcode", header: "Barcode" },
  { accessorKey: "qty", header: "Qty" },
  { accessorKey: "mrp", header: "MRP" },
];

export const RETURN_COLS = [
  { accessorKey: "barcode", header: "Barcode" },
  { accessorKey: "quantity", header: "Qty" },
  { accessorKey: "returnDate", header: "Return Date" },
];
