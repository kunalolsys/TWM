import { queryReport } from "../services/reportService.js";
import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";
import { toCsv } from "../utils/csvExporter.js";

export const dashboardSummary = async (req, res) => {
  const [bills, tailoring, alterations, gatePasses, returnsCount] =
    await Promise.all([
      runQueryWithEnvMediator(
        { resource: "manual-bills", action: "count" },
        req.locationScope,
      ),
      runQueryWithEnvMediator(
        { resource: "tailoring", action: "count" },
        req.locationScope,
      ),
      runQueryWithEnvMediator(
        { resource: "alterations", action: "count" },
        req.locationScope,
      ),
      runQueryWithEnvMediator(
        { resource: "gate-passes", action: "count" },
        req.locationScope,
      ),
      runQueryWithEnvMediator(
        { resource: "returns", action: "count" },
        req.locationScope,
      ),
    ]);
  res.json({
    ok: true,
    data: {
      kpis: {
        bills: bills.meta?.total || 0,
        tailoring: tailoring.meta?.total || 0,
        alterations: alterations.meta?.total || 0,
        gatePasses: gatePasses.meta?.total || 0,
        returnsCount: returnsCount.meta?.total || 0,
      },
    },
  });
};

export const executeQueryApi = async (req, res) => {
  const result = await runQueryWithEnvMediator(
    req.body,
    req.locationScope,
    req.user._id,
  );
  if (!result)
    return res
      .status(400)
      .json({ ok: false, message: "Unsupported query resource" });
  res.json({ ok: true, ...result });
};

export const listCompareBills = async (_req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "compare-bills",
    action: "list",
    limit: 200,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const updateCompareBill = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "compare-bills",
    action: "update",
    id: req.params.id,
    doc: req.body,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteCompareBill = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "compare-bills",
    action: "delete",
    id: req.params.id,
  });
  res.json({ ok: true, engine: r.engine, target: r.target });
};
export const importCompareBills = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "compare-bills",
    action: "insertMany",
    docs: req.body.rows,
  });
  res
    .status(201)
    .json({
      ok: true,
      data: { inserted: r.meta?.inserted || 0 },
      engine: r.engine,
      target: r.target,
    });
};

export const getReport = async (req, res) => {
  const result = await queryReport(
    req.params.type,
    req.query,
    req.locationScope,
    req.user._id,
  );
  if (!result)
    return res.status(404).json({ ok: false, message: "Unknown report type." });
  if (req.query.export === "csv") {
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${req.params.type}-report.csv"`,
    );
    return res.send(toCsv(result.rows));
  }
  res.json({
    ok: true,
    data: result.rows,
    meta: result.meta,
    engine: result.engine,
    target: result.target,
  });
};
