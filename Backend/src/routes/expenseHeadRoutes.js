import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createExpenseHeadSchema,
  updateExpenseHeadSchema,
} from "../schemas/expenseHeadSchema.js";
import {
  listExpenseHeads,
  getExpenseHead,
  createExpenseHead,
  updateExpenseHead,
  deleteExpenseHead,
} from "../controllers/expenseHeadController.js";

const router = Router();
router.get(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  listExpenseHeads,
);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  getExpenseHead,
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(createExpenseHeadSchema),
  createExpenseHead,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(updateExpenseHeadSchema),
  updateExpenseHead,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  deleteExpenseHead,
);
export default router;
