import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  importReconciliationSchema,
  updateReconciliationSchema,
} from "../schemas/reconciliationSchema.js";
import { executeQuerySchema } from "../schemas/querySchema.js";
import {
  dashboardSummary,
  executeQueryApi,
  listCompareBills,
  updateCompareBill,
  deleteCompareBill,
  importCompareBills,
  getReport,
} from "../controllers/reportController.js";

const router = Router();
router.get(
  "/dashboard/summary",
  authorizePermission(PERMISSIONS.DASHBOARD_VIEW),
  dashboardSummary,
);
router.post(
  "/query",
  authorizePermission(PERMISSIONS.REPORTS_VIEW),
  validateBody(executeQuerySchema),
  executeQueryApi,
);
router.get(
  "/reports/compare-bills",
  authorizePermission(PERMISSIONS.COMPARE_BILLS_VIEW),
  listCompareBills,
);
router.post(
  "/reports/compare-bills/import",
  authorizePermission(PERMISSIONS.COMPARE_BILLS_VIEW),
  validateBody(importReconciliationSchema),
  importCompareBills,
);
router.patch(
  "/reports/compare-bills/:id",
  authorizePermission(PERMISSIONS.COMPARE_BILLS_VIEW),
  validateBody(updateReconciliationSchema),
  updateCompareBill,
);
router.delete(
  "/reports/compare-bills/:id",
  authorizePermission(PERMISSIONS.COMPARE_BILLS_VIEW),
  deleteCompareBill,
);
router.get(
  "/reports/:type",
  authorizePermission(PERMISSIONS.REPORTS_VIEW),
  getReport,
);
export default router;
