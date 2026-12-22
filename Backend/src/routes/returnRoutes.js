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
  getReturn,
  scanReturn,
  updateReturn,
  deleteReturn,
} from "../controllers/returnController.js";

const router = Router();
router.get("/", authorizePermission(PERMISSIONS.RETURNS_MANAGE), listReturns);
router.get("/:id", authorizePermission(PERMISSIONS.RETURNS_MANAGE), getReturn);
router.post(
  "/scan",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  validateBody(scanReturnSchema),
  scanReturn,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  validateBody(updateReturnSchema),
  updateReturn,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.RETURNS_MANAGE),
  deleteReturn,
);
export default router;
