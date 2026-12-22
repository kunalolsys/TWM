import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { resolveEffectivePermissions } from "../utils/permissionResolver.js";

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
      return res
        .status(400)
        .json({ ok: false, message: "Username/email and password required" });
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

    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = jwt.sign(
      { sub: String(user._id) },
      process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES || "1d" },
    );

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

export async function refresh(req, res) {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token)
    return res
      .status(401)
      .json({ ok: false, message: "Missing refresh token." });
  try {
    const result = await rotateRefreshToken(token);
    if (result.error)
      return res
        .status(result.error.status)
        .json({ ok: false, message: result.error.message });
    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 7 * 86400e3,
    });
    res.json({ ok: true, data: { accessToken: result.accessToken } });
  } catch {
    res.status(401).json({ ok: false, message: "Invalid refresh token." });
  }
}

export async function logout(_req, res) {
  res.clearCookie("refreshToken");
  res.json({ ok: true });
}
