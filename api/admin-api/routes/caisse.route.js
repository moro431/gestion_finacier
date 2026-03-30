import express from "express";
import {
  createCaisse,
  getAllCaisses,
  getCaisseById,
  transfertBanqueVersCaisse,
  alimenterCaisse,
  retirerCaisse,
  updateCaisse,
} from "../controllers/caisse.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// ➤ POST /api/caisses - Créer une nouvelle caisse
router.post("/", createCaisse);

// ➤ GET /api/caisses - Récupérer toutes les caisses
router.get("/", getAllCaisses);

// ➤ GET /api/caisses/:id - Récupérer une caisse par ID
router.get("/:id", getCaisseById);

// ➤ POST /api/caisses/:id/alimenter - Alimenter une caisse
router.post("/:id/alimenter", alimenterCaisse);

// ➤ POST /api/caisses/:id/transfert-banque - Transférer de la banque vers la caisse (via chèque)
router.post("/:id/transfert-banque", transfertBanqueVersCaisse);

// ➤ POST /api/caisses/:id/retirer - Retirer de la caisse
router.post("/:id/retirer", retirerCaisse);

// ➤ PUT /api/caisses/:id - Mettre à jour une caisse
router.put("/:id", updateCaisse);

export default router;
