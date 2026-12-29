import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";

const SEARCH_FIELDS = ["name", "code"];
const SORT_FIELDS = ["name", "code", "createdAt"];

export const listExpenseHeads = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "name",
    defaultSortDir: "asc",
    defaultLimit: 100,
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filters = {};
  if (req.query.name) {
    filters.name = { op: "contains", value: String(req.query.name).trim() };
  }
  if (req.query.isActive !== undefined && req.query.isActive !== "") {
    filters.isActive = req.query.isActive === "true" || req.query.isActive === true;
  }

  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "list",
    filters,
    ...q,
  });
  return sendListResponse(res, r, q.page, q.limit);
};

export const listExpenseHeadDropdown = async (_req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "list",
    filters: { isActive: { op: "ne", value: false } },
    sortField: "name",
    sortDir: "asc",
    page: 1,
    limit: 500,
  });

  const data = (Array.isArray(r?.data) ? r.data : []).map((e) => ({
    _id: e._id || e.id,
    name: e.name,
    code: e.code || "",
  }));

  return res.json({
    ok: true,
    data,
    engine: r.engine,
    target: r.target,
  });
};

export const getExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "get",
    id: req.params.id,
  });
  if (!r.data) {
    return res
      .status(404)
      .json({ ok: false, message: "Expense head not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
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

export const updateExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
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

export const deleteExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "delete",
    id: req.params.id,
  });
  return res.json({ ok: true, engine: r.engine, target: r.target });
};