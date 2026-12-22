import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listReturns = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "list", limit: 100 },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getReturn = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data)
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const scanReturn = async (req, res) => {
  const doc = {
    locationId: req.body.locationId || req.locationScope?.[0],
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
  res
    .status(201)
    .json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const updateReturn = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "update", id: req.params.id, doc: req.body },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteReturn = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "returns", action: "delete", id: req.params.id },
    req.locationScope,
  );
  res.json({ ok: true, engine: r.engine, target: r.target });
};
