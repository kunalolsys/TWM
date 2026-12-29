import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import { createTermSchema, updateTermSchema } from "../schemas/termSchema.js";
import {
  listTerms,
  getTerm,
  createTerm,
  updateTerm,
  deleteTerm,
  listTermDropdown,
} from "../controllers/termController.js";

const router = Router();
router.get(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(listTerms),
);
router.get(
  "/dropdown",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(listTermDropdown),
);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(getTerm),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(createTermSchema),
  asyncHandler(createTerm),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(updateTermSchema),
  asyncHandler(updateTerm),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(deleteTerm),
);
export default router;
