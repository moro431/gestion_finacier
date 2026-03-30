import express from "express";
import { verifyToken } from "../../middlewares/authMiddleware.js";
import {
  createDemandeur,
  validateCreateDemandeur,
  getAllDemandeurs,
  getDemandeurById,
  updateDemandeur,
  deleteDemandeur,
  getDemandeurStats,
} from "../controllers/demandeur.controller.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// POST - Créer un demandeur
router.post("/", validateCreateDemandeur, createDemandeur);

// GET - Récupérer tous les demandeurs
router.get("/", getAllDemandeurs);

// GET - Récupérer les stats
router.get("/stats", getDemandeurStats);

// GET - Récupérer un demandeur par ID
router.get("/:id", getDemandeurById);

// PUT - Mettre à jour un demandeur
router.put("/:id", updateDemandeur);

// DELETE - Supprimer un demandeur
router.delete("/:id", deleteDemandeur);

export default router;
