import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getBarcodeDetailsFromSuvidha } from "../controllers/barcodeController.js";

const router = Router();

// GET /api/barcode/suvidha?barcode=123456
router.get("/suvidha", asyncHandler(getBarcodeDetailsFromSuvidha));

export default router;
