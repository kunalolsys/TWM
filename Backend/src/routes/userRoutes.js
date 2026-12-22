import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import { createUserSchema, updateUserSchema } from "../schemas/userSchema.js";
import {
  uploadAvatarMulter,
  compressAndSaveAvatar,
} from "../middleware/uploadAvatar.js";
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getUserAvatar,
} from "../controllers/userController.js";

const router = Router();

// Public/authenticated avatar view or download (?download=true)
router.get("/avatar/:filename", getUserAvatar);

router.get("/", authorizePermission(PERMISSIONS.USERS_MANAGE), listUsers);
router.get("/:id", authorizePermission(PERMISSIONS.USERS_MANAGE), getUser);
router.post(
  "/",
  authorizePermission(PERMISSIONS.USERS_MANAGE),
  uploadAvatarMulter,
  compressAndSaveAvatar,
  validateBody(createUserSchema),
  createUser,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.USERS_MANAGE),
  uploadAvatarMulter,
  compressAndSaveAvatar,
  validateBody(updateUserSchema),
  updateUser,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.USERS_MANAGE),
  deleteUser,
);

export default router;
