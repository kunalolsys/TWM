import { User } from "../models/User.js";
import { Role } from "../models/Role.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";
import { ERP_MODULES } from "../config/modules.js";
import { isValidObjectId } from "./mongoHelper.js";

const permCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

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
    if (isValidObjectId(cacheKey)) {
      const fetched = await User.findById(cacheKey).populate("role").lean();
      if (fetched) freshUser = fetched;
    }
  }

  if (!freshUser) return {};

  let roleDoc = null;
  if (
    freshUser.role &&
    typeof freshUser.role === "object" &&
    "name" in freshUser.role
  ) {
    roleDoc = freshUser.role;
  } else if (freshUser.role && isValidObjectId(String(freshUser.role))) {
    const fetchedRole = await Role.findOne({
      _id: freshUser.role,
      isDeleted: { $ne: true },
    }).lean();
    if (fetchedRole) roleDoc = fetchedRole;
  }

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

  const rolePermissions = Array.isArray(roleDoc?.permissions)
    ? roleDoc.permissions
    : [];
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

  const overrides = Array.isArray(freshUser.permissionOverrides)
    ? freshUser.permissionOverrides
    : [];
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

  permCache.set(cacheKey, { matrix, expiresAt: Date.now() + CACHE_TTL_MS });
  return matrix;
}
