import express from "express";
import {
  createFacture,
  getAllFactures,
  getFactureById,
  updateFactureStatus,
  attachFactureToDemande,
  getFacturesEnAttente,
} from "../controllers/facture.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// ➤ POST /api/factures - Créer une nouvelle facture
router.post("/", createFacture);

// ➤ GET /api/factures - Récupérer toutes les factures (avec filtres)
router.get("/", getAllFactures);

// ➤ GET /api/factures/en-attente - Récupérer les factures en attente de paiement
router.get("/en-attente", getFacturesEnAttente);

// ➤ GET /api/factures/:id - Récupérer une facture par ID
router.get("/:id", getFactureById);

// ➤ PUT /api/factures/:id/status - Mettre à jour le statut d'une facture
router.put("/:id/status", updateFactureStatus);

// ➤ POST /api/factures/:id/attacher - Attacher une facture à une demande
router.post("/:id/attacher", attachFactureToDemande);

export default router;
