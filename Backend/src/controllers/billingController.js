import { createManualBillRecord } from "../services/billingService.js";
import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";

const SEARCH_FIELDS = [
  "orderId",
  "ginesysInvoiceNo",
  "customer.name",
  "customer.phone",
  "cashierId",
  "items.barcode",
];

const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "orderId",
  "netAmount",
  "paidAmount",
  "status",
  "paymentMode",
];

export const listManualBills = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.status) filters.status = String(req.query.status).trim();
  if (req.query.paymentMode) filters.paymentMode = String(req.query.paymentMode).trim();
  if (req.query.issueByHO !== undefined && req.query.issueByHO !== "") {
    filters.issueByHO = req.query.issueByHO === "true" || req.query.issueByHO === true;
  }
  if (req.query.locationId) filters.locationId = String(req.query.locationId).trim();

  const r = await runQueryWithEnvMediator(
    {
      resource: "manual-bills",
      action: "list",
      filters,
      ...q,
    },
    req.locationScope,
  );
  return sendListResponse(res, r, q.page, q.limit);
};

export const getManualBill = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "manual-bills", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data) {
    return res
      .status(404)
      .json({ ok: false, message: "Manual bill not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createManualBill = async (req, res) => {
  const doc = await createManualBillRecord(
    req.body,
    req.locationScope,
    req.user.username,
  );
  return res.status(201).json({ ok: true, data: doc });
};

export const updateManualBill = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "manual-bills",
      action: "update",
      id: req.params.id,
      doc: req.body,
    },
    req.locationScope,
  );
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const deleteManualBill = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "manual-bills", action: "delete", id: req.params.id },
    req.locationScope,
  );
  return res.json({ ok: true, engine: r.engine, target: r.target });
};