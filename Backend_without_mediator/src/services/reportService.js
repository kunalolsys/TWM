import { ManualBill } from "../models/ManualBill.js";
import { TailoringOrder } from "../models/TailoringOrder.js";
import { AlterationOrder } from "../models/AlterationOrder.js";
import { GatePass } from "../models/GatePass.js";
import { ReturnArticle } from "../models/ReturnArticle.js";
import { ReconciliationRow } from "../models/ReconciliationRow.js";
import {
  buildDateRangeFilter,
  buildLocationFilter,
  buildSearchFilter,
  buildSort,
} from "../utils/mongoHelper.js";

const REPORT_MODELS = {
  "manual-bills": ManualBill,
  "order-items": ManualBill,
  tailoring: TailoringOrder,
  alterations: AlterationOrder,
  "gate-passes": GatePass,
  returns: ReturnArticle,
  "compare-bills": ReconciliationRow,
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

export async function queryReport(type, reqQuery, locationScope) {
  const Model = REPORT_MODELS[type];
  if (!Model) return null;

  const filter = {
    ...(type !== "compare-bills" ? buildLocationFilter(locationScope) : {}),
    ...buildSearchFilter(reqQuery.search, REPORT_SEARCH_FIELDS[type] || []),
    ...buildDateRangeFilter(
      reqQuery.fromDate,
      reqQuery.toDate,
      type === "returns" ? "returnDate" : "createdAt",
    ),
  };

  if (reqQuery.status) filter.status = reqQuery.status;
  if (reqQuery.stage) filter.stage = reqQuery.stage;
  if (reqQuery.phone) filter["customer.phone"] = reqQuery.phone;
  if (reqQuery.invoiceNo) filter.ginesysInvoiceNo = reqQuery.invoiceNo;
  if (reqQuery.ginesysNumber) filter.ginesysNumber = reqQuery.ginesysNumber;
  if (reqQuery.source) filter.source = reqQuery.source;
  if (reqQuery.issueByHO === "true") filter.issueByHO = true;
  if (reqQuery.issueByHO === "false") filter.issueByHO = false;

  const page = Math.max(1, Number(reqQuery.page || 1));
  const limit = Math.min(500, Math.max(1, Number(reqQuery.limit || 25)));
  const sort = buildSort(reqQuery.sortField || "createdAt", reqQuery.sortDir || "desc");
  const skip = (page - 1) * limit;

  const [rawRows, total] = await Promise.all([
    Model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Model.countDocuments(filter),
  ]);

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
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
