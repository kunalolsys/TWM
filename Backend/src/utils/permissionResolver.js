import { Role } from "../models/Role.js";
import { User } from "../models/User.js";
import { ERP_MODULES } from "../config/modules.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";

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

export async function resolveEffectivePermissions(user) {
  if (!user) return {};

  const cacheKey = String(user._id || user.id);
  const cached = permCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.matrix;
  }

  // Fresh user + populated role fetch karein agar needed ho
  const freshUser =
    user.permissionOverrides !== undefined &&
    user.role &&
    typeof user.role === "object" &&
    "name" in user.role
      ? user
      : await User.findById(cacheKey)
          .select("role permissionOverrides")
          .populate("role", "name label permissions isSystem isDeleted")
          .lean();

  if (!freshUser) return {};

  const roleDoc =
    freshUser.role &&
    typeof freshUser.role === "object" &&
    "name" in freshUser.role
      ? freshUser.role
      : await Role.findOne({
          _id: freshUser.role,
          isDeleted: { $ne: true },
        }).lean();

  // Superadmin ko full access
  if (isSuperadminRole(roleDoc)) {
    const full = buildAllAllowedMatrix();
    permCache.set(cacheKey, {
      matrix: full,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return full;
  }

  const matrix = {};

  // 1. Initialize all modules to false
  for (const m of ERP_MODULES) {
    matrix[m.key] = Object.fromEntries(ACTIONS.map((a) => [a, false]));
  }

  // 2. Apply Role permissions
  if (roleDoc && !roleDoc.isDeleted && Array.isArray(roleDoc.permissions)) {
    for (const entry of roleDoc.permissions) {
      const mod = entry.module;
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

  // 3. Apply User-level Overrides (true = allow, false = deny)
  if (Array.isArray(freshUser.permissionOverrides)) {
    for (const entry of freshUser.permissionOverrides) {
      const mod = entry.module;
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
