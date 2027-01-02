import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  scanReturnSchema,
  updateReturnSchema,
} from "../schemas/returnSchema.js";
import {
  listReturns,
  exportReturnsCsv,
  importReturns,
  getReturn,
  scanReturn,
  updateReturn,
  deleteReturn,
} from "../controllers/returnController.js";

const router = Router();

router.get(
  "/",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  asyncHandler(listReturns),
);

// 👇 /:id ke upar rakhein
router.get(
  "/export",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  asyncHandler(exportReturnsCsv),
);
router.post(
  "/import",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  asyncHandler(importReturns),
);

router.get(
  "/:id",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  asyncHandler(getReturn),
);
router.post(
  "/scan",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  validateBody(scanReturnSchema),
  asyncHandler(scanReturn),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  validateBody(updateReturnSchema),
  asyncHandler(updateReturn),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  asyncHandler(deleteReturn),
);

export default router;
