import express from "express";
import {
  createPaiement,
  getAllPaiements,
  getPaiementById,
  validatePaiement,
  rejectPaiement,
  getPaiementsEnAttente,
  refundPaiement,
} from "../controllers/paiement.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// ➤ POST /api/paiements - Créer un nouveau paiement
router.post("/", createPaiement);

// ➤ GET /api/paiements - Récupérer tous les paiements (avec filtres)
router.get("/", getAllPaiements);

// ➤ GET /api/paiements/en-attente - Récupérer les paiements en attente
router.get("/en-attente", getPaiementsEnAttente);

// ➤ GET /api/paiements/:id - Récupérer un paiement par ID
router.get("/:id", getPaiementById);

// ➤ POST /api/paiements/:id/valider - Valider un paiement
router.post("/:id/valider", validatePaiement);

// ➤ POST /api/paiements/:id/rejeter - Rejeter un paiement
router.post("/:id/rejeter", rejectPaiement);

// ➤ POST /api/paiements/:id/rembourser - Rembourser un paiement
router.post("/:id/rembourser", refundPaiement);

export default router;
