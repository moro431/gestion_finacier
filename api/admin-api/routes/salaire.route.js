import express from "express";
import { verifyToken } from "../../middlewares/authMiddleware.js";
import salaireController from "../controllers/salaire.controller.js";

const router = express.Router();

router.use(verifyToken(["admin"]));

router.get("/", salaireController.listSalaires);
router.get("/historique/:demandeurId", salaireController.getHistoriqueReports);
router.get("/employe/:id", salaireController.getSalairesByDemandeur);
router.get("/:id", salaireController.getSalaire);
router.post("/", salaireController.createSalaire);
router.post("/employe/:id/payer", salaireController.payerSalaires);
router.post("/employe/:id/payer-avec-report", salaireController.payerSalairesAvecReport);

export default router;
