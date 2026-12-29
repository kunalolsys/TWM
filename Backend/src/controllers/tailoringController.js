import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import {
  parseListQuery,
  sendListResponse,
  cleanLocationId,
} from "../utils/listQuery.js";

const SEARCH_FIELDS = [
  "tailoringNo",
  "possOrderNo",
  "manualBillNo",
  "tailorName",
  "customer.name",
  "customer.phone",
  "items.barcode",
];

const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "tailoringNo",
  "stage",
  "balanceAmount",
  "tailorName",
];

export const listTailoring = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.stage) filters.stage = String(req.query.stage).trim();
  if (req.query.type) filters.type = String(req.query.type).trim();
  if (req.query.tailorName) {
    filters.tailorName = { op: "contains", value: String(req.query.tailorName).trim() };
  }
  if (req.query.locationId) filters.locationId = String(req.query.locationId).trim();

  const r = await runQueryWithEnvMediator(
    {
      resource: "tailoring",
      action: "list",
      filters,
      ...q,
    },
    req.locationScope,
  );
  return sendListResponse(res, r, q.page, q.limit);
};

export const getTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "tailoring", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data) {
    return res
      .status(404)
      .json({ ok: false, message: "Tailoring order not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createTailoring = async (req, res) => {
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );

  const r = await runQueryWithEnvMediator(
    {
      resource: "tailoring",
      action: "create",
      doc: {
        ...req.body,
        locationId,
      },
    },
    req.locationScope,
  );
  return res.status(201).json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const updateTailoring = async (req, res) => {
  const doc = { ...req.body };
  if ("locationId" in doc) {
    doc.locationId = cleanLocationId(doc.locationId, null);
  }

  const r = await runQueryWithEnvMediator(
    {
      resource: "tailoring",
      action: "update",
      id: req.params.id,
      doc,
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

export const updateTailoringStage = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "tailoring",
      action: "update",
      id: req.params.id,
      doc: { stage: req.body.stage },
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

export const deleteTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "tailoring", action: "delete", id: req.params.id },
    req.locationScope,
  );
  return res.json({ ok: true, engine: r.engine, target: r.target });
};