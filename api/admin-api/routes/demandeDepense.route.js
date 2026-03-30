import express from "express";
import {
  createDemandeDepense,
  getAllDemandes,
  getDemandeById,
  submitDemande,
  approveDemande,
  rejectDemande,
  payDemande,
  updateDemande,
  deleteDemande,
} from "../controllers/demandeDepense.controller.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = express.Router();

// 🔒 ADMIN ONLY - Toutes les routes nécessitent que l'utilisateur soit ADMIN
router.use(verifyToken(['admin']));

// ➤ POST /api/demandes - Créer une nouvelle demande
router.post("/", upload.single("justificatif"), createDemandeDepense);

// ➤ GET /api/demandes - Récupérer toutes les demandes (avec filtres)
router.get("/", getAllDemandes);

// ➤ GET /api/demandes/:id - Récupérer une demande par ID
router.get("/:id", getDemandeById);

// ➤ PUT /api/demandes/:id - Mettre à jour une demande
router.put("/:id", upload.single("justificatif"), updateDemande);

// ➤ POST /api/demandes/:id/soumettre - Soumettre une demande
router.post("/:id/soumettre", submitDemande);

// ➤ POST /api/demandes/:id/approuver - Approuver une demande
router.post("/:id/approuver", upload.single("factureDocument"), approveDemande);

// ➤ POST /api/demandes/:id/rejeter - Rejeter une demande
router.post("/:id/rejeter", rejectDemande);

// ➤ POST /api/demandes/:id/payer - Payer à partir de la facture déjà validée
router.post("/:id/payer", upload.none(), payDemande);

// ➤ DELETE /api/demandes/:id - Supprimer une demande
router.delete("/:id", deleteDemande);

export default router;
