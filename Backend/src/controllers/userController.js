import bcrypt from "bcryptjs";
import path from "path";
import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";
import { sendFileResponse, deleteFileIfExists } from "../utils/fileDownload.js";
import { invalidatePermissionCache } from "../utils/permissionResolver.js";
import { Role } from "../models/Role.js";

const AVATAR_DIR = path.resolve("uploads/avatars");

function normalizeUserPayload(body = {}) {
  const data = { ...body };

  for (const field of ["locations", "permissionOverrides"]) {
    if (typeof data[field] === "string") {
      try {
        const parsed = JSON.parse(data[field] || "[]");
        data[field] = Array.isArray(parsed) ? parsed : [];
      } catch {
        data[field] = [];
      }
    }
  }

  if (
    data.headUserId === "" ||
    data.headUserId === "null" ||
    data.headUserId === "undefined"
  ) {
    data.headUserId = null;
  }

  if (typeof data.email === "string")
    data.email = data.email.trim().toLowerCase();
  if (typeof data.username === "string") data.username = data.username.trim();

  delete data.passwordHash;
  delete data.refreshTokenHash;

  return data;
}

export const getUserAvatar = (req, res) => {
  const isDownload = req.query.download === "true";
  sendFileResponse(res, {
    dir: AVATAR_DIR,
    filename: req.params.filename,
    download: isDownload,
  });
};

export const listUsers = async (_req, res) => {
  // 1. Fetch all roles via mediator (fallback to Role model if needed)
  let superAdminRoleIds = new Set();

  try {
    const rolesRes = await runQueryWithEnvMediator({
      resource: "roles",
      action: "list",
      limit: 200,
    });
    const allRoles = Array.isArray(rolesRes?.data) ? rolesRes.data : [];
    for (const role of allRoles) {
      const rName = String(role?.name || role?.label || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
      if (rName === "superadmin" && (role?._id || role?.id)) {
        superAdminRoleIds.add(String(role._id || role.id));
      }
    }
  } catch {
    // Fallback if roles resource fails
  }

  // Extra safety fallback via Mongoose if available
  if (superAdminRoleIds.size === 0) {
    try {
      const superAdminRole = await Role.findOne({
        $or: [
          { name: /^super[\s_-]*admin$/i },
          { label: /^super[\s_-]*admin$/i },
        ],
      })
        .select("_id")
        .lean();
      if (superAdminRole?._id) {
        superAdminRoleIds.add(String(superAdminRole._id));
      }
    } catch {
      // ignore if local mongoose is disabled
    }
  }

  const filters = { isDeleted: { op: "ne", value: true } };
  if (superAdminRoleIds.size === 1) {
    filters.role = { op: "ne", value: [...superAdminRoleIds][0] };
  } else if (superAdminRoleIds.size > 1) {
    filters.role = { op: "nin", value: [...superAdminRoleIds] };
  }

  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "list",
    filters,
    limit: 200,
    projection: "-passwordHash -refreshTokenHash",
    populate: [
      { path: "role", select: "name label" },
      { path: "locations", select: "name" },
      { path: "deletedBy", select: "username email" },
    ],
  });

  // 2. Final safety filter — works whether u.role is populated object OR raw ID string
  const data = (Array.isArray(r?.data) ? r.data : []).filter((u) => {
    const roleId = String(u?.role?._id || u?.role?.id || u?.role || "");
    if (superAdminRoleIds.has(roleId)) return false;

    const roleName = String(u?.role?.name || u?.role?.label || "")
      .toLowerCase()
      .replace(/[\s_-]+/g, "");
    if (roleName === "superadmin") return false;

    const username = String(u?.username || "")
      .toLowerCase()
      .replace(/[\s_-]+/g, "");
    if (username === "superadmin") return false;

    return true;
  });

  res.json({ ok: true, data, engine: r.engine, target: r.target });
};

export const getUser = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "get",
    id: req.params.id,
    projection: "-passwordHash -refreshTokenHash",
    populate: [
      { path: "role", select: "name label permissions" },
      { path: "locations", select: "name" },
    ],
  });
  if (!r.data || r.data.isDeleted) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};

export const createUser = async (req, res) => {
  try {
    const { password, ...rawRest } = normalizeUserPayload(req.body);
    const doc = {
      ...rawRest,
      passwordHash: await bcrypt.hash(password || "User@123", 10),
    };
    if (req.savedAvatarUrl) doc.avatarUrl = req.savedAvatarUrl;

    const r = await runQueryWithEnvMediator({
      resource: "users",
      action: "create",
      doc,
    });

    res.status(201).json({
      ok: true,
      data: {
        id: r.data._id,
        username: r.data.username,
        email: r.data.email,
        role: r.data.role,
        status: r.data.status,
        avatarUrl: r.data.avatarUrl || "",
      },
      engine: r.engine,
      target: r.target,
    });
  } catch (err) {
    if (req.savedAvatarUrl) deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
    if (err?.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0] || "field";
      return res.status(409).json({
        ok: false,
        message: `A user with this ${field} already exists`,
      });
    }
    return res.status(400).json({
      ok: false,
      message: err?.message || "Failed to create user",
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { password, ...rest } = normalizeUserPayload(req.body);
    if (password && String(password).trim() !== "") {
      rest.passwordHash = await bcrypt.hash(password, 10);
    }

    const existing = await runQueryWithEnvMediator({
      resource: "users",
      action: "get",
      id: req.params.id,
      projection: "avatarUrl",
    });

    if (!existing?.data) {
      if (req.savedAvatarUrl)
        deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    if (req.savedAvatarUrl) rest.avatarUrl = req.savedAvatarUrl;

    const r = await runQueryWithEnvMediator({
      resource: "users",
      action: "update",
      id: req.params.id,
      doc: rest,
      projection: "-passwordHash -refreshTokenHash",
    });

    invalidatePermissionCache(req.params.id);

    if (req.savedAvatarUrl && existing.data.avatarUrl) {
      deleteFileIfExists(AVATAR_DIR, existing.data.avatarUrl);
    }

    const safeData = r.data?.toObject ? r.data.toObject() : { ...r.data };
    delete safeData.passwordHash;
    delete safeData.refreshTokenHash;

    res.json({ ok: true, data: safeData, engine: r.engine, target: r.target });
  } catch (err) {
    if (req.savedAvatarUrl) deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
    if (err?.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0] || "field";
      return res.status(409).json({
        ok: false,
        message: `A user with this ${field} already exists`,
      });
    }
    return res.status(400).json({
      ok: false,
      message: err?.message || "Failed to update user",
    });
  }
};

export const deleteUser = async (req, res) => {
  const existing = await runQueryWithEnvMediator({
    resource: "users",
    action: "get",
    id: req.params.id,
    projection: "_id isDeleted",
  });

  if (!existing?.data || existing.data.isDeleted) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  const deletedBy = req.user?._id || req.user?.id || null;

  await runQueryWithEnvMediator({
    resource: "users",
    action: "update",
    id: req.params.id,
    doc: {
      isDeleted: true,
      status: "Blocked",
      deletedAt: new Date(),
      deletedBy,
      refreshTokenHash: "",
    },
  });

  invalidatePermissionCache(req.params.id);

  res.json({
    ok: true,
    message: "User soft deleted successfully",
    deletedAt: new Date(),
    deletedBy,
  });
};
