import { Router } from "express";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createRoleSchema,
  updateRoleSchema,
  updateUserOverridesSchema,
} from "../schemas/roleSchema.js";
import {
  getModulesCatalog,
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
  getUserEffectivePermissions,
  updateUserOverrides,
} from "../controllers/roleController.js";

const router = Router();

// UI Matrix ke liye modules & actions catalog
router.get("/modules", getModulesCatalog);

// Role CRUD
router.get("/", authorizePermission("roles", "read"), listRoles);
router.get("/:id", authorizePermission("roles", "read"), getRole);
router.post(
  "/",
  authorizePermission("roles", "create"),
  validateBody(createRoleSchema),
  createRole,
);
router.patch(
  "/:id",
  authorizePermission("roles", "update"),
  validateBody(updateRoleSchema),
  updateRole,
);
router.delete("/:id", authorizePermission("roles", "delete"), deleteRole);

// User-wise effective permissions & overrides
router.get(
  "/user/:userId/effective",
  authorizePermission("users", "read"),
  getUserEffectivePermissions,
);
router.patch(
  "/user/:userId/overrides",
  authorizePermission("users", "update"),
  validateBody(updateUserOverridesSchema),
  updateUserOverrides,
);

export default router;
