import { ManualBill } from "../models/ManualBill.js";
import { TailoringOrder } from "../models/TailoringOrder.js";
import { AlterationOrder } from "../models/AlterationOrder.js";
import { GatePass } from "../models/GatePass.js";
import { ReturnArticle } from "../models/ReturnArticle.js";
import { ReconciliationRow } from "../models/ReconciliationRow.js";
import { queryReport } from "../services/reportService.js";
import { toCsv } from "../utils/csvExporter.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";
import {
  buildDateRangeFilter,
  buildLocationFilter,
  buildSearchFilter,
  buildSort,
} from "../utils/mongoHelper.js";

const COMPARE_SEARCH_FIELDS = [
  "ginesysNumber",
  "invoiceNo",
  "orderId",
  "phone",
  "barcode",
  "location",
  "source",
];
const COMPARE_SORT_FIELDS = [
  "createdAt",
  "ginesysDate",
  "invoiceNo",
  "orderId",
  "mrp",
  "price",
];

const RESOURCE_MODELS = {
  "manual-bills": ManualBill,
  tailoring: TailoringOrder,
  alterations: AlterationOrder,
  "gate-passes": GatePass,
  returns: ReturnArticle,
  "compare-bills": ReconciliationRow,
};

export const dashboardSummary = async (req, res) => {
  const locFilter = buildLocationFilter(req.locationScope);
  const [bills, tailoring, alterations, gatePasses, returnsCount] =
    await Promise.all([
      ManualBill.countDocuments(locFilter),
      TailoringOrder.countDocuments(locFilter),
      AlterationOrder.countDocuments(locFilter),
      GatePass.countDocuments(locFilter),
      ReturnArticle.countDocuments(locFilter),
    ]);

  return res.json({
    ok: true,
    data: {
      kpis: { bills, tailoring, alterations, gatePasses, returnsCount },
    },
  });
};

export const executeQueryApi = async (req, res) => {
  const {
    resource,
    action = "list",
    id,
    filters = {},
    search = "",
    searchFields = [],
    fromDate,
    toDate,
    sortField = "createdAt",
    sortDir = "desc",
    page = 1,
    limit = 25,
    doc,
    docs,
  } = req.body || {};

  const Model = RESOURCE_MODELS[resource];
  if (!Model) {
    return res
      .status(400)
      .json({ ok: false, message: "Unsupported query resource" });
  }

  const baseFilter = {
    ...(resource !== "compare-bills" ? buildLocationFilter(req.locationScope) : {}),
    ...filters,
    ...buildSearchFilter(search, searchFields),
    ...buildDateRangeFilter(fromDate, toDate, "createdAt"),
  };

  if (action === "count") {
    const total = await Model.countDocuments(baseFilter);
    return res.json({ ok: true, data: [], meta: { total } });
  }
  if (action === "get") {
    const data = id
      ? await Model.findOne({ _id: id, ...baseFilter }).lean()
      : await Model.findOne(baseFilter).lean();
    return res.json({ ok: true, data });
  }
  if (action === "create") {
    const created = await Model.create(doc || {});
    return res.status(201).json({ ok: true, data: created });
  }
  if (action === "insertMany") {
    const inserted = await Model.insertMany(docs || []);
    return res.status(201).json({
      ok: true,
      data: inserted,
      meta: { inserted: inserted.length },
    });
  }
  if (action === "update") {
    const updated = await Model.findOneAndUpdate(
      id ? { _id: id, ...baseFilter } : baseFilter,
      { $set: doc || {} },
      { new: true, runValidators: true },
    ).lean();
    return res.json({ ok: true, data: updated });
  }
  if (action === "delete") {
    await Model.findOneAndDelete(id ? { _id: id, ...baseFilter } : baseFilter);
    return res.json({ ok: true });
  }

  const safePage = Math.max(1, Number(page || 1));
  const safeLimit = Math.min(500, Math.max(1, Number(limit || 25)));
  const [rows, total] = await Promise.all([
    Model.find(baseFilter)
      .sort(buildSort(sortField, sortDir))
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Model.countDocuments(baseFilter),
  ]);

  return sendListResponse(res, rows, total, safePage, safeLimit);
};

export const listCompareBills = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    defaultLimit: 50,
    allowedSortFields: COMPARE_SORT_FIELDS,
    searchFields: COMPARE_SEARCH_FIELDS,
  });

  const filter = {
    ...buildSearchFilter(q.search, COMPARE_SEARCH_FIELDS),
    ...buildDateRangeFilter(q.fromDate, q.toDate, "createdAt"),
  };
  if (req.query.source) filter.source = String(req.query.source).trim();
  if (req.query.location) filter.location = String(req.query.location).trim();

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    ReconciliationRow.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    ReconciliationRow.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const updateCompareBill = async (req, res) => {
  const doc = await ReconciliationRow.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res.status(404).json({ ok: false, message: "Record not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteCompareBill = async (req, res) => {
  await ReconciliationRow.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
};

export const importCompareBills = async (req, res) => {
  const inserted = await ReconciliationRow.insertMany(req.body.rows || []);
  return res.status(201).json({
    ok: true,
    data: { inserted: inserted.length },
  });
};

export const getReport = async (req, res) => {
  const result = await queryReport(
    req.params.type,
    req.query,
    req.locationScope,
  );
  if (!result) {
    return res
      .status(404)
      .json({ ok: false, message: "Unknown report type." });
  }
  if (req.query.export === "csv") {
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${req.params.type}-report.csv"`,
    );
    return res.send(toCsv(result.rows));
  }
  return res.json({
    ok: true,
    data: result.rows,
    meta: result.meta,
  });
};
