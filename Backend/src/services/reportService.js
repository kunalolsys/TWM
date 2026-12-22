import { runQueryWithEnvMediator } from "./mediatorQueryService.js";

const REPORT_TO_RESOURCE = {
  "manual-bills": "manual-bills",
  "order-items": "manual-bills",
  tailoring: "tailoring",
  alterations: "alterations",
  "gate-passes": "gate-passes",
  returns: "returns",
  "compare-bills": "compare-bills",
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
      search: reqQuery.search,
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
