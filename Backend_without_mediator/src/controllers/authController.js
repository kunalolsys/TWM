import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import {
  invalidatePermissionCache,
  resolveEffectivePermissions,
} from "../utils/permissionResolver.js";
import { extractRoleName, isValidObjectId } from "../utils/mongoHelper.js";

const ACCESS_SECRET = () =>
  process.env.JWT_ACCESS_SECRET ||
  process.env.JWT_SECRET ||
  "dev_access_secret";
const REFRESH_SECRET = () =>
  process.env.JWT_REFRESH_SECRET ||
  process.env.JWT_SECRET ||
  "dev_refresh_secret";

const isProd = process.env.NODE_ENV === "production";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function sanitizeUser(user, effectivePermissions) {
  const safe = { ...(user || {}) };
  delete safe.passwordHash;
  delete safe.password_hash;
  delete safe.password;
  delete safe.refreshTokenHash;

  safe.roleName = extractRoleName(safe.role) || safe.roleName || "User";
  safe.effectivePermissions = effectivePermissions;
  return safe;
}

export const login = async (req, res, next) => {
  try {
    const rawIdentifier = String(
      req.body.email || req.body.username || req.body.identifier || "",
    ).trim();
    const identifier = rawIdentifier.toLowerCase();
    const password = String(req.body.password || "");

    if (!identifier || !password) {
      return res.status(400).json({
        ok: false,
        message: "Username/email and password required",
      });
    }

    const user = await User.findOne({
      isDeleted: { $ne: true },
      $or: [{ email: identifier }, { username: rawIdentifier }],
    }).populate("role", "name label permissions isSystem isDeleted");

    if (!user || user.isDeleted || user.status === "Blocked") {
      return res
        .status(401)
        .json({ ok: false, message: "Invalid credentials" });
    }

    if (!user.passwordHash) {
      return res
        .status(401)
        .json({ ok: false, message: "Password not set for this user" });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res
        .status(401)
        .json({ ok: false, message: "Invalid credentials" });
    }

    const userId = String(user._id);
    const payload = { sub: userId };
    const accessToken = jwt.sign(payload, ACCESS_SECRET(), {
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    });
    const refreshToken = jwt.sign(payload, REFRESH_SECRET(), {
      expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
    });

    user.refreshTokenHash = hashToken(refreshToken);
    user.lastLoginAt = new Date();
    await user.save();

    res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);
    invalidatePermissionCache(userId);
    const userObj = user.toObject();
    const effectivePermissions = await resolveEffectivePermissions(userObj);

    return res.json({
      ok: true,
      data: {
        accessToken,
        user: sanitizeUser(userObj, effectivePermissions),
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({
        ok: false,
        code: "NO_REFRESH_TOKEN",
        message: "Refresh token missing",
      });
    }

    const decoded = jwt.verify(token, REFRESH_SECRET());
    const userId = decoded.sub || decoded.id || decoded._id;

    if (!userId || !isValidObjectId(String(userId))) {
      res.clearCookie("refreshToken", { ...COOKIE_OPTIONS, maxAge: 0 });
      return res.status(401).json({
        ok: false,
        code: "INVALID_SESSION",
        message: "User not found or blocked",
      });
    }

    const user = await User.findById(userId).lean();

    if (!user || user.isDeleted || user.status === "Blocked") {
      res.clearCookie("refreshToken", { ...COOKIE_OPTIONS, maxAge: 0 });
      return res.status(401).json({
        ok: false,
        code: "INVALID_SESSION",
        message: "User not found or blocked",
      });
    }

    if (!user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
      res.clearCookie("refreshToken", { ...COOKIE_OPTIONS, maxAge: 0 });
      return res.status(401).json({
        ok: false,
        code: "REFRESH_MISMATCH",
        message: "Invalid refresh token",
      });
    }

    const accessToken = jwt.sign(
      { sub: String(user._id) },
      ACCESS_SECRET(),
      {
        expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
      },
    );

    return res.json({
      ok: true,
      data: { accessToken },
    });
  } catch {
    res.clearCookie("refreshToken", { ...COOKIE_OPTIONS, maxAge: 0 });
    return res.status(401).json({
      ok: false,
      code: "REFRESH_EXPIRED",
      message: "Refresh token expired or invalid",
    });
  }
};

export const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      const decoded = jwt.decode(token);
      const userId = decoded?.sub || decoded?.id || decoded?._id;
      if (userId && isValidObjectId(String(userId))) {
        await User.findByIdAndUpdate(userId, { refreshTokenHash: "" });
      }
    }
  } catch {
    // ignore decode errors on logout
  }
  res.clearCookie("refreshToken", { ...COOKIE_OPTIONS, maxAge: 0 });
  return res.json({ ok: true, message: "Logged out" });
};

export const me = async (req, res, next) => {
  try {
    let user = req.user;
    if (user?._id && (!user.role || typeof user.role !== "object" || !user.role.name)) {
      const fresh = await User.findById(user._id)
        .select("-passwordHash -refreshTokenHash")
        .populate("role", "name label permissions isSystem isDeleted")
        .lean();
      if (fresh) user = fresh;
    }
    const effectivePermissions = await resolveEffectivePermissions(user);
    return res.json({
      ok: true,
      data: {
        user: sanitizeUser(user, effectivePermissions),
      },
    });
  } catch (err) {
    return next(err);
  }
};
