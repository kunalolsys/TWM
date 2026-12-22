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
  listAlterations,
);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  getAlteration,
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  validateBody(createAlterationSchema),
  createAlteration,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  validateBody(updateAlterationSchema),
  updateAlteration,
);
router.patch(
  "/:id/stage",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  validateBody(updateAlterationStageSchema),
  updateAlterationStage,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.ALTERATION_MANAGE),
  deleteAlteration,
);
export default router;
