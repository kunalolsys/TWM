import { Router } from "express";
import { authenticateJwt } from "../middleware/authenticateJwt.js";
import { scopeLocation } from "../middleware/scopeLocation.js";
import authRoutes from "./authRoutes.js";
import roleRoutes from "./roleRoutes.js"; // <-- 1. Add this
import locationRoutes from "./locationRoutes.js";
import termRoutes from "./termRoutes.js";
import expenseHeadRoutes from "./expenseHeadRoutes.js";
import tablePrefRoutes from "./tablePrefRoutes.js";
import userRoutes from "./userRoutes.js";
import billingRoutes from "./billingRoutes.js";
import tailoringRoutes from "./tailoringRoutes.js";
import alterationRoutes from "./alterationRoutes.js";
import gatePassRoutes from "./gatePassRoutes.js";
import returnRoutes from "./returnRoutes.js";
import reportRoutes from "./reportRoutes.js";

const router = Router();
router.use("/auth", authRoutes);
router.use("/roles", authenticateJwt, scopeLocation, roleRoutes); // <-- 2. Add this
router.use("/locations", authenticateJwt, scopeLocation, locationRoutes);
router.use("/terms", authenticateJwt, scopeLocation, termRoutes);
router.use("/expense-heads", authenticateJwt, scopeLocation, expenseHeadRoutes);
router.use("/table-prefs", authenticateJwt, scopeLocation, tablePrefRoutes);
router.use("/users", authenticateJwt, scopeLocation, userRoutes);
router.use("/manual-bills", authenticateJwt, scopeLocation, billingRoutes);
router.use("/tailoring", authenticateJwt, scopeLocation, tailoringRoutes);
router.use("/alterations", authenticateJwt, scopeLocation, alterationRoutes);
router.use("/gate-passes", authenticateJwt, scopeLocation, gatePassRoutes);
router.use("/returns", authenticateJwt, scopeLocation, returnRoutes);
router.use("/", authenticateJwt, scopeLocation, reportRoutes);
export default router;
