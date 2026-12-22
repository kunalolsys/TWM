import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createTailoringSchema,
  updateTailoringSchema,
  updateTailoringStageSchema,
} from "../schemas/tailoringSchema.js";
import {
  listTailoring,
  getTailoring,
  createTailoring,
  updateTailoring,
  updateTailoringStage,
  deleteTailoring,
} from "../controllers/tailoringController.js";

const router = Router();
router.get(
  "/",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  listTailoring,
);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  getTailoring,
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  validateBody(createTailoringSchema),
  createTailoring,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  validateBody(updateTailoringSchema),
  updateTailoring,
);
router.patch(
  "/:id/stage",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  validateBody(updateTailoringStageSchema),
  updateTailoringStage,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  deleteTailoring,
);
export default router;
