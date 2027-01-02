import bcrypt from "bcryptjs";
import path from "path";
import { User } from "../models/User.js";
import { Role } from "../models/Role.js";
import { sendFileResponse, deleteFileIfExists } from "../utils/fileDownload.js";
import { invalidatePermissionCache } from "../utils/permissionResolver.js";
import { parseListQuery, sendListResponse } from "../utils/listQuery.js";
import {
  buildSearchFilter,
  buildSort,
  isValidObjectId,
} from "../utils/mongoHelper.js";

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

  // Security: prevent mass-assignment of internal fields
  delete data.passwordHash;
  delete data.refreshTokenHash;
  delete data.isDeleted;
  delete data.deletedAt;
  delete data.deletedBy;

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
  return err?.code === 11000;
}

function isRequesterSuperAdmin(req) {
  const roleName =
    typeof req.user?.role === "object"
      ? req.user.role?.name || ""
      : String(req.user?.roleName || req.user?.role || "");
  const username = String(req.user?.username || "");
  return (
    /^super[\s_-]*admin$/i.test(roleName) || /^superadmin$/i.test(username)
  );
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

  const requesterIsSuperAdmin = isRequesterSuperAdmin(req);

  const superAdminRoles = await Role.find({
    name: { $regex: /^super[\s_-]*admin$/i },
  })
    .select("_id")
    .lean();
  const superAdminRoleIds = superAdminRoles.map((r) => r._id);

  const filter = {
    isDeleted: { $ne: true },
    ...buildSearchFilter(q.search, SEARCH_FIELDS),
  };

  // Super Admin ko sab dikhega; baaki users se superadmin hide rahega
  if (!requesterIsSuperAdmin) {
    filter.username = { $not: /^superadmin$/i };
  }

  if (req.query.status) {
    filter.status = String(req.query.status).trim();
  }

  const requestedRole = String(req.query.role || "").trim();
  if (requestedRole && isValidObjectId(requestedRole)) {
    const isSuperRole = superAdminRoleIds.some(
      (id) => String(id) === requestedRole,
    );
    filter.role =
      !requesterIsSuperAdmin && isSuperRole ? { $in: [] } : requestedRole;
  } else if (!requesterIsSuperAdmin && superAdminRoleIds.length > 0) {
    filter.role = { $nin: superAdminRoleIds };
  }

  const sort = buildSort(q.sortField, q.sortDir);
  const skip = (q.page - 1) * q.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-passwordHash -refreshTokenHash")
      .populate("role", "name label")
      .populate("locations", "name code")
      .sort(sort)
      .skip(skip)
      .limit(q.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const data = users.map((u) => {
    const safe = stripSensitive(u);
    const roleDoc =
      safe.role && typeof safe.role === "object" ? safe.role : null;

    const locations = Array.isArray(safe.locations)
      ? safe.locations
          .filter((loc) => loc && typeof loc === "object")
          .map((loc) => ({
            _id: loc._id,
            name: loc.name || "",
            code: loc.code || "",
          }))
      : [];

    return {
      ...safe,
      role: roleDoc
        ? {
            _id: roleDoc._id,
            name: roleDoc.name || "",
            label: roleDoc.label || roleDoc.name || "",
          }
        : { _id: safe.role || "", name: "", label: "" },
      roleName: roleDoc?.label || roleDoc?.name || "",
      locations,
      locationNames: locations.map((l) => l.name).filter(Boolean),
    };
  });

  return sendListResponse(res, data, total, q.page, q.limit);
};

export const listUserDropdown = async (req, res) => {
  const filter = {
    isDeleted: { $ne: true },
    status: "Active",
  };
  if (req.query.role && isValidObjectId(String(req.query.role).trim())) {
    filter.role = String(req.query.role).trim();
  }

  const users = await User.find(filter)
    .select("username email employeeCode")
    .sort({ username: 1 })
    .limit(500)
    .lean();

  const data = users.map((u) => ({
    _id: u._id,
    username: u.username,
    email: u.email,
    employeeCode: u.employeeCode || "",
  }));

  return res.json({ ok: true, data });
};

export const getUser = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }
  const user = await User.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  })
    .select("-passwordHash -refreshTokenHash")
    .populate("role", "name label permissions isSystem")
    .populate("locations", "name code")
    .lean();

  if (!user) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  return res.json({ ok: true, data: stripSensitive(user) });
};

export const createUser = async (req, res) => {
  try {
    const { password, ...rawRest } = normalizeUserPayload(req.body);
    const doc = {
      ...rawRest,
      passwordHash: await bcrypt.hash(password || "User@123", 10),
    };
    if (req.savedAvatarUrl) doc.avatarUrl = req.savedAvatarUrl;

    const created = await User.create(doc);

    return res.status(201).json({
      ok: true,
      data: {
        id: created._id,
        username: created.username,
        email: created.email,
        role: created.role,
        status: created.status,
        avatarUrl: created.avatarUrl || "",
      },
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
    if (!isValidObjectId(req.params.id)) {
      if (req.savedAvatarUrl)
        deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    const { password, ...rest } = normalizeUserPayload(req.body);
    if (password && String(password).trim() !== "") {
      rest.passwordHash = await bcrypt.hash(password, 10);
    }

    const existing = await User.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true },
    }).lean();

    if (!existing) {
      if (req.savedAvatarUrl)
        deleteFileIfExists(AVATAR_DIR, req.savedAvatarUrl);
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    if (req.savedAvatarUrl) rest.avatarUrl = req.savedAvatarUrl;

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: rest },
      { new: true, runValidators: true },
    )
      .select("-passwordHash -refreshTokenHash")
      .populate("role", "name label")
      .populate("locations", "name code")
      .lean();

    invalidatePermissionCache(req.params.id);

    if (req.savedAvatarUrl && existing.avatarUrl) {
      deleteFileIfExists(AVATAR_DIR, existing.avatarUrl);
    }

    return res.json({ ok: true, data: stripSensitive(updated) });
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
  if (!isValidObjectId(req.params.id)) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  const existing = await User.findById(req.params.id);
  if (!existing || existing.isDeleted) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  const deletedBy = req.user?._id || req.user?.id || null;
  const deletedAt = new Date();

  existing.isDeleted = true;
  existing.status = "Blocked";
  existing.deletedAt = deletedAt;
  existing.deletedBy = deletedBy;
  existing.refreshTokenHash = "";
  await existing.save();

  invalidatePermissionCache(req.params.id);

  return res.json({
    ok: true,
    message: "User soft deleted successfully",
    deletedAt,
    deletedBy,
  });
};
