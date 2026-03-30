import express from "express";
import {
  createCompte,
  deleteCompte,
  getCompteById,
  getComptes,
  updateCompte,
} from "../controllers/compteBancaire.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

router.use(verifyToken(["admin"]));

router.get("/", getComptes);
router.get("/:id", getCompteById);
router.post("/", createCompte);
router.put("/:id", updateCompte);
router.delete("/:id", deleteCompte);

export default router;
