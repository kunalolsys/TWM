import { ManualBill } from "../models/ManualBill.js";
import { createManualBillRecord } from "../services/billingService.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";
import {
  buildDateRangeFilter,
  buildLocationFilter,
  buildSearchFilter,
  buildSort,
} from "../utils/mongoHelper.js";

const SEARCH_FIELDS = [
  "orderId",
  "ginesysInvoiceNo",
  "customer.name",
  "customer.phone",
  "cashierId",
  "items.barcode",
];

const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "orderId",
  "netAmount",
  "paidAmount",
  "status",
  "paymentMode",
];

export const listManualBills = async (req, res) => {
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
  if (req.query.paymentMode) filter.paymentMode = String(req.query.paymentMode).trim();
  if (req.query.issueByHO !== undefined && req.query.issueByHO !== "") {
    filter.issueByHO = req.query.issueByHO === "true" || req.query.issueByHO === true;
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    ManualBill.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    ManualBill.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};
export const getManualBill = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };

  const doc = await ManualBill.findOne(filter)
    .populate("locationId", "name")
    .lean();

  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Manual bill not found" });
  }

  return res.json({
    ok: true,
    data: {
      ...doc,
      locationName: doc.locationId?.name || "",
    },
  });
};
export const createManualBill = async (req, res) => {
  const doc = await createManualBillRecord(
    req.body,
    req.locationScope,
    req.user.username,
  );
  return res.status(201).json({ ok: true, data: doc });
};

export const updateManualBill = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  const doc = await ManualBill.findOneAndUpdate(
    filter,
    { $set: req.body },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Manual bill not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteManualBill = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };
  await ManualBill.findOneAndDelete(filter);
  return res.json({ ok: true });
};
