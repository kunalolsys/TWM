import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";

const SEARCH_FIELDS = ["name", "relations"];
const SORT_FIELDS = ["name", "kind", "createdAt", "updatedAt"];

export const listTerms = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "name",
    defaultSortDir: "asc",
    defaultLimit: 100,
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.kind) filters.kind = String(req.query.kind).trim();
  if (req.query.isActive !== undefined && req.query.isActive !== "") {
    filters.isActive = req.query.isActive === "true" || req.query.isActive === true;
  }

  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "list",
    filters,
    ...q,
  });
  return sendListResponse(res, r, q.page, q.limit);
};

export const listTermDropdown = async (req, res) => {
  const filters = { isActive: { op: "ne", value: false } };
  if (req.query.kind) filters.kind = String(req.query.kind).trim();

  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "list",
    filters,
    sortField: "name",
    sortDir: "asc",
    page: 1,
    limit: 500,
  });

  const data = (Array.isArray(r?.data) ? r.data : []).map((t) => ({
    _id: t._id || t.id,
    name: t.name,
    kind: t.kind,
  }));

  return res.json({
    ok: true,
    data,
    engine: r.engine,
    target: r.target,
  });
};

export const getTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "get",
    id: req.params.id,
  });
  if (!r.data) {
    return res.status(404).json({ ok: false, message: "Term not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "create",
    doc: req.body,
  });
  return res.status(201).json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const updateTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "update",
    id: req.params.id,
    doc: req.body,
  });
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const deleteTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "delete",
    id: req.params.id,
  });
  return res.json({ ok: true, engine: r.engine, target: r.target });
};