import { createManualBillRecord } from "../services/billingService.js";
import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listManualBills = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "manual-bills", action: "list", limit: 100 },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getManualBill = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "manual-bills", action: "get", id: req.params.id },
    req.locationScope,
  );
  if (!r.data)
    return res
      .status(404)
      .json({ ok: false, message: "Manual bill not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createManualBill = async (req, res) => {
  const doc = await createManualBillRecord(
    req.body,
    req.locationScope,
    req.user.username,
  );
  res.status(201).json({ ok: true, data: doc });
};
export const updateManualBill = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "manual-bills",
      action: "update",
      id: req.params.id,
      doc: req.body,
    },
    req.locationScope,
  );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteManualBill = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    { resource: "manual-bills", action: "delete", id: req.params.id },
    req.locationScope,
  );
  res.json({ ok: true, engine: r.engine, target: r.target });
};
