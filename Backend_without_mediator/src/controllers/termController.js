import { Term } from "../models/Term.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";
import { buildSearchFilter, buildSort } from "../utils/mongoHelper.js";

const SEARCH_FIELDS = ["name", "relations"];
const SORT_FIELDS = ["name", "kind", "createdAt", "updatedAt"];

export const listTerms = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "name",
    defaultSortDir: "asc",
    defaultLimit: 100,
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = { ...buildSearchFilter(q.search, SEARCH_FIELDS) };
  if (req.query.kind) filter.kind = String(req.query.kind).trim();
  if (req.query.isActive !== undefined && req.query.isActive !== "") {
    filter.isActive = req.query.isActive === "true" || req.query.isActive === true;
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    Term.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    Term.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const listTermDropdown = async (req, res) => {
  const filter = { isActive: { $ne: false } };
  if (req.query.kind) filter.kind = String(req.query.kind).trim();

  const rows = await Term.find(filter)
    .select("name kind")
    .sort({ name: 1 })
    .limit(500)
    .lean();

  return res.json({
    ok: true,
    data: rows.map((t) => ({ _id: t._id, name: t.name, kind: t.kind })),
  });
};

export const getTerm = async (req, res) => {
  const doc = await Term.findById(req.params.id).lean();
  if (!doc) {
    return res.status(404).json({ ok: false, message: "Term not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const createTerm = async (req, res) => {
  const doc = await Term.create(req.body);
  return res.status(201).json({ ok: true, data: doc });
};

export const updateTerm = async (req, res) => {
  const doc = await Term.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res.status(404).json({ ok: false, message: "Term not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteTerm = async (req, res) => {
  await Term.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
};
