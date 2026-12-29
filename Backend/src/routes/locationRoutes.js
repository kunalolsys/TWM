import { asyncHandler } from "../utils/asyncHandler.js";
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
  listLocationDropdown,
  getLocation,
  createLocation,
  reorderLocations,
  updateLocation,
  deleteLocation,
} from "../controllers/locationController.js";

const router = Router();
router.get(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(listLocations),
);

// ⚠️ Yeh /:id se UPAR hona zaroori hai
router.get(
  "/dropdown",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(listLocationDropdown),
);

router.get(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(getLocation),
);
router.post(
  "/",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(createLocationSchema),
  asyncHandler(createLocation),
);
router.patch(
  "/reorder",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(reorderLocationsSchema),
  asyncHandler(reorderLocations),
);
router.patch(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  validateBody(updateLocationSchema),
  asyncHandler(updateLocation),
);
router.delete(
  "/:id",
  authorizePermission(PERMISSIONS.MASTERS_MANAGE),
  asyncHandler(deleteLocation),
);
export default router;
