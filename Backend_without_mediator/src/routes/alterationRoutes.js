import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createAlterationSchema,
  updateAlterationSchema,
  updateAlterationStageSchema,
} from "../schemas/alterationSchema.js";
import {
  listAlterations,
  exportAlterationsCsv,
  importAlterations,
  getAlteration,
  createAlteration,
  updateAlteration,
  updateAlterationStage,
  deleteAlteration,
} from "../controllers/alterationController.js";

const router = Router();

router.get(
  "/",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  asyncHandler(listAlterations),
);

// 👇 /:id ke upar rakhein
router.get(
  "/export",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  asyncHandler(exportAlterationsCsv),
);
router.post(
  "/import",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  asyncHandler(importAlterations),
);

router.get(
  "/:id",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  asyncHandler(getAlteration),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  validateBody(createAlterationSchema),
  asyncHandler(createAlteration),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  validateBody(updateAlterationSchema),
  asyncHandler(updateAlteration),
);
router.patch(
  "/:id/stage",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  validateBody(updateAlterationStageSchema),
  asyncHandler(updateAlterationStage),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  asyncHandler(deleteAlteration),
);

export default router;
