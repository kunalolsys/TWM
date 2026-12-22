import { Role } from "../models/Role.js";
import { User } from "../models/User.js";
import { ERP_MODULES } from "../config/modules.js";
import {
  invalidatePermissionCache,
  resolveEffectivePermissions,
} from "../utils/permissionResolver.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";

export const getModulesCatalog = async (_req, res) => {
  res.json({ ok: true, data: { modules: ERP_MODULES, actions: ACTIONS } });
};

export const listRoles = async (_req, res) => {
  const roles = await Role.find({ isDeleted: { $ne: true } })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ ok: true, data: roles });
};

export const getRole = async (req, res) => {
  const role = await Role.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  }).lean();
  if (!role)
    return res.status(404).json({ ok: false, message: "Role not found" });
  res.json({ ok: true, data: role });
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
  res.status(201).json({ ok: true, data: role });
};

export const updateRole = async (req, res) => {
  const role = await Role.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  });
  if (!role)
    return res.status(404).json({ ok: false, message: "Role not found" });

  if (role.isSystem && req.body.name && req.body.name !== role.name) {
    return res
      .status(400)
      .json({ ok: false, message: "System role name cannot be changed" });
  }

  Object.assign(role, req.body);
  await role.save();
  invalidatePermissionCache();
  res.json({ ok: true, data: role });
};

export const deleteRole = async (req, res) => {
  const role = await Role.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  });
  if (!role)
    return res.status(404).json({ ok: false, message: "Role not found" });
  if (role.isSystem) {
    return res
      .status(400)
      .json({ ok: false, message: "System role cannot be deleted" });
  }

  role.isDeleted = true;
  role.deletedAt = new Date();
  role.deletedBy = req.user?._id || req.user?.id || null;
  await role.save();
  invalidatePermissionCache();
  res.json({ ok: true, message: "Role deleted successfully" });
};

// GET /api/roles/user/:userId/effective
export const getUserEffectivePermissions = async (req, res) => {
  const user = await User.findOne({
    _id: req.params.userId,
    isDeleted: { $ne: true },
  })
    .select("username email role permissionOverrides")
    .populate("role", "name label permissions isSystem")
    .lean();

  if (!user)
    return res.status(404).json({ ok: false, message: "User not found" });

  const effective = await resolveEffectivePermissions(user);
  res.json({
    ok: true,
    data: {
      user: { _id: user._id, username: user.username, role: user.role },
      overrides: user.permissionOverrides || [],
      effective,
    },
  });
};

// PATCH /api/roles/user/:userId/overrides
export const updateUserOverrides = async (req, res) => {
  const user = await User.findOne({
    _id: req.params.userId,
    isDeleted: { $ne: true },
  });
  if (!user)
    return res.status(404).json({ ok: false, message: "User not found" });

  if (req.body.role) user.role = req.body.role;
  user.permissionOverrides = req.body.permissionOverrides || [];
  await user.save();

  invalidatePermissionCache(user._id);
  const effective = await resolveEffectivePermissions(user);
  res.json({
    ok: true,
    data: { role: user.role, overrides: user.permissionOverrides, effective },
  });
};
