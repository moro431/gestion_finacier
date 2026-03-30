import express from "express";
import {
  createCheque,
  getAllCheques,
  getChequeById,
  updateChequeStatus,
  getAvailableCheques,
} from "../controllers/cheque.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// ➤ POST /api/cheques - Créer un nouveau chèque
router.post("/", createCheque);

// ➤ GET /api/cheques - Récupérer tous les chèques (avec filtres)
router.get("/", getAllCheques);

// ➤ GET /api/cheques/disponible - Récupérer les chèques disponibles
router.get("/disponible/list", getAvailableCheques);

// ➤ GET /api/cheques/:id - Récupérer un chèque par ID
router.get("/:id", getChequeById);

// ➤ PUT /api/cheques/:id/status - Mettre à jour le statut d'un chèque
router.put("/:id/status", updateChequeStatus);

export default router;
