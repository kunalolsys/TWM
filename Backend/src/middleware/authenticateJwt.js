import jwt from "jsonwebtoken";
import { ROLE_PERMISSIONS } from "../config/permissions.js";
import { env } from "../config/env.js";
import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export async function authenticateJwt(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : req.cookies?.accessToken;
    if (!token)
      return res.status(401).json({
        ok: false,
        code: "UNAUTHENTICATED",
        message: "Please log in.",
      });

    const payload = jwt.verify(token, env.jwtAccessSecret);
    const result = await runQueryWithEnvMediator({
      resource: "users",
      action: "get",
      id: payload.sub,
      projection: "-passwordHash -refreshTokenHash",
    });
    const user = result?.data;
    if (!user || user.status !== "Active") {
      return res.status(401).json({
        ok: false,
        code: "USER_INACTIVE",
        message: "Account is inactive.",
      });
    }
    const effectivePerms =
      user.role === "superadmin"
        ? ["*"]
        : [
            ...new Set([
              ...(ROLE_PERMISSIONS[user.role] || []),
              ...(user.permissions || []),
            ]),
          ];

    req.user = { ...user, effectivePerms };
    next();
  } catch (err) {
    const isExpired = err.name === "TokenExpiredError";
    res.status(401).json({
      ok: false,
      code: isExpired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
      message: isExpired ? "Session expired." : "Invalid authentication token.",
    });
  }
}
