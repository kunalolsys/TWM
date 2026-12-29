import { Role } from "../models/Role.js";
import { User } from "../models/User.js";
import { ERP_MODULES } from "../config/modules.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";
import {
  invalidatePermissionCache,
  resolveEffectivePermissions,
} from "../utils/permissionResolver.js";
import { parseListQuery } from "../utils/listQuery.js";

const SORT_FIELDS = ["createdAt", "updatedAt", "name", "label"];

export const getModulesCatalog = async (_req, res) => {
  return res.json({
    ok: true,
    data: { modules: ERP_MODULES, actions: ACTIONS },
  });
};

export const listRoles = async (req, res) => {
  const q = parseListQuery(req.query, {
    defaultSortField: "createdAt",
    defaultSortDir: "desc",
    defaultLimit: 50,
    allowedSortFields: SORT_FIELDS,
  });

  const filter = { isDeleted: { $ne: true } };
  if (q.search) {
    const rx = new RegExp(q.search, "i");
    filter.$or = [{ name: rx }, { label: rx }, { description: rx }];
  }

  const sort = { [q.sortField]: q.sortDir === "asc" ? 1 : -1 };
  const skip = (q.page - 1) * q.limit;

  const [roles, total] = await Promise.all([
    Role.find(filter).sort(sort).skip(skip).limit(q.limit).lean(),
    Role.countDocuments(filter),
  ]);

  return res.json({
    ok: true,
    data: roles,
    meta: {
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  });
};

export const listRoleDropdown = async (_req, res) => {
  const roles = await Role.find({ isDeleted: { $ne: true } })
    .select("name label isSystem")
    .sort({ label: 1 })
    .lean();

  return res.json({
    ok: true,
    data: roles.map((r) => ({
      _id: r._id,
      name: r.name,
      label: r.label || r.name,
      isSystem: Boolean(r.isSystem),
    })),
  });
};

export const getRole = async (req, res) => {
  const role = await Role.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  }).lean();
  if (!role) {
    return res.status(404).json({ ok: false, message: "Role not found" });
  }
  return res.json({ ok: true, data: role });
};

export const createRole = async (req, res) => {
  const exists = await Role.findOne({ name: req.body.name }).lean();
  if (exists && !exists.isDeleted) {
    return res
      .status(409)
      .json({ ok: false, message: "Role name already exists" });
  }
  const role = await Role.create(req.body);
  invalidatePermissionCache();
  return res.status(201).json({ ok: true, data: role });
};

export const updateRole = async (req, res) => {
  const role = await Role.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  });
  if (!role) {
    return res.status(404).json({ ok: false, message: "Role not found" });
  }

  if (role.isSystem && req.body.name && req.body.name !== role.name) {
    return res
      .status(400)
      .json({ ok: false, message: "System role name cannot be changed" });
  }

  Object.assign(role, req.body);
  await role.save();
  invalidatePermissionCache();
  return res.json({ ok: true, data: role });
};

export const deleteRole = async (req, res) => {
  const role = await Role.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  });
  if (!role) {
    return res.status(404).json({ ok: false, message: "Role not found" });
  }
  if (role.isSystem) {
    return res
      .status(400)
      .json({ ok: false, message: "System role cannot be deleted" });
  }

  // Check if any non-deleted user is assigned to this role
  const linkedUsersCount = await User.countDocuments({
    role: role._id,
    isDeleted: { $ne: true },
  });

  if (linkedUsersCount > 0) {
    return res.status(400).json({
      ok: false,
      message: `Cannot delete role "${role.label}" because it is assigned to ${linkedUsersCount} user(s). First change the role in those users.`,
    });
  }

  role.isDeleted = true;
  role.deletedAt = new Date();
  role.deletedBy = req.user?._id || req.user?.id || null;
  await role.save();
  invalidatePermissionCache();
  return res.json({ ok: true, message: "Role deleted successfully" });
};

export const getUserEffectivePermissions = async (req, res) => {
  const user = await User.findOne({
    _id: req.params.userId,
    isDeleted: { $ne: true },
  })
    .select("username email role permissionOverrides")
    .populate("role", "name label permissions isSystem")
    .lean();

  if (!user) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  const effective = await resolveEffectivePermissions(user);
  return res.json({
    ok: true,
    data: {
      user: { _id: user._id, username: user.username, role: user.role },
      overrides: user.permissionOverrides || [],
      effective,
    },
  });
};

export const updateUserOverrides = async (req, res) => {
  const user = await User.findOne({
    _id: req.params.userId,
    isDeleted: { $ne: true },
  });
  if (!user) {
    return res.status(404).json({ ok: false, message: "User not found" });
  }

  if (req.body.role) user.role = req.body.role;
  user.permissionOverrides = req.body.permissionOverrides || [];
  await user.save();

  invalidatePermissionCache(user._id);
  const effective = await resolveEffectivePermissions(user);
  return res.json({
    ok: true,
    data: {
      role: user.role,
      overrides: user.permissionOverrides,
      effective,
    },
  });
};
