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
import { buildCsv } from "../utils/csvHelper.js";

const SEARCH_FIELDS = [
  "gatePassNo",
  "sendTo",
  "items.barcode",
  "items.itemName",
];
const SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "gatePassNo",
  "deliveryDate",
  "status",
  "sendTo",
];

// Shared filter builder — list aur export dono isi ko use karenge
function buildGatePassFilter(req, q) {
  const filter = {
    ...buildLocationFilter(req.locationScope, req.query.locationId),
    ...buildSearchFilter(q.search, SEARCH_FIELDS),
    ...buildDateRangeFilter(q.fromDate, q.toDate, "createdAt"),
  };
  if (req.query.status) filter.status = String(req.query.status).trim();
  if (req.query.sendTo) {
    filter.sendTo = { $regex: String(req.query.sendTo).trim(), $options: "i" };
  }
  return filter;
}

export const listGatePasses = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = buildGatePassFilter(req, q);
  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    GatePass.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    GatePass.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

// ✅ Dedicated CSV Export (active filters ke saath, bina pagination limit ke)
export const exportGatePassesCsv = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = buildGatePassFilter(req, q);
  const sort = buildSort(q.sortField, q.sortDir);

  const rows = await GatePass.find(filter).sort(sort).lean();

  const csvColumns = [
    { header: "Gate Pass No", key: "gatePassNo" },
    { header: "Send To", key: "sendTo" },
    { header: "Status", key: "status" },
    { header: "Delivery Date", key: "deliveryDate" },
    { header: "Items", value: (r) => r.items || [] },
    { header: "Created At", key: "createdAt" },
    { header: "Updated At", key: "updatedAt" },
  ];

  const csv = buildCsv(rows, csvColumns);
  const filename = `gate-passes-${new Date().toISOString().slice(0, 10)}.csv`;

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
};

// ✅ Dedicated Import Endpoint
export const importGatePasses = async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    return res.status(400).json({ ok: false, message: "No rows provided" });
  }

  const defaultLocId = cleanLocationId(
    req.body?.locationId,
    req.locationScope?.[0] || req.user?.locations?.[0] || null,
  );

  const ops = rows
    .filter((r) => r?.gatePassNo)
    .map((r) => ({
      updateOne: {
        filter: { gatePassNo: String(r.gatePassNo).trim() },
        update: {
          $set: {
            locationId: cleanLocationId(r.locationId, defaultLocId),
            sendTo: r.sendTo || "",
            status: r.status || "Dispatched",
            deliveryDate: r.deliveryDate ? new Date(r.deliveryDate) : undefined,
          },
        },
        upsert: true,
      },
    }));

  if (ops.length === 0) {
    return res
      .status(400)
      .json({ ok: false, message: "No valid rows with gatePassNo found" });
  }

  const result = await GatePass.bulkWrite(ops);
  return res.json({
    ok: true,
    message: `Imported ${ops.length} gate pass record(s)`,
    data: {
      inserted: result.upsertedCount,
      updated: result.modifiedCount,
    },
  });
};

export const getGatePass = async (req, res) => {
  const filter = {
    _id: req.params.id,
    ...buildLocationFilter(req.locationScope),
  };

  const doc = await GatePass.findOne(filter)
    .populate("locationId", "name") // Location collection se sirf name laayega
    .lean();

  if (!doc) {
    return res.status(404).json({ ok: false, message: "Gate pass not found" });
  }

  return res.json({
    ok: true,
    data: {
      ...doc,
      locationName: doc.locationId?.name || "",
    },
  });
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
        String(it.gatePassNo || "")
          .toLowerCase()
          .includes(s) ||
        String(it.sendTo || "")
          .toLowerCase()
          .includes(s) ||
        String(it.barcode || "")
          .toLowerCase()
          .includes(s) ||
        String(it.itemName || "")
          .toLowerCase()
          .includes(s),
    );
  }

  const total = items.length;
  const start = (q.page - 1) * q.limit;
  const paged = items.slice(start, start + q.limit);

  return sendListResponse(res, paged, total, q.page, q.limit);
};
