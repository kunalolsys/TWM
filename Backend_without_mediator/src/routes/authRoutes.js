import { asyncHandler } from "../utils/asyncHandler.js";
import { Router } from "express";
import { login, refresh, logout, me } from "../controllers/authController.js";
import { authenticateJwt } from "../middleware/authenticateJwt.js";
import { scopeLocation } from "../middleware/scopeLocation.js";
import { validateBody } from "../middleware/validateBody.js";
import { loginSchema, refreshSchema } from "../schemas/authSchema.js";

const router = Router();
router.post("/login", validateBody(loginSchema), asyncHandler(login));
router.post("/refresh", validateBody(refreshSchema), asyncHandler(refresh));
router.post("/logout", asyncHandler(logout));
router.get("/me", authenticateJwt, scopeLocation, asyncHandler(me));
export default router;
