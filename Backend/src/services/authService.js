import bcrypt from "bcryptjs";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwtTokens.js";
import { hashToken } from "../utils/tokenHash.js";
import { runQueryWithEnvMediator } from "./mediatorQueryService.js";

export async function authenticateUser(username, password) {
  const found = await runQueryWithEnvMediator({
    resource: "users",
    action: "get",
    filters: {
      $or: [{ username }, { email: String(username || "").toLowerCase() }],
    },
  });
  const user = found?.data;
  if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
    return { error: { status: 401, code: "INVALID_CREDENTIALS", message: "Invalid credentials." } };
  }
  if (user.status !== "Active") {
    return { error: { status: 403, code: "BLOCKED", message: "Account is blocked." } };
  }
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await runQueryWithEnvMediator({
    resource: "users",
    action: "update",
    id: user._id,
    doc: { refreshTokenHash: hashToken(refreshToken), lastLoginAt: new Date() },
  });
  return { accessToken, refreshToken, user };
}

export async function rotateRefreshToken(token) {
  const payload = verifyRefreshToken(token);
  const found = await runQueryWithEnvMediator({ resource: "users", action: "get", id: payload.sub });
  const user = found?.data;
  if (!user || user.refreshTokenHash !== hashToken(token)) {
    return { error: { status: 401, message: "Refresh token revoked." } };
  }
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await runQueryWithEnvMediator({
    resource: "users",
    action: "update",
    id: user._id,
    doc: { refreshTokenHash: hashToken(refreshToken) },
  });
  return { accessToken, refreshToken };
}
