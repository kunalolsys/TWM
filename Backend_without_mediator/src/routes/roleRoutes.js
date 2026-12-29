import { asyncHandler } from "../utils/asyncHandler.js";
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
  listRoleDropdown,
} from "../controllers/roleController.js";

const router = Router();

router.get("/modules", asyncHandler(getModulesCatalog));
router.get("/dropdown", asyncHandler(listRoleDropdown));
router.get("/", authorizePermission("roles", "read"), asyncHandler(listRoles));
router.get("/:id", authorizePermission("roles", "read"), asyncHandler(getRole));
router.post("/", authorizePermission("roles", "create"), validateBody(createRoleSchema), asyncHandler(createRole));
router.patch("/:id", authorizePermission("roles", "update"), validateBody(updateRoleSchema), asyncHandler(updateRole));
router.delete("/:id", authorizePermission("roles", "delete"), asyncHandler(deleteRole));

router.get("/user/:userId/effective", authorizePermission("users", "read"), asyncHandler(getUserEffectivePermissions));
router.patch("/user/:userId/overrides", authorizePermission("users", "update"), validateBody(updateUserOverridesSchema), asyncHandler(updateUserOverrides));

export default router;
