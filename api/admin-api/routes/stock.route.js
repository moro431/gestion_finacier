import express from "express";
import { verifyToken } from "../../middlewares/authMiddleware.js";
import {
  createManualStockMovement,
  createStockEquipement,
  createStockFournisseur,
  createStockFourniture,
  createStockMatiere,
  deleteStockFournisseur,
  getStockEquipementById,
  getStockEquipements,
  getStockFournisseurById,
  getStockFournisseurs,
  getStockFournitureById,
  getStockFournitures,
  getStockMatiereById,
  getStockMatieres,
  getStockMovementById,
  getStockMovements,
  getStockOverview,
  getStockTransfers,
  transferStockLot,
  createInventoryAdjustment,
  recordConsommation,
  recordExtraction,
  recordMaintenance,
  recordReception,
  recordUtilisation,
  recordVente,
  updateStockEquipement,
  updateStockFournisseur,
  updateStockFourniture,
  updateStockMatiere,
} from "../controllers/stock.controller.js";
import {
  createFinancingContract as createMiningFinancingContract,
  createFinancingReturn as createMiningFinancingReturn,
  createLocation as createMiningLocation,
  createProduction as createMiningProduction,
  createSite as createMiningSite,
  createTransformation as createMiningTransformation,
  createVente as createMiningVente,
  getFinancingContracts as getMiningFinancingContracts,
  getFinancingReturns as getMiningFinancingReturns,
  getLocations as getMiningLocations,
  getLots as getMiningLots,
  getProductions as getMiningProductions,
  getSites as getMiningSites,
  getTransformations as getMiningTransformations,
  getVentes as getMiningVentes,
  recordVenteEncaissement as recordMiningVenteEncaissement,
  distributeVenteProfit as distributeMiningVenteProfit,
  updateLocation as updateMiningLocation,
  updateSite as updateMiningSite,
} from "../controllers/mining.controller.js";

const router = express.Router();

router.use(verifyToken(["admin"]));

router.get("/overview", getStockOverview);

router.route("/matieres").get(getStockMatieres).post(createStockMatiere);
router.route("/matieres/:id").get(getStockMatiereById).put(updateStockMatiere);
router.post("/matieres/:id/extraction", recordExtraction);
router.post("/matieres/:id/vente", recordVente);

router.route("/equipements").get(getStockEquipements).post(createStockEquipement);
router.route("/equipements/:id").get(getStockEquipementById).put(updateStockEquipement);
router.post("/equipements/:id/maintenance", recordMaintenance);
router.post("/equipements/:id/utilisation", recordUtilisation);

router.route("/fournitures").get(getStockFournitures).post(createStockFourniture);
router.route("/fournitures/:id").get(getStockFournitureById).put(updateStockFourniture);
router.post("/fournitures/:id/consommation", recordConsommation);
router.post("/fournitures/:id/reception", recordReception);

router.route("/fournisseurs").get(getStockFournisseurs).post(createStockFournisseur);
router
  .route("/fournisseurs/:id")
  .get(getStockFournisseurById)
  .put(updateStockFournisseur)
  .delete(deleteStockFournisseur);

router.route("/mouvements").get(getStockMovements).post(createManualStockMovement);
router.get("/mouvements/:id", getStockMovementById);
router.get("/transferts", getStockTransfers);
router.post("/lots/:id/transfer", transferStockLot);
router.post("/adjustments", createInventoryAdjustment);

router.route("/sites").get(getMiningSites).post(createMiningSite);
router.route("/sites/:id").put(updateMiningSite);

router.route("/locations").get(getMiningLocations).post(createMiningLocation);
router.route("/locations/:id").put(updateMiningLocation);

router.route("/productions").get(getMiningProductions).post(createMiningProduction);
router.get("/lots", getMiningLots);
router.route("/transformations").get(getMiningTransformations).post(createMiningTransformation);
router.route("/ventes").get(getMiningVentes).post(createMiningVente);
router.post("/ventes/:id/encaissement", recordMiningVenteEncaissement);
router.post("/ventes/:id/distribution", distributeMiningVenteProfit);

router
  .route("/financement/contrats")
  .get(getMiningFinancingContracts)
  .post(createMiningFinancingContract);
router
  .route("/financement/retours")
  .get(getMiningFinancingReturns)
  .post(createMiningFinancingReturn);

export default router;
