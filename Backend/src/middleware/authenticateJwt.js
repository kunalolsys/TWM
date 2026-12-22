import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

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
      process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET,
    );

    const userId = decoded.sub || decoded.id || decoded._id;
    const user = await User.findOne({ _id: userId, isDeleted: { $ne: true } })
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

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({
      ok: false,
      code: "TOKEN_INVALID",
      message: "Invalid or expired access token",
    });
  }
}
