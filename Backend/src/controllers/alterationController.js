import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listAlterations = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "alterations", action: "list", limit: 100 },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getAlteration = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "alterations", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data)
    return res
      .status(404)
      .json({ ok: false, message: "Alteration order not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createAlteration = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "alterations",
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
export const updateAlteration = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "alterations",
      action: "update",
      id: req.params.id,
      doc: req.body,
    },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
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
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteAlteration = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "alterations", action: "delete", id: req.params.id },
    req.locationScope,
  );
  res.json({ ok: true, engine: r.engine, target: r.target });
};
