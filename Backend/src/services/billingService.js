import { runQueryWithEnvMediator } from "./mediatorQueryService.js";

export async function createManualBillRecord(payload, locationScope, username) {
  const items = payload.items || [];
  const gross = items.reduce(
    (s, it) => s + Number(it.mrp || 0) * Number(it.qty || 1),
    0,
  );
  const disc = items.reduce((s, it) => s + Number(it.discount || 0), 0);
  const netAmount = Math.max(0, gross - disc);
  const locationId = payload.locationId || locationScope?.[0];
  const res = await runQueryWithEnvMediator(
    {
      resource: "manual-bills",
      action: "create",
      doc: { ...payload, locationId, netAmount, createdBy: username },
    },
    locationScope,
  );
  return res.data;
}
