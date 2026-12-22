import {
  resolveEffectivePermissions,
  isSuperadminRole,
} from "../utils/permissionResolver.js";

/**
 * Usage:
 * router.get("/", authorizePermission("users", "read"), listUsers);
 * router.post("/", authorizePermission("users", "create"), createUser);
 */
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

      // Superadmin ko har module aur action par full access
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
