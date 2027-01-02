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
import { buildCsv } from "../utils/csvHelper.js";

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

// Shared filter builder — list aur export dono isi ko use karenge
function buildTailoringFilter(req, q) {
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
  return filter;
}

export const listTailoring = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = buildTailoringFilter(req, q);
  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    TailoringOrder.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    TailoringOrder.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

// ✅ Dedicated CSV Export (active filters ke saath, bina pagination limit ke)
export const exportTailoringCsv = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = buildTailoringFilter(req, q);
  const sort = buildSort(q.sortField, q.sortDir);

  const rows = await TailoringOrder.find(filter).sort(sort).lean();

  const csvColumns = [
    { header: "Tailoring No", key: "tailoringNo" },
    { header: "POSS Order No", key: "possOrderNo" },
    { header: "Manual Bill No", key: "manualBillNo" },
    { header: "Type", key: "type" },
    { header: "Stage", key: "stage" },
    { header: "Tailor Name", key: "tailorName" },
    { header: "Customer Name", value: (r) => r.customer?.name || "" },
    { header: "Customer Phone", value: (r) => r.customer?.phone || "" },
    { header: "Customer Email", value: (r) => r.customer?.email || "" },
    { header: "Customer Address", value: (r) => r.customer?.address || "" },
    { header: "Balance Amount", key: "balanceAmount" },
    { header: "Measurement Details", key: "measurementDetails" },
    { header: "Items", value: (r) => r.items || [] },
    { header: "Booking Date", value: (r) => r.dates?.booking || null },
    {
      header: "Stitching Completed",
      value: (r) => r.dates?.stitchingCompleted || null,
    },
    { header: "Trial Date", value: (r) => r.dates?.trial || null },
    {
      header: "Trial Completed",
      value: (r) => r.dates?.trialCompleted || null,
    },
    {
      header: "Restitching Completed",
      value: (r) => r.dates?.restitchingCompleted || null,
    },
    {
      header: "Finishing Completed",
      value: (r) => r.dates?.finishingCompleted || null,
    },
    { header: "Delivery Date", value: (r) => r.dates?.delivery || null },
    { header: "Delivered Date", value: (r) => r.dates?.delivered || null },
    { header: "Created At", key: "createdAt" },
    { header: "Updated At", key: "updatedAt" },
  ];

  const csv = buildCsv(rows, csvColumns);
  const filename = `tailoring-${new Date().toISOString().slice(0, 10)}.csv`;

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
};

// ✅ Dedicated Import Endpoint
export const importTailoring = async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    return res.status(400).json({ ok: false, message: "No rows provided" });
  }

  const defaultLocId = cleanLocationId(
    req.body?.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );

  const ops = rows
    .filter((r) => r?.tailoringNo)
    .map((r) => ({
      updateOne: {
        filter: { tailoringNo: String(r.tailoringNo).trim() },
        update: {
          $set: {
            locationId: cleanLocationId(r.locationId, defaultLocId),
            possOrderNo: r.possOrderNo || "",
            manualBillNo: r.manualBillNo || "",
            tailorName: r.tailorName || "",
            type: r.type || "Trial And Delivery",
            customer: {
              name: r.customerName || r.customer?.name || "",
              phone: r.customerPhone || r.customer?.phone || "",
              email: r.customerEmail || r.customer?.email || "",
              address: r.customerAddress || r.customer?.address || "",
            },
            balanceAmount: Number(r.balanceAmount || 0),
            measurementDetails: r.measurementDetails || "",
            stage: r.stage || "booked",
          },
        },
        upsert: true,
      },
    }));

  if (ops.length === 0) {
    return res
      .status(400)
      .json({ ok: false, message: "No valid rows with tailoringNo found" });
  }

  const result = await TailoringOrder.bulkWrite(ops);
  return res.json({
    ok: true,
    message: `Imported ${ops.length} tailoring record(s)`,
    data: {
      inserted: result.upsertedCount,
      updated: result.modifiedCount,
    },
  });
};
export const getTailoring = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };

  const doc = await TailoringOrder.findOne(filter)
    .populate("locationId", "name")
    .lean();

  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Tailoring order not found" });
  }

  return res.json({
    ok: true,
    data: {
      ...doc,
      locationName: doc.locationId?.name || "",
    },
  });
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
