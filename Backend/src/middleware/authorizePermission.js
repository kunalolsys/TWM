export const authorizePermission = (permissionKey) => (req, res, next) => {
  const perms = req.user?.effectivePerms || [];
  if (perms.includes("*") || perms.includes(permissionKey)) return next();
  return res
    .status(403)
    .json({
      ok: false,
      code: "FORBIDDEN",
      message: `Missing permission: ${permissionKey}`,
    });
};
