import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createGatePassSchema,
  updateGatePassSchema,
} from "../schemas/gatePassSchema.js";
import {
  listGatePasses,
  exportGatePassesCsv,
  importGatePasses,
  getGatePass,
  createGatePass,
  updateGatePass,
  deleteGatePass,
  listGatePassItems,
} from "../controllers/gatePassController.js";

const router = Router();

router.get(
  "/",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  asyncHandler(listGatePasses),
);

// 👇 /:id ke upar rakhein
router.get(
  "/export",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  asyncHandler(exportGatePassesCsv),
);
router.post(
  "/import",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  asyncHandler(importGatePasses),
);
router.get(
  "/items",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  asyncHandler(listGatePassItems),
);

router.get(
  "/:id",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  asyncHandler(getGatePass),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  validateBody(createGatePassSchema),
  asyncHandler(createGatePass),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  validateBody(updateGatePassSchema),
  asyncHandler(updateGatePass),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  asyncHandler(deleteGatePass),
);

export default router;