import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listGatePasses = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "gate-passes", action: "list", limit: 100 },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getGatePass = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "gate-passes", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data)
    return res.status(404).json({ ok: false, message: "Gate pass not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createGatePass = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "gate-passes",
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
export const updateGatePass = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "gate-passes",
      action: "update",
      id: req.params.id,
      doc: req.body,
    },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteGatePass = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "gate-passes", action: "delete", id: req.params.id },
    req.locationScope,
  );
  res.json({ ok: true, engine: r.engine, target: r.target });
};
export const listGatePassItems = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "gate-passes", action: "list", limit: 500 },
    req.locationScope,
  );
  const items = (r.data || []).flatMap((gp) =>
    (gp.items || []).map((it) => ({
      gatePassNo: gp.gatePassNo,
      sendTo: gp.sendTo,
      deliveryDate: gp.deliveryDate,
      ...it,
    })),
  );
  res.json({
    ok: true,
    data: items,
    meta: { total: items.length, page: 1, limit: items.length || 25 },
    engine: r.engine,
    target: r.target,
  });
};
