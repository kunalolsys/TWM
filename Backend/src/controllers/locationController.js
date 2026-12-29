import { sanitizeAddressHtml } from "../utils/htmlSanitizer.js";
import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";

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

  const filters = {};
  if (req.query.isActive !== undefined && req.query.isActive !== "") {
    filters.isActive = req.query.isActive === "true" || req.query.isActive === true;
  }

  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "list",
    filters,
    ...q,
  });
  return sendListResponse(res, r, q.page, q.limit);
};

export const listLocationDropdown = async (_req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "list",
    filters: { isActive: { op: "ne", value: false } },
    sortField: "sortOrder",
    sortDir: "asc",
    page: 1,
    limit: 500,
  });

  const data = (Array.isArray(r?.data) ? r.data : []).map((loc) => ({
    _id: loc._id || loc.id,
    name: loc.name || loc.label || "",
    code: loc.code || "",
  }));

  return res.json({
    ok: true,
    data,
    engine: r.engine,
    target: r.target,
  });
};

export const getLocation = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "get",
    id: req.params.id,
  });
  if (!r.data) {
    return res.status(404).json({ ok: false, message: "Location not found" });
  }
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const createLocation = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "create",
    doc: {
      ...req.body,
      addressHtml: sanitizeAddressHtml(req.body.addressHtml),
    },
  });
  return res.status(201).json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const reorderLocations = async (req, res) => {
  await Promise.all(
    (req.body.items || []).map((it, idx) =>
      runQueryWithEnvMediator({
        resource: "locations",
        action: "update",
        id: it.id,
        doc: { sortOrder: idx, parentId: it.parentId || null },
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
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "update",
    id: req.params.id,
    doc: body,
  });
  return res.json({
    ok: true,
    data: r.data,
    engine: r.engine,
    target: r.target,
  });
};

export const deleteLocation = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "delete",
    id: req.params.id,
  });
  return res.json({ ok: true, engine: r.engine, target: r.target });
};