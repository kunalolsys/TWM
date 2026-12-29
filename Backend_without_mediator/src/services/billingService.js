import { ManualBill } from "../models/ManualBill.js";

export async function createManualBillRecord(payload, locationScope, username) {
  const items = payload.items || [];
  const gross = items.reduce(
    (s, it) => s + Number(it.mrp || 0) * Number(it.qty || 1),
    0,
  );
  const disc = items.reduce((s, it) => s + Number(it.discount || 0), 0);
  const netAmount = Math.max(0, gross - disc);
  const locationId = payload.locationId || locationScope?.[0] || null;

  const doc = await ManualBill.create({
    ...payload,
    locationId,
    netAmount,
    createdBy: username,
  });
  return doc.toObject();
}
