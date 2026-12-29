import { GatePass } from "../models/GatePass.js";
import {
  parseListQuery,
  sendListResponse,
  cleanLocationId,
} from "../utils/listQuery.js";
import {
  buildDateRangeFilter,
  buildLocationFilter,
  buildSearchFilter,
  buildSort,
} from "../utils/mongoHelper.js";

const SEARCH_FIELDS = ["gatePassNo", "sendTo", "items.barcode", "items.itemName"];
const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "gatePassNo",
  "deliveryDate",
  "status",
  "sendTo",
];

export const listGatePasses = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = {
    ...buildLocationFilter(req.locationScope, req.query.locationId),
    ...buildSearchFilter(q.search, SEARCH_FIELDS),
    ...buildDateRangeFilter(q.fromDate, q.toDate, "createdAt"),
  };
  if (req.query.status) filter.status = String(req.query.status).trim();
  if (req.query.sendTo) {
    filter.sendTo = { $regex: String(req.query.sendTo).trim(), $options: "i" };
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    GatePass.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    GatePass.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const getGatePass = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await GatePass.findOne(filter).lean();
  if (!doc) {
    return res.status(404).json({ ok: false, message: "Gate pass not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const createGatePass = async (req, res) => {
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );
  const doc = await GatePass.create({ ...req.body, locationId });
  return res.status(201).json({ ok: true, data: doc });
};

export const updateGatePass = async (req, res) => {
  const updateData = { ...req.body };
  if ("locationId" in updateData) {
    updateData.locationId = cleanLocationId(updateData.locationId, null);
  }
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await GatePass.findOneAndUpdate(
    filter,
    { $set: updateData },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res.status(404).json({ ok: false, message: "Gate pass not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteGatePass = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  await GatePass.findOneAndDelete(filter);
  return res.json({ ok: true });
};

export const listGatePassItems = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    defaultLimit: 25,
    maxLimit: 500,
  });

  const filter = {
    ...buildLocationFilter(req.locationScope, req.query.locationId),
  };
  if (req.query.status) filter.status = String(req.query.status).trim();

  const docs = await GatePass.find(filter)
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();

  let items = docs.flatMap((gp) =>
    (gp.items || []).map((it) => ({
      gatePassNo: gp.gatePassNo,
      sendTo: gp.sendTo,
      deliveryDate: gp.deliveryDate,
      status: gp.status,
      ...it,
    })),
  );

  if (q.search) {
    const s = q.search.toLowerCase();
    items = items.filter(
      (it) =>
        String(it.gatePassNo || "").toLowerCase().includes(s) ||
        String(it.sendTo || "").toLowerCase().includes(s) ||
        String(it.barcode || "").toLowerCase().includes(s) ||
        String(it.itemName || "").toLowerCase().includes(s),
    );
  }

  const total = items.length;
  const start = (q.page - 1) * q.limit;
  const paged = items.slice(start, start + q.limit);

  return sendListResponse(res, paged, total, q.page, q.limit);
};
