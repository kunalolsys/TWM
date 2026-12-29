import { isSuperadminRole } from "../utils/permissionResolver.js";

function toIdArray(val) {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function scopeLocation(req, _res, next) {
  const isSuper = isSuperadminRole(req.user?.role) || req.user?.username === "superadmin";
  const allowed = toIdArray(req.user?.locations);
  const requested = req.query.locationId || req.body?.locationId;

  if (isSuper) {
    req.locationScope =
      requested && requested !== "all" ? [String(requested)] : null;
  } else if (requested && requested !== "all") {
    req.locationScope = allowed.includes(String(requested))
      ? [String(requested)]
      : ["__NONE__"];
  } else {
    req.locationScope = allowed;
  }
  next();
}
