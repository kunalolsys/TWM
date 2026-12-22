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
} from "../controllers/userController.js";

const router = Router();

// Avatar view or download (?download=true)
router.get("/avatar/:filename", getUserAvatar);

router.get("/", authorizePermission("users", "read"), listUsers);
router.get("/:id", authorizePermission("users", "read"), getUser);
router.post(
  "/",
  authorizePermission("users", "create"),
  uploadAvatarMulter,
  compressAndSaveAvatar,
  validateBody(createUserSchema),
  createUser,
);
router.patch(
  "/:id",
  authorizePermission("users", "update"),
  uploadAvatarMulter,
  compressAndSaveAvatar,
  validateBody(updateUserSchema),
  updateUser,
);
router.delete("/:id", authorizePermission("users", "delete"), deleteUser);

export default router;
