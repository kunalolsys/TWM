import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwtTokens.js";
import { hashToken } from "../utils/tokenHash.js";

export async function authenticateUser(username, password) {
  const user = await User.findOne({
    isDeleted: { $ne: true },
    $or: [{ username }, { email: String(username || "").toLowerCase() }],
  }).populate("role", "name label permissions isSystem isDeleted");

  if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
    return {
      error: {
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid credentials.",
      },
    };
  }
  if (user.status !== "Active") {
    return {
      error: { status: 403, code: "BLOCKED", message: "Account is blocked." },
    };
  }
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLoginAt = new Date();
  await user.save();

  return { accessToken, refreshToken, user: user.toObject() };
}

export async function rotateRefreshToken(token) {
  const payload = verifyRefreshToken(token);
  const user = await User.findOne({
    _id: payload.sub,
    isDeleted: { $ne: true },
  }).lean();
  if (!user || user.refreshTokenHash !== hashToken(token)) {
    return { error: { status: 401, message: "Refresh token revoked." } };
  }
  const accessToken = signAccessToken(user);
  return { accessToken, refreshToken: token };
}
