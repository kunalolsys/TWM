import { TailoringOrder } from "../models/TailoringOrder.js";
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

const SEARCH_FIELDS = [
  "tailoringNo",
  "possOrderNo",
  "manualBillNo",
  "tailorName",
  "customer.name",
  "customer.phone",
  "items.barcode",
];

const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "tailoringNo",
  "stage",
  "balanceAmount",
  "tailorName",
];

export const listTailoring = async (req, res) => {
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
  if (req.query.stage) filter.stage = String(req.query.stage).trim();
  if (req.query.type) filter.type = String(req.query.type).trim();
  if (req.query.tailorName) {
    filter.tailorName = {
      $regex: String(req.query.tailorName).trim(),
      $options: "i",
    };
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    TailoringOrder.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    TailoringOrder.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const getTailoring = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await TailoringOrder.findOne(filter).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Tailoring order not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const createTailoring = async (req, res) => {
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );
  const doc = await TailoringOrder.create({ ...req.body, locationId });
  return res.status(201).json({ ok: true, data: doc });
};

export const updateTailoring = async (req, res) => {
  const updateData = { ...req.body };
  if ("locationId" in updateData) {
    updateData.locationId = cleanLocationId(updateData.locationId, null);
  }
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await TailoringOrder.findOneAndUpdate(
    filter,
    { $set: updateData },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Tailoring order not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const updateTailoringStage = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await TailoringOrder.findOneAndUpdate(
    filter,
    { $set: { stage: req.body.stage } },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Tailoring order not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteTailoring = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  await TailoringOrder.findOneAndDelete(filter);
  return res.json({ ok: true });
};
