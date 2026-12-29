import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createManualBillSchema,
  updateManualBillSchema,
} from "../schemas/billingSchema.js";
import {
  listManualBills,
  getManualBill,
  createManualBill,
  updateManualBill,
  deleteManualBill,
} from "../controllers/billingController.js";

const router = Router();
router.get("/", authorizePermission(PERMISSIONS.BILLING_READ), asyncHandler(listManualBills));
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.BILLING_READ),
  asyncHandler(getManualBill),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.BILLING_CREATE),
  validateBody(createManualBillSchema),
  asyncHandler(createManualBill),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.BILLING_CREATE),
  validateBody(updateManualBillSchema),
  asyncHandler(updateManualBill),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.BILLING_CREATE),
  asyncHandler(deleteManualBill),
);
export default router;
