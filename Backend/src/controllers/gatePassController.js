import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import {
  parseListQuery,
  sendListResponse,
  cleanLocationId,
} from "../utils/listQuery.js";

const SEARCH_FIELDS = ["gatePassNo", "sendTo", "items.barcode", "items.itemName"];
const SORT_FIELDS = ["createdAt", "updatedAt", "gatePassNo", "deliveryDate", "status", "sendTo"];

export const listGatePasses = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.status) filters.status = String(req.query.status).trim();
  if (req.query.sendTo) filters.sendTo = { op: "contains", value: String(req.query.sendTo).trim() };
  if (req.query.locationId) filters.locationId = String(req.query.locationId).trim();

  const r = await runQueryWithEnvMediator(
    {
      resource: "gate-passes",
      action: "list",
      filters,
      ...q,
    },
    req.locationScope,
  );
  return sendListResponse(res, r, q.page, q.limit);
};

export const getGatePass = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "gate-passes", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data) {
    return res.status(404).json({ ok: false, message: "Gate pass not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createGatePass = async (req, res) => {
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );

  const r = await runQueryWithEnvMediator(
    {
      resource: "gate-passes",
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

export const updateGatePass = async (req, res) => {
  const doc = { ...req.body };
  if ("locationId" in doc) {
    doc.locationId = cleanLocationId(doc.locationId, null);
  }

  const r = await runQueryWithEnvMediator(
    {
      resource: "gate-passes",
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

export const deleteGatePass = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "gate-passes", action: "delete", id: req.params.id },
    req.locationScope,
  );
  return res.json({ ok: true, engine: r.engine, target: r.target });
};

export const listGatePassItems = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    defaultLimit: 25,
    maxLimit: 500,
  });

  const filters = {};
  if (req.query.status) filters.status = String(req.query.status).trim();
  if (req.query.locationId) filters.locationId = String(req.query.locationId).trim();

  const r = await runQueryWithEnvMediator(
    {
      resource: "gate-passes",
      action: "list",
      filters,
      sortField: "createdAt",
      sortDir: "desc",
      page: 1,
      limit: 500,
    },
    req.locationScope,
  );

  let items = (Array.isArray(r.data) ? r.data : []).flatMap((gp) =>
    (gp.items || []).map((it) => ({
      gatePassNo: gp.gatePassNo,
      sendTo: gp.sendTo,
      deliveryDate: gp.deliveryDate,
      status: gp.status,
      ...it,
    })),
  );

  if (q.search) {
    const s = q.search.toLowerCase();
    items = items.filter(
      (it) =>
        String(it.gatePassNo || "").toLowerCase().includes(s) ||
        String(it.sendTo || "").toLowerCase().includes(s) ||
        String(it.barcode || "").toLowerCase().includes(s) ||
        String(it.itemName || "").toLowerCase().includes(s),
    );
  }

  const total = items.length;
  const start = (q.page - 1) * q.limit;
  const paged = items.slice(start, start + q.limit);

  return res.json({
    ok: true,
    data: paged,
    meta: {
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
    engine: r.engine,
    target: r.target,
  });
};