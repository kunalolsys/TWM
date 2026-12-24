import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";
import { ERP_MODULES } from "../config/modules.js";

const permCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export function invalidatePermissionCache(userId = null) {
  if (userId) permCache.delete(String(userId));
  else permCache.clear();
}

export function buildAllAllowedMatrix() {
  const matrix = {};
  for (const m of ERP_MODULES) {
    matrix[m.key] = Object.fromEntries(ACTIONS.map((a) => [a, true]));
  }
  return matrix;
}

export function isSuperadminRole(roleDoc) {
  return roleDoc?.name === "superadmin";
}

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

  try {
    const res = await runQueryWithEnvMediator({
      resource,
      action: "get",
      id: targetId,
      filters: { _id: targetId },
    });
    const record = Array.isArray(res?.data) ? res.data[0] : res?.data;
    if (record && (record._id || record.id)) return record;
  } catch {
    // fall through to list fallback
  }

  try {
    const listRes = await runQueryWithEnvMediator({
      resource,
      action: "list",
      limit: 200,
    });
    const rows = Array.isArray(listRes?.data) ? listRes.data : [];
    return rows.find((row) => String(row._id || row.id) === targetId) || null;
  } catch {
    return null;
  }
}

export async function resolveEffectivePermissions(user) {
  if (!user) return {};

  const cacheKey = String(user._id || user.id || "").trim();
  if (!cacheKey || cacheKey === "undefined") return {};

  const cached = permCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.matrix;
  }

  let freshUser = user;
  if (freshUser.permissionOverrides === undefined || !freshUser.role) {
    const fetched = await findByIdWithFallback("users", cacheKey);
    if (fetched) freshUser = fetched;
  }

  if (!freshUser) return {};

  let roleDoc = null;
  if (
    freshUser.role &&
    typeof freshUser.role === "object" &&
    "name" in freshUser.role
  ) {
    roleDoc = freshUser.role;
  } else if (freshUser.role) {
    const fetchedRole = await findByIdWithFallback(
      "roles",
      String(freshUser.role),
    );
    if (fetchedRole && !isRecordDeleted(fetchedRole)) {
      roleDoc = fetchedRole;
    }
  }

  // Fallback: if username is superadmin, always grant full access
  if (isSuperadminRole(roleDoc) || freshUser.username === "superadmin") {
    const full = buildAllAllowedMatrix();
    permCache.set(cacheKey, {
      matrix: full,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return full;
  }

  const matrix = {};
  for (const m of ERP_MODULES) {
    matrix[m.key] = Object.fromEntries(ACTIONS.map((a) => [a, false]));
  }

  const rolePermissions = parseJsonArray(roleDoc?.permissions);
  if (roleDoc && !isRecordDeleted(roleDoc) && rolePermissions.length > 0) {
    for (const entry of rolePermissions) {
      const mod = entry?.module;
      if (!mod) continue;
      if (!matrix[mod]) {
        matrix[mod] = Object.fromEntries(ACTIONS.map((a) => [a, false]));
      }
      for (const act of ACTIONS) {
        if (typeof entry.actions?.[act] === "boolean") {
          matrix[mod][act] = entry.actions[act];
        }
      }
    }
  }

  const overrides = parseJsonArray(freshUser.permissionOverrides);
  if (overrides.length > 0) {
    for (const entry of overrides) {
      const mod = entry?.module;
      if (!mod) continue;
      if (!matrix[mod]) {
        matrix[mod] = Object.fromEntries(ACTIONS.map((a) => [a, false]));
      }
      for (const act of ACTIONS) {
        if (typeof entry.actions?.[act] === "boolean") {
          matrix[mod][act] = entry.actions[act];
        }
      }
    }
  }

  permCache.set(cacheKey, { matrix, expiresAt: Date.now() + CACHE_TTL_MS });
  return matrix;
}
