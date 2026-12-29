import bcrypt from "bcryptjs";
import path from "path";
import { runQueryWithEnvMediator } from "../services/mediatorClient.js";
import { sendFileResponse, deleteFileIfExists } from "../utils/fileDownload.js";
import { invalidatePermissionCache } from "../utils/permissionResolver.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";

const AVATAR_DIR = path.resolve("uploads/avatars");
const SEARCH_FIELDS = ["username", "email", "employeeCode", "mobile"];
const SORT_FIELDS = ["createdAt", "updatedAt", "username", "email", "status"];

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

  if (typeof data.email === "string") {
    data.email = data.email.trim().toLowerCase();
  }
  if (typeof data.username === "string") data.username = data.username.trim();

  delete data.passwordHash;
  delete data.refreshTokenHash;

  return data;
}

function stripSensitive(user) {
  if (!user) return user;
  const safe = { ...user };
  delete safe.passwordHash;
  delete safe.refreshTokenHash;
  return safe;
}

function isDuplicateError(err) {
  return err?.code === 11000 || err?.code === "ER_DUP_ENTRY";
}

async function fetchRolesMeta() {
  const superAdminRoleIds = new Set();
  const roleMap = new Map();

  try {
    const rolesRes = await runQueryWithEnvMediator({
      resource: "roles",
      action: "list",
      limit: 200,
    });
    const allRoles = Array.isArray(rolesRes?.data) ? rolesRes.data : [];
    for (const role of allRoles) {
      const id = String(role?._id || role?.id || "").trim();
      if (id) roleMap.set(id, role);

      const rName = String(role?.name || role?.label || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
      if (rName === "superadmin" && id) {
        superAdminRoleIds.add(id);
      }
    }
  } catch {
    // ignore if roles fetch fails
  }

  return { superAdminRoleIds, roleMap };
}

export const getUserAvatar = (req, res) => {
  sendFileResponse(res, {
    dir: AVATAR_DIR,
    filename: req.params.filename,
    download: req.query.download === "true",
  });
};

export const listUsers = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    defaultLimit: 50,
    allowedSortFields: SORT_FIELDS,
    searchFields: SEARCH_FIELDS,
  });

  const { superAdminRoleIds, roleMap } = await fetchRolesMeta();

  const filters = { isDeleted: { op: "ne", value: true } };
  if (req.query.status) filters.status = String(req.query.status).trim();
  if (req.query.role) {
    filters.role = String(req.query.role).trim();
  } else if (superAdminRoleIds.size === 1) {
    filters.role = { op: "ne", value: [...superAdminRoleIds][0] };
  } else if (superAdminRoleIds.size > 1) {
    filters.role = { op: "nin", value: [...superAdminRoleIds] };
  }

  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "list",
    filters,
    ...q,
  });

  const data = (Array.isArray(r?.data) ? r.data : [])
    .filter((u) => {
      const roleId = String(u?.role?._id || u?.role?.id || u?.role || "");
      if (superAdminRoleIds.has(roleId)) return false;

      const roleName = String(u?.role?.name || u?.role?.label || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
      if (roleName === "superadmin") return false;

      const username = String(u?.username || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
      return username !== "superadmin";
    })
    .map((u) => {
      const safe = stripSensitive(u);
      const roleId = String(
        safe?.role?._id || safe?.role?.id || safe?.role || "",
      ).trim();

      const hasRoleFields =
        safe.role &&
        typeof safe.role === "object" &&
        ("name" in safe.role || "label" in safe.role);

      const roleDoc = hasRoleFields ? safe.role : roleMap.get(roleId) || null;

      return {
        ...safe,
        role: roleDoc
          ? {
              _id: roleDoc._id || roleDoc.id || roleId,
              name: roleDoc.name || "",
              label: roleDoc.label || roleDoc.name || "",
            }
          : { _id: roleId, name: "", label: "" },
        roleName: roleDoc?.label || roleDoc?.name || "",
      };
    });

  return sendListResponse(res, r, q.page, q.limit, data);
};

export const listUserDropdown = async (req, res) => {
  const filters = {
    isDeleted: { op: "ne", value: true },
    status: "Active",
  };
  if (req.query.role) filters.role = String(req.query.role).trim();

  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "list",
    filters,
    sortField: "username",
    sortDir: "asc",
    page: 1,
    limit: 500,
  });

  const data = (Array.isArray(r?.data) ? r.data : []).map((u) => ({
    _id: u._id || u.id,
    username: u.username,
    email: u.email,
    employeeCode: u.employeeCode || "",
  }));

  return res.json({
    ok: true,
    data,
    engine: r.engine,
    target: r.target,
  });
};

export const getUser = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "get",
    id: req.params.id,
  });

  if (!r.data || r.data.isDeleted) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  return res.json({
    ok: true,
    data: stripSensitive(r.data),
    engine: r.engine,
    target: r.target,
  });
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

    return res.status(201).json({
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
    if (isDuplicateError(err)) {
      return res.status(409).json({
        ok: false,
        message: "A user with this username or email already exists",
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
    });

    if (!existing?.data) {
      if (req.savedAvatarUrl) {
        deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
      }
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    if (req.savedAvatarUrl) rest.avatarUrl = req.savedAvatarUrl;

    const r = await runQueryWithEnvMediator({
      resource: "users",
      action: "update",
      id: req.params.id,
      doc: rest,
    });

    invalidatePermissionCache(req.params.id);

    if (req.savedAvatarUrl && existing.data.avatarUrl) {
      deleteFileIfExists(AVATAR_DIR, existing.data.avatarUrl);
    }

    return res.json({
      ok: true,
      data: stripSensitive(r.data),
      engine: r.engine,
      target: r.target,
    });
  } catch (err) {
    if (req.savedAvatarUrl) deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
    if (isDuplicateError(err)) {
      return res.status(409).json({
        ok: false,
        message: "A user with this username or email already exists",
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

  return res.json({
    ok: true,
    message: "User soft deleted successfully",
    deletedAt: new Date(),
    deletedBy,
  });
};