import { sanitizeAddressHtml } from "../utils/htmlSanitizer.js";
import { runQueryWithEnvMediator } from "../services/mediatorClient.js";

export const listLocations = async (_req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "list",
    sortField: "sortOrder",
    sortDir: "asc",
    limit: 200,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getLocation = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "get",
    id: req.params.id,
  });
  if (!r.data)
    return res.status(404).json({ ok: false, message: "Location not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const listLocationDropdown = async (_req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "list",
    sortField: "sortOrder",
    sortDir: "asc",
    limit: 500,
  });

  const data = (Array.isArray(r?.data) ? r.data : [])
    .filter((loc) => loc.isActive !== false)
    .map((loc) => ({
      _id: loc._id || loc.id,
      name: loc.name || loc.label || "",
      code: loc.code || "",
    }));

  res.json({ ok: true, data, engine: r.engine, target: r.target });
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
  res
    .status(201)
    .json({ ok: true, data: r.data, engine: r.engine, target: r.target });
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
  res.json({ ok: true });
};
export const updateLocation = async (req, res) => {
  const body = { ...req.body };
  if (body.addressHtml !== undefined)
    body.addressHtml = sanitizeAddressHtml(body.addressHtml);
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "update",
    id: req.params.id,
    doc: body,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteLocation = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "locations",
    action: "delete",
    id: req.params.id,
  });
  res.json({ ok: true, engine: r.engine, target: r.target });
};
