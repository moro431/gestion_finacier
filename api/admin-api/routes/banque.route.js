import express from "express";
import {
  createBanque,
  getAllBanques,
  getBanqueById,
  updateBanque,
  deleteBanque,
} from "../controllers/banque.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// ➤ POST /api/banques - Créer une nouvelle banque
router.post("/", createBanque);

// ➤ GET /api/banques - Récupérer toutes les banques
router.get("/", getAllBanques);

// ➤ GET /api/banques/:id - Récupérer une banque par ID
router.get("/:id", getBanqueById);

// ➤ PUT /api/banques/:id - Mettre à jour une banque
router.put("/:id", updateBanque);

// ➤ DELETE /api/banques/:id - Supprimer une banque
router.delete("/:id", deleteBanque);

export default router;
