import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import {
  parseListQuery,
  sendListResponse,
  cleanLocationId,
} from "../utils/listQuery.js";

const SEARCH_FIELDS = ["barcode"];
const SORT_FIELDS = ["createdAt", "returnDate", "barcode", "quantity"];

export const listReturns = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "returnDate",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.barcode) {
    filters.barcode = { op: "contains", value: String(req.query.barcode).trim() };
  }
  if (req.query.locationId) filters.locationId = String(req.query.locationId).trim();

  const r = await runQueryWithEnvMediator(
    {
      resource: "returns",
      action: "list",
      filters,
      ...q,
    },
    req.locationScope,
  );
  return sendListResponse(res, r, q.page, q.limit);
};

export const getReturn = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const scanReturn = async (req, res) => {
  const doc = {
    locationId: cleanLocationId(
      req.body.locationId,
      req.locationScope?.[0] || req.user?.locations?.[0] || null,
    ),
    barcode: req.body.barcode,
    quantity: Number(req.body.quantity || 1),
    returnDate: req.body.returnDate
      ? new Date(req.body.returnDate)
      : new Date(),
  };
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "create", doc },
    req.locationScope,
  );
  return res.status(201).json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const updateReturn = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "update", id: req.params.id, doc: req.body },
    req.locationScope,
  );
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const deleteReturn = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "delete", id: req.params.id },
    req.locationScope,
  );
  return res.json({ ok: true, engine: r.engine, target: r.target });
};