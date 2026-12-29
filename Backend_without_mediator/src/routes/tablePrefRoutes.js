import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { validateBody } from "../middleware/validateBody.js";
import { tablePrefSchema } from "../schemas/tablePrefSchema.js";
import {
  getTablePref,
  saveTablePref,
  deleteTablePref,
} from "../controllers/tablePrefController.js";

const router = Router();
router.get("/:tableKey", asyncHandler(getTablePref));
router.put("/:tableKey", validateBody(tablePrefSchema), asyncHandler(saveTablePref));
router.delete("/:tableKey", asyncHandler(deleteTablePref));
export default router;
