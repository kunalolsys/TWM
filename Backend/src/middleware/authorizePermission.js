import {
  resolveEffectivePermissions,
  isSuperadminRole,
} from "../utils/permissionResolver.js";

export function authorizePermission(moduleName, action) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      if (isSuperadminRole(req.user.role)) {
        return next();
      }

      const matrix = await resolveEffectivePermissions(req.user);
      const allowed = Boolean(matrix?.[moduleName]?.[action]);

      if (!allowed) {
        return res.status(403).json({
          ok: false,
          code: "FORBIDDEN",
          message: `You do not have permission to ${action} in ${moduleName}`,
          required: { module: moduleName, action },
        });
      }

      req.effectivePermissions = matrix;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
