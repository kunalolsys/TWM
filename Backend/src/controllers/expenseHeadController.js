import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listExpenseHeads = async (req, res) => {
  const filters = req.query.name
    ? { name: { op: "contains", value: req.query.name } }
    : {};
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "list",
    filters,
    sortField: "name",
    sortDir: "asc",
    limit: 300,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "get",
    id: req.params.id,
  });
  if (!r.data)
    return res
      .status(404)
      .json({ ok: false, message: "Expense head not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "create",
    doc: req.body,
  });
  res
    .status(201)
    .json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const updateExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "update",
    id: req.params.id,
    doc: req.body,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteExpenseHead = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "expense-heads",
    action: "delete",
    id: req.params.id,
  });
  res.json({ ok: true, engine: r.engine, target: r.target });
};
