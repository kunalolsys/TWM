import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { resolveEffectivePermissions } from "../utils/permissionResolver.js";

const ACCESS_SECRET = () =>
  process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
const REFRESH_SECRET = () =>
  process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;

const isProd = process.env.NODE_ENV === "production";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd, // localhost http par false, https prod par true
  sameSite: isProd ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
};

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function sanitizeUser(user, effectivePermissions) {
  const safe = { ...(user?.toObject ? user.toObject() : user) };
  delete safe.passwordHash;
  delete safe.refreshTokenHash;
  safe.effectivePermissions = effectivePermissions;
  return safe;
}

export const login = async (req, res, next) => {
  try {
    const identifier = String(
      req.body.email || req.body.username || req.body.identifier || "",
    )
      .trim()
      .toLowerCase();
    const password = String(req.body.password || "");

    if (!identifier || !password) {
      return res.status(400).json({
        ok: false,
        message: "Username/email and password required",
      });
    }

    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
      isDeleted: { $ne: true },
    }).populate("role", "name label permissions isSystem isDeleted");

    if (!user || user.status === "Blocked") {
      return res
        .status(401)
        .json({ ok: false, message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res
        .status(401)
        .json({ ok: false, message: "Invalid credentials" });
    }

    const payload = { sub: String(user._id) };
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

    const effectivePermissions = await resolveEffectivePermissions(user);

    return res.json({
      ok: true,
      data: {
        accessToken,
        user: sanitizeUser(user, effectivePermissions),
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

    const user = await User.findOne({
      _id: userId,
      isDeleted: { $ne: true },
    }).populate("role", "name label permissions isSystem isDeleted");

    if (!user || user.status === "Blocked") {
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

    const accessToken = jwt.sign({ sub: String(user._id) }, ACCESS_SECRET(), {
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    });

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
      if (userId) {
        await User.updateOne(
          { _id: userId },
          { $set: { refreshTokenHash: "" } },
        );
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
    const effectivePermissions = await resolveEffectivePermissions(req.user);
    return res.json({
      ok: true,
      data: {
        user: sanitizeUser(req.user, effectivePermissions),
      },
    });
  } catch (err) {
    return next(err);
  }
};
