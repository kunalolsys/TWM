import { ExpenseHead } from "../models/ExpenseHead.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";
import { buildSearchFilter, buildSort } from "../utils/mongoHelper.js";

const SEARCH_FIELDS = ["name", "code"];
const SORT_FIELDS = ["name", "code", "createdAt"];

export const listExpenseHeads = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "name",
    defaultSortDir: "asc",
    defaultLimit: 100,
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = { ...buildSearchFilter(q.search, SEARCH_FIELDS) };
  if (req.query.name) {
    filter.name = { $regex: String(req.query.name).trim(), $options: "i" };
  }
  if (req.query.isActive !== undefined && req.query.isActive !== "") {
    filter.isActive = req.query.isActive === "true" || req.query.isActive === true;
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    ExpenseHead.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    ExpenseHead.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const listExpenseHeadDropdown = async (_req, res) => {
  const rows = await ExpenseHead.find({ isActive: { $ne: false } })
    .select("name code")
    .sort({ name: 1 })
    .limit(500)
    .lean();

  return res.json({
    ok: true,
    data: rows.map((e) => ({ _id: e._id, name: e.name, code: e.code || "" })),
  });
};

export const getExpenseHead = async (req, res) => {
  const doc = await ExpenseHead.findById(req.params.id).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Expense head not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const createExpenseHead = async (req, res) => {
  const doc = await ExpenseHead.create(req.body);
  return res.status(201).json({ ok: true, data: doc });
};

export const updateExpenseHead = async (req, res) => {
  const doc = await ExpenseHead.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res
      .status(404)
      .json({ ok: false, message: "Expense head not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteExpenseHead = async (req, res) => {
  await ExpenseHead.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
};
