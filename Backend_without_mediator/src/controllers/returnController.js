import { ReturnArticle } from "../models/ReturnArticle.js";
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

const SEARCH_FIELDS = ["barcode"];
const SORT_FIELDS = ["createdAt", "returnDate", "barcode", "quantity"];

export const listReturns = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "returnDate",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = {
    ...buildLocationFilter(req.locationScope, req.query.locationId),
    ...buildSearchFilter(q.search, SEARCH_FIELDS),
    ...buildDateRangeFilter(q.fromDate, q.toDate, "returnDate"),
  };
  if (req.query.barcode) {
    filter.barcode = { $regex: String(req.query.barcode).trim(), $options: "i" };
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    ReturnArticle.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    ReturnArticle.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const getReturn = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await ReturnArticle.findOne(filter).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const scanReturn = async (req, res) => {
  const doc = await ReturnArticle.create({
    locationId: cleanLocationId(
      req.body.locationId,
      req.locationScope?.[0] || req.user?.locations?.[0] || null,
    ),
    barcode: req.body.barcode,
    quantity: Number(req.body.quantity || 1),
    returnDate: req.body.returnDate
      ? new Date(req.body.returnDate)
      : new Date(),
  });
  return res.status(201).json({ ok: true, data: doc });
};

export const updateReturn = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await ReturnArticle.findOneAndUpdate(
    filter,
    { $set: req.body },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteReturn = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  await ReturnArticle.findOneAndDelete(filter);
  return res.json({ ok: true });
};
