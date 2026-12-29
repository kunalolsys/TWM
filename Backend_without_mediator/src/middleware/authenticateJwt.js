import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { isValidObjectId, extractRoleName } from "../utils/mongoHelper.js";

export async function authenticateJwt(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

    if (!token) {
      return res.status(401).json({
        ok: false,
        code: "UNAUTHORIZED",
        message: "Access token missing",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET ||
        process.env.JWT_SECRET ||
        "dev_access_secret",
    );

    const userId = String(
      decoded.sub || decoded.id || decoded._id || "",
    ).trim();

    if (!userId || !isValidObjectId(userId)) {
      return res.status(401).json({
        ok: false,
        code: "UNAUTHORIZED",
        message: "Invalid token payload",
      });
    }

    const user = await User.findOne({
      _id: userId,
      isDeleted: { $ne: true },
    })
      .select("-passwordHash -refreshTokenHash")
      .populate("role", "name label permissions isSystem isDeleted")
      .lean();

    if (!user || user.status === "Blocked") {
      return res.status(401).json({
        ok: false,
        code: "UNAUTHORIZED",
        message: "User not found or blocked",
      });
    }

    user.roleName = extractRoleName(user.role) || "User";
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({
      ok: false,
      code: "TOKEN_INVALID",
      message: "Invalid or expired access token",
    });
  }
}
