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
router.get("/", authorizePermission(PERMISSIONS.BILLING_READ), listManualBills);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.BILLING_READ),
  getManualBill,
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.BILLING_CREATE),
  validateBody(createManualBillSchema),
  createManualBill,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.BILLING_CREATE),
  validateBody(updateManualBillSchema),
  updateManualBill,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.BILLING_CREATE),
  deleteManualBill,
);
export default router;
