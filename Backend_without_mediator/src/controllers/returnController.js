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
  isValidObjectId,
} from "../utils/mongoHelper.js";
import { buildCsv } from "../utils/csvHelper.js";

const SEARCH_FIELDS = ["barcode", "returnNo", "reason", "remark"];
const SORT_FIELDS = [
  "createdAt",
  "returnDate",
  "returnNo",
  "barcode",
  "quantity",
  "status",
];

function generateReturnNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(
    2,
    "0",
  )}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RET-${ymd}-${rand}`;
}

// Shared filter builder — list aur export dono isi ko use karenge
function buildReturnFilter(req, q) {
  const filter = {
    isDeleted: { $ne: true },
    ...buildLocationFilter(req.locationScope, req.query.locationId),
    ...buildSearchFilter(q.search, SEARCH_FIELDS),
    ...buildDateRangeFilter(q.fromDate, q.toDate, "returnDate"),
  };

  if (req.query.barcode) {
    filter.barcode = {
      $regex: String(req.query.barcode).trim(),
      $options: "i",
    };
  }
  if (req.query.status) {
    filter.status = String(req.query.status).trim();
  }
  if (req.query.reason) {
    filter.reason = String(req.query.reason).trim();
  }
  if (req.query.condition) {
    filter.condition = String(req.query.condition).trim();
  }

  return filter;
}

export const listReturns = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "returnDate",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = buildReturnFilter(req, q);
  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    ReturnArticle.find(filter)
      .populate("locationId", "name code")
      .populate("scannedBy", "username email")
      .sort(sort)
      .skip(skip)
      .limit(q.limit)
      .lean(),
    ReturnArticle.countDocuments(filter),
  ]);

  const data = rows.map((r) => ({
    ...r,
    locationName: r.locationId?.name || "",
    scannedByName: r.scannedBy?.username || "",
  }));

  return sendListResponse(res, data, total, q.page, q.limit);
};

// ✅ Dedicated CSV Export (active filters ke saath, bina pagination limit ke)
export const exportReturnsCsv = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "returnDate",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = buildReturnFilter(req, q);
  const sort = buildSort(q.sortField, q.sortDir);

  const rows = await ReturnArticle.find(filter)
    .populate("locationId", "name")
    .populate("scannedBy", "username")
    .sort(sort)
    .lean();

  const csvColumns = [
    { header: "Return No", key: "returnNo" },
    { header: "Barcode", key: "barcode" },
    { header: "Quantity", key: "quantity" },
    { header: "Reason", key: "reason" },
    { header: "Condition", key: "condition" },
    { header: "Status", key: "status" },
    { header: "Remark", key: "remark" },
    { header: "Return Date", key: "returnDate" },
    { header: "Location", value: (r) => r.locationId?.name || "" },
    { header: "Scanned By", value: (r) => r.scannedBy?.username || "" },
    { header: "Created At", key: "createdAt" },
    { header: "Updated At", key: "updatedAt" },
  ];

  const csv = buildCsv(rows, csvColumns);
  const filename = `returns-${new Date().toISOString().slice(0, 10)}.csv`;

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
};

// ✅ Dedicated Import Endpoint
export const importReturns = async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    return res.status(400).json({ ok: false, message: "No rows provided" });
  }

  const defaultLocId = cleanLocationId(
    req.body?.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );
  const userId = req.user?._id || req.user?.id || null;

  const docs = rows
    .filter((r) => r?.barcode)
    .map((r) => ({
      returnNo: r.returnNo ? String(r.returnNo).trim() : generateReturnNo(),
      locationId: cleanLocationId(r.locationId, defaultLocId),
      barcode: String(r.barcode).trim().toUpperCase(),
      quantity: Math.max(1, Number(r.quantity || 1)),
      returnDate: r.returnDate ? new Date(r.returnDate) : new Date(),
      reason: r.reason ? String(r.reason).trim() : "Customer Return",
      condition: r.condition === "damaged" ? "damaged" : "resellable",
      status: "pending",
      remark: r.remark ? String(r.remark).trim() : "",
      scannedBy: userId,
      isDeleted: false,
    }));

  if (docs.length === 0) {
    return res
      .status(400)
      .json({ ok: false, message: "No valid rows with barcode found" });
  }

  const inserted = await ReturnArticle.insertMany(docs);
  return res.json({
    ok: true,
    message: `Imported ${inserted.length} return record(s)`,
    data: { inserted: inserted.length },
  });
};

export const getReturn = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }

  const filter = {
    _id: req.params.id,
    isDeleted: { $ne: true },
    ...buildLocationFilter(req.locationScope),
  };

  const doc = await ReturnArticle.findOne(filter)
    .populate("locationId", "name code")
    .populate("scannedBy", "username email")
    .lean();

  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }

  return res.json({
    ok: true,
    data: {
      ...doc,
      locationName: doc.locationId?.name || "",
      scannedByName: doc.scannedBy?.username || "",
    },
  });
};

export const scanReturn = async (req, res) => {
  const userId = req.user?._id || req.user?.id || null;
  const barcode = String(req.body.barcode || "")
    .trim()
    .toUpperCase();
  const locationId = cleanLocationId(
    req.body.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );
  const returnDate = req.body.returnDate
    ? new Date(req.body.returnDate)
    : new Date();
  const condition = req.body.condition || "resellable";
  const quantity = Math.max(1, Number(req.body.quantity || 1));

  // Same-day duplicate check (unless user explicitly chooses to force or merge)
  const startOfDay = new Date(returnDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(returnDate);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const existing = await ReturnArticle.findOne({
    isDeleted: { $ne: true },
    barcode,
    locationId,
    condition,
    returnDate: { $gte: startOfDay, $lte: endOfDay },
  });

  // Option 1: Auto-merge quantity if frontend sends mergeDuplicate: true
  if (existing && req.body.mergeDuplicate) {
    existing.quantity += quantity;
    if (req.body.remark) {
      existing.remark = existing.remark
        ? `${existing.remark} | ${req.body.remark.trim()}`
        : req.body.remark.trim();
    }
    await existing.save();
    return res.status(200).json({ ok: true, merged: true, data: existing });
  }

  // Option 2: Warn if duplicate found and neither merge nor force is set
  if (existing && !req.body.forceCreate) {
    return res.status(409).json({
      ok: false,
      code: "DUPLICATE_RETURN",
      message: `Barcode ${barcode} is already scanned today (Qty: ${existing.quantity}).`,
      existingId: existing._id,
      existingQty: existing.quantity,
    });
  }

  const doc = await ReturnArticle.create({
    returnNo: generateReturnNo(),
    locationId,
    barcode,
    quantity,
    returnDate,
    reason: req.body.reason || "Customer Return",
    condition,
    status: "pending",
    remark: String(req.body.remark || "").trim(),
    scannedBy: userId,
    isDeleted: false,
  });

  return res.status(201).json({ ok: true, data: doc });
};

export const updateReturn = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }

  const payload = { ...req.body };

  // Security: prevent overwriting internal audit fields
  delete payload.returnNo;
  delete payload.scannedBy;
  delete payload.isDeleted;
  delete payload.deletedAt;
  delete payload.deletedBy;

  if (payload.barcode) {
    payload.barcode = String(payload.barcode).trim().toUpperCase();
  }
  if (payload.returnDate) {
    payload.returnDate = new Date(payload.returnDate);
  }
  if (typeof payload.remark === "string") {
    payload.remark = payload.remark.trim();
  }

  const filter = {
    _id: req.params.id,
    isDeleted: { $ne: true },
    ...buildLocationFilter(req.locationScope),
  };

  const doc = await ReturnArticle.findOneAndUpdate(
    filter,
    { $set: payload },
    { new: true, runValidators: true },
  )
    .populate("locationId", "name code")
    .populate("scannedBy", "username email")
    .lean();

  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }

  return res.json({
    ok: true,
    data: {
      ...doc,
      locationName: doc.locationId?.name || "",
      scannedByName: doc.scannedBy?.username || "",
    },
  });
};

export const deleteReturn = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }

  const deletedBy = req.user?._id || req.user?.id || null;
  const deletedAt = new Date();

  const filter = {
    _id: req.params.id,
    isDeleted: { $ne: true },
    ...buildLocationFilter(req.locationScope),
  };

  const doc = await ReturnArticle.findOneAndUpdate(
    filter,
    {
      $set: {
        isDeleted: true,
        deletedAt,
        deletedBy,
      },
    },
    { new: true },
  ).lean();

  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Return article not found" });
  }

  return res.json({
    ok: true,
    message: "Return entry soft deleted successfully",
    deletedAt,
    deletedBy,
  });
};
