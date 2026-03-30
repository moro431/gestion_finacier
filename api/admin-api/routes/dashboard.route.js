import express from "express";
import { verifyToken } from "../../middlewares/authMiddleware.js";
import { getPilotageDashboard } from "../controllers/dashboard.controller.js";

const router = express.Router();

router.use(verifyToken(["admin"]));

router.get("/pilotage", getPilotageDashboard);

export default router;
