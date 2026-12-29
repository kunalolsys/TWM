import { Location } from "../models/Location.js";
import { sanitizeAddressHtml } from "../utils/htmlSanitizer.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";
import { buildSearchFilter, buildSort } from "../utils/mongoHelper.js";

const SEARCH_FIELDS = ["name", "code", "phone", "email", "gstin"];
const SORT_FIELDS = ["sortOrder", "name", "code", "createdAt"];

export const listLocations = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "sortOrder",
    defaultSortDir: "asc",
    defaultLimit: 200,
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const filter = { ...buildSearchFilter(q.search, SEARCH_FIELDS) };
  if (req.query.isActive !== undefined && req.query.isActive !== "") {
    filter.isActive = req.query.isActive === "true" || req.query.isActive === true;
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    Location.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    Location.countDocuments(filter),
  ]);

  return sendListResponse(res, rows, total, q.page, q.limit);
};

export const listLocationDropdown = async (_req, res) => {
  const rows = await Location.find({ isActive: { $ne: false } })
    .select("name code")
    .sort({ sortOrder: 1 })
    .limit(500)
    .lean();

  return res.json({
    ok: true,
    data: rows.map((loc) => ({
      _id: loc._id,
      name: loc.name || "",
      code: loc.code || "",
    })),
  });
};

export const getLocation = async (req, res) => {
  const loc = await Location.findById(req.params.id).lean();
  if (!loc) {
    return res.status(404).json({ ok: false, message: "Location not found" });
  }
  return res.json({ ok: true, data: loc });
};

export const createLocation = async (req, res) => {
  const doc = await Location.create({
    ...req.body,
    addressHtml: sanitizeAddressHtml(req.body.addressHtml),
  });
  return res.status(201).json({ ok: true, data: doc });
};

export const reorderLocations = async (req, res) => {
  await Promise.all(
    (req.body.items || []).map((it, idx) =>
      Location.findByIdAndUpdate(it.id, {
        $set: { sortOrder: idx, parentId: it.parentId || null },
      }),
    ),
  );
  return res.json({ ok: true });
};

export const updateLocation = async (req, res) => {
  const body = { ...req.body };
  if (body.addressHtml !== undefined) {
    body.addressHtml = sanitizeAddressHtml(body.addressHtml);
  }
  const doc = await Location.findByIdAndUpdate(
    req.params.id,
    { $set: body },
    { new: true, runValidators: true },
  ).lean();
  if (!doc) {
    return res.status(404).json({ ok: false, message: "Location not found" });
  }
  return res.json({ ok: true, data: doc });
};

export const deleteLocation = async (req, res) => {
  await Location.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
};
