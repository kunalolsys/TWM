import {
  authenticateUser,
  rotateRefreshToken,
} from "../services/authService.js";

export async function login(req, res) {
  const result = await authenticateUser(req.body.username, req.body.password);
  if (result.error)
    return res.status(result.error.status).json({ ok: false, ...result.error });
  res.cookie("refreshToken", result.refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 86400e3,
  });
  res.json({
    ok: true,
    data: {
      accessToken: result.accessToken,
      user: {
        id: result.user._id,
        username: result.user.username,
        role: result.user.role,
        locations: result.user.locations,
      },
    },
  });
}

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

export async function me(req, res) {
  res.json({ ok: true, data: { user: req.user } });
}
