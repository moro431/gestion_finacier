import sequelize from "../db/sequelize.js";
import User from "../models/user.model.js";

import Banque from "../models/Banque.model.js";
import Cheque from "../models/Cheque.model.js";
import Caisse from "../models/Caisse.model.js";
import AlimentationCaisse from "../models/AlimentationCaisse.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import Facture from "../models/Facture.model.js";
import Paiement from "../models/Paiement.model.js";
import Salaire from "../models/Salaire.model.js";
import Demandeur from "../models/demandeur.model.js";
import Investisseur from "../models/Investisseur.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import MouvementCompte from "../models/MouvementCompte.model.js";
import HistoriqueReport from "../models/HistoriqueReport.model.js";
import PaiementSalaire from "../models/PaiementSalaire.model.js";
import StockFournisseur from "../models/StockFournisseur.model.js";
import StockMatiere from "../models/StockMatiere.model.js";
import StockEquipement from "../models/StockEquipement.model.js";
import StockFourniture from "../models/StockFourniture.model.js";
import StockMovement from "../models/StockMovement.model.js";
import Site from "../models/Site.model.js";
import StockLocation from "../models/StockLocation.model.js";
import ProductionBatch from "../models/ProductionBatch.model.js";
import StockLot from "../models/StockLot.model.js";
import StockTransfer from "../models/StockTransfer.model.js";
import TransformationBatch from "../models/TransformationBatch.model.js";
import TransformationLine from "../models/TransformationLine.model.js";
import Vente from "../models/Vente.model.js";
import VenteLigne from "../models/VenteLigne.model.js";
import ContratFinancement from "../models/ContratFinancement.model.js";
import RetourFinancement from "../models/RetourFinancement.model.js";
import CostAllocation from "../models/CostAllocation.model.js";
import InventoryCount from "../models/InventoryCount.model.js";
import InventoryAdjustment from "../models/InventoryAdjustment.model.js";
import { applyOwnershipToModels } from "../utils/ownership.js";

const ownableModels = [
  Banque,
  Cheque,
  Caisse,
  AlimentationCaisse,
  DemandeDepense,
  Facture,
  Paiement,
  Salaire,
  Demandeur,
  Investisseur,
  CompteBancaire,
  MouvementCompte,
  HistoriqueReport,
  PaiementSalaire,
  StockFournisseur,
  StockMatiere,
  StockEquipement,
  StockFourniture,
  StockMovement,
  Site,
  StockLocation,
  ProductionBatch,
  StockLot,
  StockTransfer,
  TransformationBatch,
  TransformationLine,
  Vente,
  VenteLigne,
  ContratFinancement,
  RetourFinancement,
  CostAllocation,
  InventoryCount,
  InventoryAdjustment,
];

const associateModels = () => {
  applyOwnershipToModels(User, ownableModels);

  // ==================== BANQUE & CHEQUE ====================
  Banque.hasMany(Cheque, {
    foreignKey: "banqueId",
    as: "cheques",
    onDelete: "RESTRICT",
  });
  Cheque.belongsTo(Banque, { foreignKey: "banqueId", as: "banque" });

  CompteBancaire.hasMany(Cheque, {
    foreignKey: "compteId",
    as: "cheques",
    onDelete: "SET NULL",
  });
  Cheque.belongsTo(CompteBancaire, { foreignKey: "compteId", as: "compte" });

  // ==================== INVESTISSEUR & COMPTE BANCAIRE ====================
  Investisseur.hasMany(CompteBancaire, {
    foreignKey: "investisseurId",
    as: "comptes",
    onDelete: "CASCADE",
  });
  CompteBancaire.belongsTo(Investisseur, {
    foreignKey: "investisseurId",
    as: "investisseur",
  });

  Banque.hasMany(CompteBancaire, {
    foreignKey: "banqueId",
    as: "comptes",
    onDelete: "RESTRICT",
  });
  CompteBancaire.belongsTo(Banque, {
    foreignKey: "banqueId",
    as: "banque",
  });

  // ==================== COMPTE BANCAIRE & MOUVEMENTS ====================
  CompteBancaire.hasMany(MouvementCompte, {
    foreignKey: "compteId",
    as: "mouvements",
    onDelete: "CASCADE",
  });
  MouvementCompte.belongsTo(CompteBancaire, {
    foreignKey: "compteId",
    as: "compte",
  });

  Caisse.hasMany(MouvementCompte, {
    foreignKey: "caisseId",
    as: "mouvementsCompte",
    onDelete: "SET NULL",
  });
  MouvementCompte.belongsTo(Caisse, {
    foreignKey: "caisseId",
    as: "caisse",
  });

  // ==================== CHEQUE & ALIMENTATION CAISSE ====================
  Cheque.hasMany(AlimentationCaisse, {
    foreignKey: "chequeId",
    as: "alimentations",
    onDelete: "SET NULL",
  });
  AlimentationCaisse.belongsTo(Cheque, { foreignKey: "chequeId", as: "cheque" });

  // ==================== COMPTE BANCAIRE & ALIMENTATION CAISSE ====================
  CompteBancaire.hasMany(AlimentationCaisse, {
    foreignKey: "compteId",
    as: "alimentations",
    onDelete: "SET NULL",
  });
  AlimentationCaisse.belongsTo(CompteBancaire, { foreignKey: "compteId", as: "compte" });

  // ==================== CAISSE & ALIMENTATION ====================
  Caisse.hasMany(AlimentationCaisse, {
    foreignKey: "caisseId",
    as: "alimentations",
    onDelete: "CASCADE",
  });
  AlimentationCaisse.belongsTo(Caisse, { foreignKey: "caisseId", as: "caisse" });

  // ==================== CAISSE & PAIEMENT ====================
  Caisse.hasMany(Paiement, {
    foreignKey: "caisseId",
    as: "paiements",
    onDelete: "RESTRICT",
  });
  Paiement.belongsTo(Caisse, { foreignKey: "caisseId", as: "caisse" });

  CompteBancaire.hasMany(Paiement, {
    foreignKey: "compteId",
    as: "paiements",
    onDelete: "RESTRICT",
  });
  Paiement.belongsTo(CompteBancaire, { foreignKey: "compteId", as: "compte" });

  Cheque.hasMany(Paiement, {
    foreignKey: "chequeId",
    as: "paiements",
    onDelete: "RESTRICT",
  });
  Paiement.belongsTo(Cheque, { foreignKey: "chequeId", as: "cheque" });

  // ==================== DEMANDE DEPENSE ====================
  Demandeur.hasMany(DemandeDepense, {
    foreignKey: "demandeurId",
    as: "demandesCreees",
    onDelete: "CASCADE",
  });
  DemandeDepense.belongsTo(Demandeur, { foreignKey: "demandeurId", as: "demandeur" });

  User.hasMany(DemandeDepense, {
    foreignKey: "approbateurId",
    as: "demandesApprouvees",
    onDelete: "SET NULL",
  });
  DemandeDepense.belongsTo(User, { foreignKey: "approbateurId", as: "approbateur" });

  DemandeDepense.hasMany(Facture, {
    foreignKey: "demandeId",
    as: "factures",
    onDelete: "CASCADE",
  });
  Facture.belongsTo(DemandeDepense, { foreignKey: "demandeId", as: "demande" });

  DemandeDepense.hasMany(Paiement, {
    foreignKey: "demandeId",
    as: "paiements",
    onDelete: "CASCADE",
  });
  Paiement.belongsTo(DemandeDepense, { foreignKey: "demandeId", as: "demande" });

  // ==================== SALAIRE ====================
  Demandeur.hasMany(Salaire, {
    foreignKey: "demandeurId",
    as: "salaires",
    onDelete: "CASCADE",
  });
  Salaire.belongsTo(Demandeur, { foreignKey: "demandeurId", as: "demandeur" });

  Salaire.hasMany(HistoriqueReport, {
    foreignKey: "salaireSourceId",
    as: "reportsSource",
    onDelete: "CASCADE",
  });
  Salaire.hasMany(HistoriqueReport, {
    foreignKey: "salaireCibleId",
    as: "reportsCible",
    onDelete: "CASCADE",
  });
  HistoriqueReport.belongsTo(Salaire, { foreignKey: "salaireSourceId", as: "sourceSalaire" });
  HistoriqueReport.belongsTo(Salaire, { foreignKey: "salaireCibleId", as: "cibleSalaire" });

  Demandeur.hasMany(PaiementSalaire, {
    foreignKey: "demandeurId",
    as: "paiementsSalaire",
    onDelete: "CASCADE",
  });
  PaiementSalaire.belongsTo(Demandeur, {
    foreignKey: "demandeurId",
    as: "demandeur",
  });

  Salaire.hasMany(PaiementSalaire, {
    foreignKey: "salaireId",
    as: "paiements",
    onDelete: "CASCADE",
  });
  PaiementSalaire.belongsTo(Salaire, {
    foreignKey: "salaireId",
    as: "salaire",
  });

  Caisse.hasMany(PaiementSalaire, {
    foreignKey: "caisseId",
    as: "paiementsSalaire",
    onDelete: "SET NULL",
  });
  PaiementSalaire.belongsTo(Caisse, {
    foreignKey: "caisseId",
    as: "caisse",
  });

  CompteBancaire.hasMany(PaiementSalaire, {
    foreignKey: "compteId",
    as: "paiementsSalaire",
    onDelete: "SET NULL",
  });
  PaiementSalaire.belongsTo(CompteBancaire, {
    foreignKey: "compteId",
    as: "compte",
  });

  Cheque.hasMany(PaiementSalaire, {
    foreignKey: "chequeId",
    as: "paiementsSalaire",
    onDelete: "SET NULL",
  });
  PaiementSalaire.belongsTo(Cheque, {
    foreignKey: "chequeId",
    as: "cheque",
  });

  // ==================== STOCK MASTER ====================
  StockFournisseur.hasMany(StockFourniture, {
    foreignKey: "fournisseurPrincipalId",
    as: "fournitures",
    onDelete: "SET NULL",
  });
  StockFourniture.belongsTo(StockFournisseur, {
    foreignKey: "fournisseurPrincipalId",
    as: "fournisseurPrincipalDetails",
  });

  StockFournisseur.hasMany(StockMovement, {
    foreignKey: "fournisseurId",
    as: "mouvementsStock",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(StockFournisseur, {
    foreignKey: "fournisseurId",
    as: "fournisseur",
  });

  // ==================== SITES & LOCATIONS ====================
  Site.hasMany(StockLocation, {
    foreignKey: "siteId",
    as: "locations",
    onDelete: "SET NULL",
  });
  StockLocation.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  Site.hasMany(DemandeDepense, {
    foreignKey: "siteId",
    as: "demandes",
    onDelete: "SET NULL",
  });
  DemandeDepense.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  Site.hasMany(Salaire, {
    foreignKey: "siteId",
    as: "salaires",
    onDelete: "SET NULL",
  });
  Salaire.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  // ==================== PRODUCTION & LOTS ====================
  Site.hasMany(ProductionBatch, {
    foreignKey: "siteId",
    as: "productions",
    onDelete: "RESTRICT",
  });
  ProductionBatch.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  StockLocation.hasMany(ProductionBatch, {
    foreignKey: "locationId",
    as: "productions",
    onDelete: "RESTRICT",
  });
  ProductionBatch.belongsTo(StockLocation, {
    foreignKey: "locationId",
    as: "location",
  });

  StockMatiere.hasMany(ProductionBatch, {
    foreignKey: "matiereId",
    as: "productions",
    onDelete: "RESTRICT",
  });
  ProductionBatch.belongsTo(StockMatiere, {
    foreignKey: "matiereId",
    as: "matiere",
  });

  ProductionBatch.hasMany(StockLot, {
    foreignKey: "productionBatchId",
    as: "lots",
    onDelete: "SET NULL",
  });
  StockLot.belongsTo(ProductionBatch, {
    foreignKey: "productionBatchId",
    as: "productionBatch",
  });

  StockLocation.hasMany(StockLot, {
    foreignKey: "locationId",
    as: "lots",
    onDelete: "RESTRICT",
  });
  StockLot.belongsTo(StockLocation, {
    foreignKey: "locationId",
    as: "location",
  });

  StockLot.hasMany(StockTransfer, {
    foreignKey: "stockLotId",
    as: "transfers",
    onDelete: "CASCADE",
  });
  StockTransfer.belongsTo(StockLot, {
    foreignKey: "stockLotId",
    as: "stockLot",
  });

  Site.hasMany(StockTransfer, {
    foreignKey: "siteId",
    as: "stockTransfers",
    onDelete: "SET NULL",
  });
  StockTransfer.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  StockLocation.hasMany(StockTransfer, {
    foreignKey: "sourceLocationId",
    as: "sourceTransfers",
    onDelete: "RESTRICT",
  });
  StockTransfer.belongsTo(StockLocation, {
    foreignKey: "sourceLocationId",
    as: "sourceLocation",
  });

  StockLocation.hasMany(StockTransfer, {
    foreignKey: "destinationLocationId",
    as: "destinationTransfers",
    onDelete: "RESTRICT",
  });
  StockTransfer.belongsTo(StockLocation, {
    foreignKey: "destinationLocationId",
    as: "destinationLocation",
  });

  ProductionBatch.hasMany(DemandeDepense, {
    foreignKey: "productionBatchId",
    as: "demandes",
    onDelete: "SET NULL",
  });
  DemandeDepense.belongsTo(ProductionBatch, {
    foreignKey: "productionBatchId",
    as: "productionBatch",
  });

  // ==================== TRANSFORMATION ====================
  Site.hasMany(TransformationBatch, {
    foreignKey: "siteId",
    as: "transformations",
    onDelete: "RESTRICT",
  });
  TransformationBatch.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  StockLocation.hasMany(TransformationBatch, {
    foreignKey: "locationId",
    as: "transformationsSource",
    onDelete: "RESTRICT",
  });
  TransformationBatch.belongsTo(StockLocation, {
    foreignKey: "locationId",
    as: "location",
  });

  StockLocation.hasMany(TransformationBatch, {
    foreignKey: "locationDestinationId",
    as: "transformationsDestination",
    onDelete: "SET NULL",
  });
  TransformationBatch.belongsTo(StockLocation, {
    foreignKey: "locationDestinationId",
    as: "locationDestination",
  });

  TransformationBatch.hasMany(TransformationLine, {
    foreignKey: "transformationBatchId",
    as: "lignes",
    onDelete: "CASCADE",
  });
  TransformationLine.belongsTo(TransformationBatch, {
    foreignKey: "transformationBatchId",
    as: "transformationBatch",
  });

  StockLot.hasMany(TransformationLine, {
    foreignKey: "stockLotId",
    as: "transformations",
    onDelete: "SET NULL",
  });
  TransformationLine.belongsTo(StockLot, {
    foreignKey: "stockLotId",
    as: "stockLot",
  });

  // ==================== SALES ====================
  Site.hasMany(Vente, {
    foreignKey: "siteId",
    as: "ventes",
    onDelete: "SET NULL",
  });
  Vente.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  StockLocation.hasMany(Vente, {
    foreignKey: "locationId",
    as: "ventes",
    onDelete: "SET NULL",
  });
  Vente.belongsTo(StockLocation, {
    foreignKey: "locationId",
    as: "location",
  });

  Vente.hasMany(VenteLigne, {
    foreignKey: "venteId",
    as: "lignes",
    onDelete: "CASCADE",
  });
  VenteLigne.belongsTo(Vente, {
    foreignKey: "venteId",
    as: "vente",
  });

  StockLot.hasMany(VenteLigne, {
    foreignKey: "stockLotId",
    as: "venteLignes",
    onDelete: "RESTRICT",
  });
  VenteLigne.belongsTo(StockLot, {
    foreignKey: "stockLotId",
    as: "stockLot",
  });

  // ==================== SALES / PAIEMENTS ====
  Vente.hasMany(Paiement, {
    foreignKey: "venteId",
    as: "paiements",
    onDelete: "SET NULL",
  });
  Paiement.belongsTo(Vente, {
    foreignKey: "venteId",
    as: "vente",
  });

  ContratFinancement.hasMany(Vente, {
    foreignKey: "contratFinancementId",
    as: "ventes",
    onDelete: "SET NULL",
  });
  Vente.belongsTo(ContratFinancement, {
    foreignKey: "contratFinancementId",
    as: "contratFinancement",
  });

  // ==================== FINANCING ====================
  Investisseur.hasMany(ContratFinancement, {
    foreignKey: "investisseurId",
    as: "contratsFinancement",
    onDelete: "SET NULL",
  });
  ContratFinancement.belongsTo(Investisseur, {
    foreignKey: "investisseurId",
    as: "investisseur",
  });

  Site.hasMany(ContratFinancement, {
    foreignKey: "siteId",
    as: "contratsFinancement",
    onDelete: "SET NULL",
  });
  ContratFinancement.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  ContratFinancement.hasMany(RetourFinancement, {
    foreignKey: "contratFinancementId",
    as: "retours",
    onDelete: "CASCADE",
  });
  RetourFinancement.belongsTo(ContratFinancement, {
    foreignKey: "contratFinancementId",
    as: "contrat",
  });

  MouvementCompte.hasMany(RetourFinancement, {
    foreignKey: "mouvementCompteId",
    as: "retoursFinancement",
    onDelete: "SET NULL",
  });
  RetourFinancement.belongsTo(MouvementCompte, {
    foreignKey: "mouvementCompteId",
    as: "mouvementCompte",
  });

  // ==================== COSTING ====================
  Site.hasMany(CostAllocation, {
    foreignKey: "siteId",
    as: "costAllocations",
    onDelete: "CASCADE",
  });
  CostAllocation.belongsTo(Site, {
    foreignKey: "siteId",
    as: "site",
  });

  ProductionBatch.hasMany(CostAllocation, {
    foreignKey: "productionBatchId",
    as: "costAllocations",
    onDelete: "SET NULL",
  });
  CostAllocation.belongsTo(ProductionBatch, {
    foreignKey: "productionBatchId",
    as: "productionBatch",
  });

  // ==================== INVENTORY ====================
  StockLocation.hasMany(InventoryCount, {
    foreignKey: "locationId",
    as: "inventaires",
    onDelete: "CASCADE",
  });
  InventoryCount.belongsTo(StockLocation, {
    foreignKey: "locationId",
    as: "location",
  });

  InventoryCount.hasMany(InventoryAdjustment, {
    foreignKey: "inventoryCountId",
    as: "ajustements",
    onDelete: "CASCADE",
  });
  InventoryAdjustment.belongsTo(InventoryCount, {
    foreignKey: "inventoryCountId",
    as: "inventoryCount",
  });

  StockLot.hasMany(InventoryAdjustment, {
    foreignKey: "stockLotId",
    as: "ajustements",
    onDelete: "SET NULL",
  });
  InventoryAdjustment.belongsTo(StockLot, {
    foreignKey: "stockLotId",
    as: "stockLot",
  });

  // ==================== STOCK MOVEMENT TRACEABILITY ====================
  Site.hasMany(StockMovement, {
    foreignKey: "siteId",
    as: "stockMovements",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(Site, {
    foreignKey: "siteId",
    as: "siteEntity",
  });

  StockLocation.hasMany(StockMovement, {
    foreignKey: "locationId",
    as: "stockMovements",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(StockLocation, {
    foreignKey: "locationId",
    as: "location",
  });

  StockLot.hasMany(StockMovement, {
    foreignKey: "stockLotId",
    as: "movements",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(StockLot, {
    foreignKey: "stockLotId",
    as: "stockLot",
  });

  ProductionBatch.hasMany(StockMovement, {
    foreignKey: "productionBatchId",
    as: "movements",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(ProductionBatch, {
    foreignKey: "productionBatchId",
    as: "productionBatch",
  });

  TransformationBatch.hasMany(StockMovement, {
    foreignKey: "transformationBatchId",
    as: "movements",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(TransformationBatch, {
    foreignKey: "transformationBatchId",
    as: "transformationBatch",
  });

  Vente.hasMany(StockMovement, {
    foreignKey: "venteId",
    as: "movements",
    onDelete: "SET NULL",
  });
  StockMovement.belongsTo(Vente, {
    foreignKey: "venteId",
    as: "vente",
  });

  console.log("✅ Sequelize associations initialized (Financial Management System)");
};

export {
  User,
  Banque,
  Cheque,
  Caisse,
  AlimentationCaisse,
  DemandeDepense,
  Facture,
  Paiement,
  Salaire,
  Demandeur,
  Investisseur,
  CompteBancaire,
  MouvementCompte,
  HistoriqueReport,
  PaiementSalaire,
  StockFournisseur,
  StockMatiere,
  StockEquipement,
  StockFourniture,
  StockMovement,
  Site,
  StockLocation,
  ProductionBatch,
  StockLot,
  StockTransfer,
  TransformationBatch,
  TransformationLine,
  Vente,
  VenteLigne,
  ContratFinancement,
  RetourFinancement,
  CostAllocation,
  InventoryCount,
  InventoryAdjustment,
  ownableModels,
  associateModels,
  sequelize,
};
