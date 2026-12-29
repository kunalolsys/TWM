import { runQueryWithEnvMediator } from "../services/mediatorClient.js";

export const listTerms = async (req, res) => {
  const filters = req.query.kind ? { kind: req.query.kind } : {};
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "list",
    filters,
    sortField: "name",
    sortDir: "asc",
    limit: 300,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "get",
    id: req.params.id,
  });
  if (!r.data)
    return res.status(404).json({ ok: false, message: "Term not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "create",
    doc: req.body,
  });
  res
    .status(201)
    .json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const updateTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "update",
    id: req.params.id,
    doc: req.body,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteTerm = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "delete",
    id: req.params.id,
  });
  res.json({ ok: true, engine: r.engine, target: r.target });
};
export const listTermDropdown = async (req, res) => {
  const filters = { isActive: { op: "ne", value: false } };
  if (req.query.kind) filters.kind = req.query.kind;

  const r = await runQueryWithEnvMediator({
    resource: "terms",
    action: "list",
    filters,
    sortField: "name",
    sortDir: "asc",
    limit: 500,
  });

  const data = (Array.isArray(r?.data) ? r.data : []).map((t) => ({
    _id: t._id || t.id,
    name: t.name,
    kind: t.kind,
  }));

  res.json({ ok: true, data, engine: r.engine, target: r.target });
};
