import { runQueryWithEnvMediator } from "./mediatorClient.js";

const REPORT_TO_RESOURCE = {
  "manual-bills": "manual-bills",
  "order-items": "manual-bills",
  tailoring: "tailoring",
  alterations: "alterations",
  "gate-passes": "gate-passes",
  returns: "returns",
  "compare-bills": "compare-bills",
};

const REPORT_SEARCH_FIELDS = {
  "manual-bills": [
    "orderId",
    "ginesysInvoiceNo",
    "customer.name",
    "customer.phone",
    "cashierId",
    "items.barcode",
  ],
  "order-items": [
    "orderId",
    "ginesysInvoiceNo",
    "customer.name",
    "customer.phone",
    "items.barcode",
  ],
  tailoring: [
    "tailoringNo",
    "possOrderNo",
    "manualBillNo",
    "tailorName",
    "customer.name",
    "customer.phone",
    "items.barcode",
  ],
  alterations: [
    "alteringNo",
    "invoiceNo",
    "receiptNo",
    "tailorName",
    "customer.name",
    "customer.phone",
    "items.barcode",
  ],
  "gate-passes": ["gatePassNo", "sendTo", "items.barcode", "items.itemName"],
  returns: ["barcode"],
  "compare-bills": [
    "ginesysNumber",
    "invoiceNo",
    "orderId",
    "phone",
    "barcode",
    "location",
    "source",
  ],
};

export async function queryReport(type, reqQuery, locationScope, userId) {
  const resource = REPORT_TO_RESOURCE[type];
  if (!resource) return null;

  const filters = {};
  if (reqQuery.status) filters.status = reqQuery.status;
  if (reqQuery.stage) filters.stage = reqQuery.stage;
  if (reqQuery.phone) filters["customer.phone"] = reqQuery.phone;
  if (reqQuery.invoiceNo) filters.ginesysInvoiceNo = reqQuery.invoiceNo;
  if (reqQuery.ginesysNumber) filters.ginesysNumber = reqQuery.ginesysNumber;
  if (reqQuery.source) filters.source = reqQuery.source;
  if (reqQuery.issueByHO === "true") filters.issueByHO = true;
  if (reqQuery.issueByHO === "false") filters.issueByHO = false;

  const result = await runQueryWithEnvMediator(
    {
      resource,
      action: "list",
      search: String(reqQuery.search || "").trim(),
      searchFields: REPORT_SEARCH_FIELDS[type] || [],
      filters,
      fromDate: reqQuery.fromDate,
      toDate: reqQuery.toDate,
      sortField: reqQuery.sortField || "createdAt",
      sortDir: reqQuery.sortDir || "desc",
      page: Number(reqQuery.page || 1),
      limit: Number(reqQuery.limit || 25),
    },
    locationScope,
    userId,
  );

  const rawRows = result.data || [];
  const rows =
    type === "order-items"
      ? rawRows.flatMap((b) =>
          (b.items || []).map((it) => ({
            orderId: b.orderId,
            status: b.status,
            issueByHO: b.issueByHO,
            ...it,
          })),
        )
      : rawRows;

  return {
    rows,
    meta: result.meta,
    engine: result.engine,
    target: result.target,
  };
}
