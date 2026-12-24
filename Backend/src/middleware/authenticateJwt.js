import jwt from "jsonwebtoken";
import { runQueryWithEnvMediator } from "../services/mediatorClient.js";

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function isRecordDeleted(doc) {
  return (
    doc?.isDeleted === true || doc?.isDeleted === 1 || doc?.isDeleted === "1"
  );
}

async function findByIdWithFallback(resource, id) {
  const targetId = String(id || "").trim();
  if (!targetId || targetId === "undefined") return null;

  // 1. Primary lookup by id & filters._id
  try {
    const res = await runQueryWithEnvMediator({
      resource,
      action: "get",
      id: targetId,
      filters: { _id: targetId },
    });
    const record = Array.isArray(res?.data) ? res.data[0] : res?.data;
    if (record && (record._id || record.id)) {
      return record;
    }
  } catch (err) {
    console.warn(`[AUTH] Primary ${resource} lookup failed:`, err.message);
  }

  // 2. Fallback: list & match stringified _id/id (handles ObjectId & MySQL quirks)
  try {
    const listRes = await runQueryWithEnvMediator({
      resource,
      action: "list",
      limit: 200,
    });
    const rows = Array.isArray(listRes?.data) ? listRes.data : [];
    return rows.find((row) => String(row._id || row.id) === targetId) || null;
  } catch (err) {
    console.warn(
      `[AUTH] Fallback ${resource} list lookup failed:`,
      err.message,
    );
    return null;
  }
}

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

    if (!userId || userId === "undefined") {
      return res.status(401).json({
        ok: false,
        code: "UNAUTHORIZED",
        message: "Invalid token payload",
      });
    }

    const rawUser = await findByIdWithFallback("users", userId);

    if (!rawUser || isRecordDeleted(rawUser) || rawUser.status === "Blocked") {
      console.warn("[AUTH] User not found or blocked for id:", userId);
      return res.status(401).json({
        ok: false,
        code: "UNAUTHORIZED",
        message: "User not found or blocked",
      });
    }

    // Strip sensitive fields
    const user = { ...rawUser };
    delete user.passwordHash;
    delete user.password_hash;
    delete user.password;
    delete user.refreshTokenHash;

    // Parse JSON array fields returned as strings by MySQL
    user.locations = parseJsonArray(user.locations);
    user.permissionOverrides = parseJsonArray(user.permissionOverrides);

    // Populate role via Mediator v6 with fallback
    if (user.role && typeof user.role !== "object") {
      const roleData = await findByIdWithFallback("roles", String(user.role));
      if (roleData && !isRecordDeleted(roleData)) {
        user.role = {
          ...roleData,
          permissions: parseJsonArray(roleData.permissions),
        };
      }
    } else if (user.role && typeof user.role === "object") {
      user.role = {
        ...user.role,
        permissions: parseJsonArray(user.role.permissions),
      };
    }

    req.user = user;
    return next();
  } catch (err) {
    console.error("[AUTH ERROR]:", err.message);
    return res.status(401).json({
      ok: false,
      code: "TOKEN_INVALID",
      message: "Invalid or expired access token",
    });
  }
}
