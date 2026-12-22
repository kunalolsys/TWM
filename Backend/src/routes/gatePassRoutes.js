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
  listGatePasses,
);
router.get(
  "/items",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  listGatePassItems,
);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  getGatePass,
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  validateBody(createGatePassSchema),
  createGatePass,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  validateBody(updateGatePassSchema),
  updateGatePass,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.GATEPASS_MANAGE),
  deleteGatePass,
);
export default router;
