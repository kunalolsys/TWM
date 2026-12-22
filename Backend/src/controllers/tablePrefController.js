import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const getTablePref = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "table-prefs",
      action: "get",
      filters: { tableKey: req.params.tableKey },
    },
    null,
    req.user._id,
  );
  res.json({
    ok: true,
    data: r.data || {
      tableKey: req.params.tableKey,
      columnOrder: [],
      pinnedColumns: {},
      hiddenColumns: [],
    },
    engine: r.engine,
    target: r.target,
  });
};
export const saveTablePref = async (req, res) => {
  const existing = await runQueryWithEnvMediator(
    {
      resource: "table-prefs",
      action: "get",
      filters: { tableKey: req.params.tableKey },
    },
    null,
    req.user._id,
  );
  const r = existing.data
    ? await runQueryWithEnvMediator(
        {
          resource: "table-prefs",
          action: "update",
          id: existing.data._id,
          doc: req.body,
        },
        null,
        req.user._id,
      )
    : await runQueryWithEnvMediator(
        {
          resource: "table-prefs",
          action: "create",
          doc: {
            userId: req.user._id,
            tableKey: req.params.tableKey,
            ...req.body,
          },
        },
        null,
        req.user._id,
      );
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteTablePref = async (req, res) => {
  const r = await runQueryWithEnvMediator(
    {
      resource: "table-prefs",
      action: "delete",
      filters: { tableKey: req.params.tableKey },
    },
    null,
    req.user._id,
  );
  res.json({ ok: true, engine: r.engine, target: r.target });
};
