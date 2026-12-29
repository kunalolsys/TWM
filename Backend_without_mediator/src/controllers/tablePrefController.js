import { TablePreference } from "../models/TablePreference.js";

export const getTablePref = async (req, res) => {
  const doc = await TablePreference.findOne({
    userId: req.user._id,
    tableKey: req.params.tableKey,
  }).lean();

  return res.json({
    ok: true,
    data: doc || {
      tableKey: req.params.tableKey,
      columnOrder: [],
      pinnedColumns: {},
      hiddenColumns: [],
    },
  });
};

export const saveTablePref = async (req, res) => {
  const doc = await TablePreference.findOneAndUpdate(
    { userId: req.user._id, tableKey: req.params.tableKey },
    { $set: { ...req.body, userId: req.user._id, tableKey: req.params.tableKey } },
    { new: true, upsert: true, runValidators: true },
  ).lean();

  return res.json({ ok: true, data: doc });
};

export const deleteTablePref = async (req, res) => {
  await TablePreference.findOneAndDelete({
    userId: req.user._id,
    tableKey: req.params.tableKey,
  });
  return res.json({ ok: true });
};
