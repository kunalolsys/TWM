import { asyncHandler } from "../utils/asyncHandler.js";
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
  listExpenseHeadDropdown,
} from "../controllers/expenseHeadController.js";

const router = Router();
router.get(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(listExpenseHeads),
);
router.get(
  "/dropdown",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(listExpenseHeadDropdown),
);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(getExpenseHead),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(createExpenseHeadSchema),
  asyncHandler(createExpenseHead),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(updateExpenseHeadSchema),
  asyncHandler(updateExpenseHead),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(deleteExpenseHead),
);
export default router;
