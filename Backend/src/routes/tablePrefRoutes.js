import { Router } from "express";
import { validateBody } from "../middleware/validateBody.js";
import { tablePrefSchema } from "../schemas/tablePrefSchema.js";
import {
  getTablePref,
  saveTablePref,
  deleteTablePref,
} from "../controllers/tablePrefController.js";

const router = Router();
router.get("/:tableKey", getTablePref);
router.put("/:tableKey", validateBody(tablePrefSchema), saveTablePref);
router.delete("/:tableKey", deleteTablePref);
export default router;
