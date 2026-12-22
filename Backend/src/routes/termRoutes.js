import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import { createTermSchema, updateTermSchema } from "../schemas/termSchema.js";
import {
  listTerms,
  getTerm,
  createTerm,
  updateTerm,
  deleteTerm,
} from "../controllers/termController.js";

const router = Router();
router.get("/", authorizePermission(PERMISSIONS.MASTERS_MANAGE), listTerms);
router.get("/:id", authorizePermission(PERMISSIONS.MASTERS_MANAGE), getTerm);
router.post(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(createTermSchema),
  createTerm,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(updateTermSchema),
  updateTerm,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  deleteTerm,
);
export default router;
