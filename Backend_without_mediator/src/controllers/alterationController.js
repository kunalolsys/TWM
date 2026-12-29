import { AlterationOrder } from "../models/AlterationOrder.js";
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
  "alteringNo",
  "invoiceNo",
  "receiptNo",
  "tailorName",
  "customer.name",
  "customer.phone",
  "items.barcode",
];

const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "alteringNo",
  "stage",
  "balanceAmount",
  "tailorName",
];

export const listAlterations = async (req, res) => {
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
  if (req.query.tailorName) {
    filter.tailorName = {
      $regex: String(req.query.tailorName).trim(),
      $options: "i",
    };
  }
  if (req.query.invoiceNo) filter.invoiceNo = String(req.query.invoiceNo).trim();

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    AlterationOrder.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    AlterationOrder.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const getAlteration = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await AlterationOrder.findOne(filter).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Alteration order not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const createAlteration = async (req, res) => {
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );
  const doc = await AlterationOrder.create({ ...req.body, locationId });
  return res.status(201).json({ ok: true, data: doc });
};

export const updateAlteration = async (req, res) => {
  const updateData = { ...req.body };
  if ("locationId" in updateData) {
    updateData.locationId = cleanLocationId(updateData.locationId, null);
  }
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await AlterationOrder.findOneAndUpdate(
    filter,
    { $set: updateData },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Alteration order not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const updateAlterationStage = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await AlterationOrder.findOneAndUpdate(
    filter,
    { $set: { stage: req.body.stage } },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Alteration order not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteAlteration = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  await AlterationOrder.findOneAndDelete(filter);
  return res.json({ ok: true });
};
