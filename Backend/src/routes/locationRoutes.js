import { Router } from "express";
import { PERMISSIONS } from "../config/permissions.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateBody } from "../middleware/validateBody.js";
import {
  createLocationSchema,
  updateLocationSchema,
  reorderLocationsSchema,
} from "../schemas/locationSchema.js";
import {
  listLocations,
  getLocation,
  createLocation,
  reorderLocations,
  updateLocation,
  deleteLocation,
} from "../controllers/locationController.js";

const router = Router();
router.get("/", authorizePermission(PERMISSIONS.MASTERS_MANAGE), listLocations);
router.get(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  getLocation,
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(createLocationSchema),
  createLocation,
);
router.patch(
  "/reorder",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(reorderLocationsSchema),
  reorderLocations,
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(updateLocationSchema),
  updateLocation,
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  deleteLocation,
);
export default router;
