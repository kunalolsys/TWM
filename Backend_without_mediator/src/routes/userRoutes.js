import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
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
  listUserDropdown,
} from "../controllers/userController.js";

const router = Router();

router.get("/avatar/:filename", asyncHandler(getUserAvatar));
router.get("/", authorizePermission("users", "read"), asyncHandler(listUsers));
router.get("/dropdown",asyncHandler(listUserDropdown));
router.get("/:id", authorizePermission("users", "read"), asyncHandler(getUser));
router.post(
  "/",
  authorizePermission("users", "create"),
  uploadAvatarMulter,
  compressAndSaveAvatar,
  validateBody(createUserSchema),
  asyncHandler(createUser),
);
router.patch(
  "/:id",
  authorizePermission("users", "update"),
  uploadAvatarMulter,
  compressAndSaveAvatar,
  validateBody(updateUserSchema),
  asyncHandler(updateUser),
);
router.delete("/:id", authorizePermission("users", "delete"), asyncHandler(deleteUser));

export default router;
