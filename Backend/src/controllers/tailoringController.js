import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "tailoring", action: "list", limit: 100 },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "tailoring", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data)
    return res
      .status(404)
      .json({ ok: false, message: "Tailoring order not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "tailoring",
      action: "create",
      doc: {
        ...req.body,
        locationId: req.body.locationId || req.locationScope?.[0],
      },
    },
    req.locationScope,
  );
  res
    .status(201)
    .json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const updateTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "tailoring",
      action: "update",
      id: req.params.id,
      doc: req.body,
    },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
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
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteTailoring = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "tailoring", action: "delete", id: req.params.id },
    req.locationScope,
  );
  res.json({ ok: true, engine: r.engine, target: r.target });
};
