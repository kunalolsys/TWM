import { isSuperadminRole } from "../utils/permissionResolver.js";

export function scopeLocation(req, _res, next) {
  const isSuper = isSuperadminRole(req.user?.role);
  const allowed = (req.user?.locations || []).map(String);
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
