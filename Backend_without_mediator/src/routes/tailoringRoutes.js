import { asyncHandler } from "../utils/asyncHandler.js";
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
  exportTailoringCsv,
  importTailoring,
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
  asyncHandler(listTailoring),
);

// 👇 /:id ke upar rakhein
router.get(
  "/export",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  asyncHandler(exportTailoringCsv),
);
router.post(
  "/import",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  asyncHandler(importTailoring),
);

router.get(
  "/:id",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  asyncHandler(getTailoring),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  validateBody(createTailoringSchema),
  asyncHandler(createTailoring),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  validateBody(updateTailoringSchema),
  asyncHandler(updateTailoring),
);
router.patch(
  "/:id/stage",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  validateBody(updateTailoringStageSchema),
  asyncHandler(updateTailoringStage),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.TAILORING_MANAGE),
  asyncHandler(deleteTailoring),
);

export default router;
