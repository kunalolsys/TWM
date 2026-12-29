import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import {
  parseListQuery,
  sendListResponse,
  cleanLocationId,
} from "../utils/listQuery.js";

const SEARCH_FIELDS = [
  "alteringNo",
  "invoiceNo",
  "receiptNo",
  "tailorName",
  "customer.name",
  "customer.phone",
  "items.barcode",
];

const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "alteringNo",
  "stage",
  "balanceAmount",
  "tailorName",
];

export const listAlterations = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.stage) filters.stage = String(req.query.stage).trim();
  if (req.query.tailorName) {
    filters.tailorName = {
      op: "contains",
      value: String(req.query.tailorName).trim(),
    };
  }
  if (req.query.invoiceNo)
    filters.invoiceNo = String(req.query.invoiceNo).trim();
  if (req.query.locationId)
    filters.locationId = String(req.query.locationId).trim();

  const r = await runQueryWithEnvMediator(
    {
      resource: "alterations",
      action: "list",
      filters,
      ...q,
    },
    req.locationScope,
  );
  return sendListResponse(res, r, q.page, q.limit);
};

export const getAlteration = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "alterations", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data) {
    return res
      .status(404)
      .json({ ok: false, message: "Alteration order not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createAlteration = async (req, res) => {
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );

  const r = await runQueryWithEnvMediator(
    {
      resource: "alterations",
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

export const updateAlteration = async (req, res) => {
  const doc = { ...req.body };
  if ("locationId" in doc) {
    doc.locationId = cleanLocationId(doc.locationId, null);
  }

  const r = await runQueryWithEnvMediator(
    {
      resource: "alterations",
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

export const updateAlterationStage = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "alterations",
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

export const deleteAlteration = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "alterations", action: "delete", id: req.params.id },
    req.locationScope,
  );
  return res.json({ ok: true, engine: r.engine, target: r.target });
};
