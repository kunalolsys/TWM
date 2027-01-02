import { ManualBill } from "../models/ManualBill.js";
import { buildCsv } from "../utils/csvHelper.js";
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

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayFilter = { ...locFilter, createdAt: { $gte: todayStart } };

  const [
    bills,
    tailoring,
    alterations,
    gatePasses,
    returnsCount,
    // Actionable / pending counts
    pendingBills,
    openTailoring,
    openAlterations,
    dispatchedGatePasses,
    // Today's counts
    todayBills,
    todayTailoring,
    todayAlterations,
    // Revenue summary (Manual Bills)
    revenueAgg,
    todayRevenueAgg,
    // Stage breakdowns
    tailoringByStage,
    alterationsByStage,
    // Recent activity
    recentBills,
    recentGatePasses,
  ] = await Promise.all([
    ManualBill.countDocuments(locFilter),
    TailoringOrder.countDocuments(locFilter),
    AlterationOrder.countDocuments(locFilter),
    GatePass.countDocuments(locFilter),
    ReturnArticle.countDocuments(locFilter),

    ManualBill.countDocuments({ ...locFilter, status: "Pending" }),
    TailoringOrder.countDocuments({ ...locFilter, stage: { $ne: "delivered" } }),
    AlterationOrder.countDocuments({ ...locFilter, stage: { $ne: "delivered" } }),
    GatePass.countDocuments({ ...locFilter, status: "Dispatched" }),

    ManualBill.countDocuments(todayFilter),
    TailoringOrder.countDocuments(todayFilter),
    AlterationOrder.countDocuments(todayFilter),

    ManualBill.aggregate([
      { $match: locFilter },
      {
        $group: {
          _id: null,
          totalNet: { $sum: { $ifNull: ["$netAmount", 0] } },
          totalPaid: { $sum: { $ifNull: ["$paidAmount", 0] } },
          totalAdvance: { $sum: { $ifNull: ["$advanceAmount", 0] } },
        },
      },
    ]),
    ManualBill.aggregate([
      { $match: todayFilter },
      {
        $group: {
          _id: null,
          totalNet: { $sum: { $ifNull: ["$netAmount", 0] } },
          totalPaid: { $sum: { $ifNull: ["$paidAmount", 0] } },
        },
      },
    ]),

    TailoringOrder.aggregate([
      { $match: locFilter },
      { $group: { _id: "$stage", count: { $sum: 1 } } },
    ]),
    AlterationOrder.aggregate([
      { $match: locFilter },
      { $group: { _id: "$stage", count: { $sum: 1 } } },
    ]),

    ManualBill.find(locFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .select("orderId customer netAmount status createdAt")
      .lean(),
    GatePass.find(locFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .select("gatePassNo sendTo status deliveryDate createdAt")
      .lean(),
  ]);

  const totalRev = revenueAgg[0] || { totalNet: 0, totalPaid: 0, totalAdvance: 0 };
  const todayRev = todayRevenueAgg[0] || { totalNet: 0, totalPaid: 0 };

  const mapStages = (arr) =>
    arr.reduce((acc, cur) => {
      acc[cur._id || "unknown"] = cur.count;
      return acc;
    }, {});

  return res.json({
    ok: true,
    data: {
      kpis: {
        bills,
        tailoring,
        alterations,
        gatePasses,
        returnsCount,
      },
      pending: {
        pendingBills,
        openTailoring,
        openAlterations,
        dispatchedGatePasses,
      },
      today: {
        bills: todayBills,
        tailoring: todayTailoring,
        alterations: todayAlterations,
        revenue: todayRev.totalNet,
        collected: todayRev.totalPaid,
      },
      revenue: {
        totalNet: totalRev.totalNet,
        totalPaid: totalRev.totalPaid,
        totalAdvance: totalRev.totalAdvance,
        totalDue: Math.max(0, totalRev.totalNet - totalRev.totalPaid),
      },
      stages: {
        tailoring: mapStages(tailoringByStage),
        alterations: mapStages(alterationsByStage),
      },
      recent: {
        bills: recentBills,
        gatePasses: recentGatePasses,
      },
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
    ...(resource !== "compare-bills"
      ? buildLocationFilter(req.locationScope)
      : {}),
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


const REPORT_CSV_COLUMNS = {
  "manual-bills": [
    { header: "Order ID", key: "orderId" },
    { header: "Status", key: "status" },
    { header: "Customer Name", value: (r) => r.customer?.name || "" },
    { header: "Customer Phone", value: (r) => r.customer?.phone || "" },
    { header: "Customer Email", value: (r) => r.customer?.email || "" },
    { header: "Net Amount", key: "netAmount" },
    { header: "Paid Amount", key: "paidAmount" },
    { header: "Advance Amount", key: "advanceAmount" },
    { header: "Payment Mode", key: "paymentMode" },
    { header: "Cashier ID", key: "cashierId" },
    { header: "Issue By HO", key: "issueByHO" },
    { header: "Ginesys Invoice No", key: "ginesysInvoiceNo" },
    { header: "Ginesys Invoice Date", key: "ginesysInvoiceDate" },
    { header: "Items", value: (r) => r.items || [] },
    { header: "Created At", key: "createdAt" },
  ],
  "order-items": [
    { header: "Order ID", key: "orderId" },
    { header: "Status", key: "status" },
    { header: "Issue By HO", key: "issueByHO" },
    { header: "Barcode", key: "barcode" },
    { header: "Division", key: "division" },
    { header: "Section", key: "section" },
    { header: "Brand", key: "brand" },
    { header: "Lot No", key: "lotNo" },
    { header: "Size", key: "size" },
    { header: "Qty", key: "qty" },
    { header: "MRP", key: "mrp" },
    { header: "Discount", key: "discount" },
    { header: "Sale Price", key: "salePrice" },
    { header: "Sales Person", key: "salesPerson" },
    { header: "Remark", key: "remark" },
  ],
  tailoring: [
    { header: "Tailoring No", key: "tailoringNo" },
    { header: "POSS Order No", key: "possOrderNo" },
    { header: "Manual Bill No", key: "manualBillNo" },
    { header: "Type", key: "type" },
    { header: "Stage", key: "stage" },
    { header: "Tailor Name", key: "tailorName" },
    { header: "Customer Name", value: (r) => r.customer?.name || "" },
    { header: "Customer Phone", value: (r) => r.customer?.phone || "" },
    { header: "Balance Amount", key: "balanceAmount" },
    { header: "Items", value: (r) => r.items || [] },
    { header: "Booking Date", value: (r) => r.dates?.booking || null },
    { header: "Trial Date", value: (r) => r.dates?.trial || null },
    { header: "Delivery Date", value: (r) => r.dates?.delivery || null },
    { header: "Created At", key: "createdAt" },
  ],
  alterations: [
    { header: "Altering No", key: "alteringNo" },
    { header: "Invoice No", key: "invoiceNo" },
    { header: "Receipt No", key: "receiptNo" },
    { header: "Stage", key: "stage" },
    { header: "Tailor Name", key: "tailorName" },
    { header: "Customer Name", value: (r) => r.customer?.name || "" },
    { header: "Customer Phone", value: (r) => r.customer?.phone || "" },
    { header: "Balance Amount", key: "balanceAmount" },
    { header: "Measurement Details", key: "measurementDetails" },
    { header: "Items", value: (r) => r.items || [] },
    { header: "Booking Date", value: (r) => r.dates?.booking || null },
    { header: "QC Date", value: (r) => r.dates?.qc || null },
    {
      header: "Alter Delivery Date",
      value: (r) => r.dates?.alterDelivery || null,
    },
    { header: "Delivery Date", value: (r) => r.dates?.delivery || null },
    { header: "Created At", key: "createdAt" },
  ],
  "gate-passes": [
    { header: "Gate Pass No", key: "gatePassNo" },
    { header: "Send To", key: "sendTo" },
    { header: "Status", key: "status" },
    { header: "Delivery Date", key: "deliveryDate" },
    { header: "Items", value: (r) => r.items || [] },
    { header: "Created At", key: "createdAt" },
  ],
  returns: [
    { header: "Barcode", key: "barcode" },
    { header: "Quantity", key: "quantity" },
    { header: "Return Date", key: "returnDate" },
    { header: "Location ID", value: (r) => r.locationId || "" },
    { header: "Created At", key: "createdAt" },
  ],
  "compare-bills": [
    { header: "Ginesys Number", key: "ginesysNumber" },
    { header: "Ginesys Date", key: "ginesysDate" },
    { header: "Invoice No", key: "invoiceNo" },
    { header: "Order ID", key: "orderId" },
    { header: "Phone", key: "phone" },
    { header: "Location", key: "location" },
    { header: "Barcode", key: "barcode" },
    { header: "Qty", key: "qty" },
    { header: "MRP", key: "mrp" },
    { header: "Disc", key: "disc" },
    { header: "Price", key: "price" },
    { header: "Source", key: "source" },
    { header: "Created At", key: "createdAt" },
  ],
};

export const getReport = async (req, res) => {
  const isCsv = req.query.export === "csv";
  const result = await queryReport(
    req.params.type,
    req.query,
    req.locationScope,
    { exportAll: isCsv },
  );
  if (!result) {
    return res.status(404).json({ ok: false, message: "Unknown report type." });
  }
  if (isCsv) {
    const cols = REPORT_CSV_COLUMNS[req.params.type] || [];
    const csv = cols.length ? buildCsv(result.rows, cols) : toCsv(result.rows);
    const filename = `${req.params.type}-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  }
  return res.json({
    ok: true,
    data: result.rows,
    meta: result.meta,
  });
};
