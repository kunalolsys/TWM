import {
  resolveEffectivePermissions,
  isSuperadminRole,
} from "../utils/permissionResolver.js";

function parsePermissionArgs(moduleName, action) {
  if (!action && typeof moduleName === "string" && moduleName.includes(".")) {
    const [mod, act] = moduleName.split(".");
    return { mod: mod?.trim(), act: act?.trim() };
  }
  return { mod: moduleName, act: action };
}

export function authorizePermission(moduleName, action) {
  const { mod, act } = parsePermissionArgs(moduleName, action);

  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      if (
        isSuperadminRole(req.user.role) ||
        req.user.username === "superadmin"
      ) {
        return next();
      }

      const matrix = await resolveEffectivePermissions(req.user);
      const allowed = Boolean(matrix?.[mod]?.[act]);

      if (!allowed) {
        return res.status(403).json({
          ok: false,
          code: "FORBIDDEN",
          message: `You do not have permission to ${act} in ${mod}`,
          required: { module: mod, action: act },
        });
      }

      req.effectivePermissions = matrix;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
