import DemandeDepense from "../models/DemandeDepense.model.js";
import Facture from "../models/Facture.model.js";
import Paiement from "../models/Paiement.model.js";
import Banque from "../models/Banque.model.js";
import Caisse from "../models/Caisse.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Cheque from "../models/Cheque.model.js";
import User from "../models/user.model.js";
import Demandeur from "../models/demandeur.model.js";
import { errorHandler } from "../../utils/error.js";
import { body, validationResult } from "express-validator";
import { sequelize, Site, ProductionBatch } from "../models/index.model.new.js";
import { Op } from "sequelize";
import fs from "fs/promises";
import path from "path";
import {
  assertPaiementSourceSelection,
  reservePaiementSource,
} from "../utils/paiementSource.js";

const allowedUploadMimeTypes = ["image/jpeg", "image/png", "application/pdf"];
const demandeTypeOptions = ["fournitures", "transport", "carburant", "maintenance", "salaire", "autre"];
const demandePrioriteOptions = ["basse", "normale", "haute", "urgente"];

const toDateOnlyString = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
};

const saveUploadedFile = async (file, folder) => {
  const uploadsDir = path.join(process.cwd(), "uploads", folder);
  await fs.mkdir(uploadsDir, { recursive: true });
  const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
  const fileName = `${Date.now()}_${safeName}`;
  const fullPath = path.join(uploadsDir, fileName);
  await fs.writeFile(fullPath, file.buffer);
  return path.join("uploads", folder, fileName).replace(/\\/g, "/");
};

const removeUploadedFile = async (relativePath) => {
  if (!relativePath) return;
  const filePath = path.join(process.cwd(), relativePath.replace(/\\/g, "/"));
  await fs.unlink(filePath).catch(() => {});
};

const getDemandeHistorySnapshot = async (demandeId, options = {}) => {
  const [factureCount, paiementCount] = await Promise.all([
    Facture.count({
      where: { demandeId },
      transaction: options.transaction,
    }),
    Paiement.count({
      where: { demandeId },
      transaction: options.transaction,
    }),
  ]);

  return {
    factureCount,
    paiementCount,
    hasHistory: factureCount > 0 || paiementCount > 0,
  };
};

const ensureDemandeDraftWithoutHistory = async (demande, { transaction, actionLabel }) => {
  const history = await getDemandeHistorySnapshot(demande.id, { transaction });

  if (history.hasHistory) {
    throw errorHandler(
      400,
      `Impossible de ${actionLabel} ce besoin car une facture ou un paiement existe deja dans son historique`
    );
  }

  if (demande.statut !== "brouillon") {
    throw errorHandler(
      400,
      `Impossible de ${actionLabel} ce besoin tant qu'il n'est pas en brouillon`
    );
  }

  return history;
};

const resolveOperationalLinks = async ({ siteId, productionBatchId, transaction }) => {
  let site = null;
  let productionBatch = null;

  if (productionBatchId) {
    productionBatch = await ProductionBatch.findByPk(productionBatchId, {
      include: [{ model: Site, as: "site", attributes: ["id", "nom", "statut"] }],
      transaction,
    });
    if (!productionBatch) {
      throw errorHandler(404, "Lot de production introuvable");
    }
    if (productionBatch.site?.statut !== "actif") {
      throw errorHandler(400, "Le site lie a la production doit etre actif");
    }
    site = productionBatch.site || null;
  }

  if (siteId) {
    const requestedSite = await Site.findByPk(siteId, { transaction });
    if (!requestedSite) {
      throw errorHandler(404, "Site introuvable");
    }
    if (requestedSite.statut !== "actif") {
      throw errorHandler(400, "Le site doit etre actif");
    }
    if (site && requestedSite.id !== site.id) {
      throw errorHandler(400, "La production selectionnee n'appartient pas au site choisi");
    }
    site = requestedSite;
  }

  return {
    site,
    productionBatch,
  };
};

const demandeDetailInclude = [
  { model: User, as: "approbateur", attributes: ["id", "username", "email"] },
  { model: Demandeur, as: "demandeur", attributes: ["id", "nom", "prenom", "telephone", "departement", "poste"] },
  { model: Site, as: "site", attributes: ["id", "code", "nom", "type", "statut"] },
  {
    model: ProductionBatch,
    as: "productionBatch",
    attributes: ["id", "referenceLot", "dateProduction", "siteId", "locationId", "statut"],
  },
  {
    association: "factures",
    attributes: [
      "id",
      "numeroFacture",
      "dateFacture",
      "dateEcheance",
      "montant",
      "tva",
      "montantTotal",
      "montantPaye",
      "statut",
      "nomFournisseur",
      "adresseFournisseur",
      "ficheDocument",
      "observations",
      "createdAt",
      "updatedAt",
    ],
  },
  {
    association: "paiements",
    attributes: [
      "id",
      "numeroPaiement",
      "montant",
      "typePaiement",
      "sourceType",
      "statut",
      "datePaiement",
      "referenceBancaire",
      "motifRejection",
      "observations",
      "montantAvailable",
      "caisseId",
      "compteId",
      "chequeId",
      "createdAt",
      "updatedAt",
    ],
    include: [
      {
        model: Caisse,
        as: "caisse",
        attributes: ["id", "nom", "soldeActuel", "montantTotal", "montantDeclasse", "statut", "responsable"],
      },
      {
        model: CompteBancaire,
        as: "compte",
        attributes: ["id", "numeroCompte", "solde", "statut"],
        include: [
          {
            model: Banque,
            as: "banque",
            attributes: ["id", "nom"],
          },
        ],
      },
      {
        model: Cheque,
        as: "cheque",
        attributes: ["id", "numeroCheque", "montant", "montantUtilise", "statut", "compteId"],
        include: [
          {
            model: Banque,
            as: "banque",
            attributes: ["id", "nom"],
          },
          {
            model: CompteBancaire,
            as: "compte",
            attributes: ["id", "numeroCompte"],
          },
        ],
      },
    ],
  },
];

// ➤ Créer une nouvelle demande de dépense
export const createDemandeDepense = [
  body("typeDepense")
    .trim()
    .isIn(demandeTypeOptions)
    .withMessage("Type de dépense invalide"),
  body("description").optional().trim().isLength({ min: 3 }).withMessage("Description trop courte"),
  body("priorite")
    .optional()
    .trim()
    .isIn(demandePrioriteOptions)
    .withMessage("Priorite invalide"),
  body("demandeurId").notEmpty().withMessage("Le demandeur est requis"),

  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const {
        typeDepense,
        description,
        approbateurId,
        priorite = "normale",
        demandeurId,
        siteId,
        productionBatchId,
        categorieCout,
      } = req.body;

      // Vérifier l'approbateur (Users)
      if (approbateurId) {
        const approbateur = await User.findByPk(approbateurId);
        if (!approbateur) return next(errorHandler(404, "Approbateur non trouvé"));
      }

      // Vérifier le demandeur (table Demandeurs, pas Users)
      const demandeur = await Demandeur.findByPk(demandeurId);
      if (!demandeur) {
        return res.status(400).json({ message: "Demandeur introuvable" });
      }
      if (demandeur.typeEmploye !== "demandeur") {
        return res.status(400).json({
          message: "Seuls les profils de type demandeur peuvent porter un besoin",
        });
      }
      if (demandeur.statut !== "actif") {
        return res.status(400).json({
          message: "Impossible de creer un besoin pour un demandeur inactif",
        });
      }

      const operationalLinks = await resolveOperationalLinks({
        siteId,
        productionBatchId,
      });

      // Générer le numéro
      const numeroDemande = `DD-${Date.now()}`;

      // Gestion fichier justificatif
      let justificationPath = null;
      if (req.file) {
        if (req.file.size > 2 * 1024 * 1024) return res.status(400).json({ message: "Fichier < 2 Mo requis" });
        if (!allowedUploadMimeTypes.includes(req.file.mimetype)) {
          return res.status(400).json({ message: "Formats acceptés: JPG, PNG, PDF" });
        }
        justificationPath = await saveUploadedFile(req.file, "demandes");
      }

      const newDemande = await DemandeDepense.create({
        numeroDemande,
        typeDepense,
        montant: null,
        description: description && description.trim().length >= 3 ? description : "Justification non fournie",
        demandeurId,
        demandeurNom: `${demandeur.prenom} ${demandeur.nom}`,
        approbateurId: approbateurId || null,
        priorite,
        statut: "brouillon",
        justification: justificationPath,
        siteId: operationalLinks.site?.id || null,
        productionBatchId: operationalLinks.productionBatch?.id || null,
        categorieCout:
          (categorieCout && String(categorieCout).trim()) || typeDepense || "autre",
      });

      res.status(201).json({ message: "Demande créée (brouillon)", demande: newDemande });
    } catch (error) {
      console.error("Erreur lors de la création de la demande:", error);
      next(error);
    }
  },
];

// ➤ Récupérer toutes les demandes
export const getAllDemandes = async (req, res, next) => {
  try {
    const { statut, typeDepense, page = 1, limit = 10 } = req.query;
    const where = {};
    if (statut) where.statut = statut;
    if (typeDepense) where.typeDepense = typeDepense;

    const offset = (page - 1) * limit;

    const { count, rows } = await DemandeDepense.findAndCountAll({
      where,
      include: [
        { model: User, as: "approbateur", attributes: ["id", "username", "email"] },
        { model: Demandeur, as: "demandeur", attributes: ["id", "nom", "prenom", "telephone", "departement", "poste"] },
        { model: Site, as: "site", attributes: ["id", "code", "nom", "type", "statut"] },
        {
          model: ProductionBatch,
          as: "productionBatch",
          attributes: ["id", "referenceLot", "dateProduction", "siteId", "locationId", "statut"],
        },
        {
          association: "factures",
          attributes: [
            "id",
            "numeroFacture",
            "dateFacture",
            "montant",
            "montantTotal",
            "montantPaye",
            "statut",
            "ficheDocument",
            "createdAt",
          ],
          separate: true,
          order: [["createdAt", "DESC"]],
        },
      ],
      order: [["dateDemande", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      distinct: true,
    });

    res.status(200).json({
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit),
      demandes: rows,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des demandes:", error);
    next(error);
  }
};

// ➤ Récupérer une demande par ID
export const getDemandeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const demande = await DemandeDepense.findByPk(id, {
      include: demandeDetailInclude,
    });

    if (!demande) return next(errorHandler(404, "Demande non trouvée"));

    res.status(200).json({ demande });
  } catch (error) {
    console.error("Erreur lors de la récupération de la demande:", error);
    next(error);
  }
};

// ➤ Normaliser une demande en mode mono-utilisateur
export const submitDemande = async (req, res, next) => {
  try {
    const { id } = req.params;
    const demande = await DemandeDepense.findByPk(id);
    if (!demande) return next(errorHandler(404, "Demande non trouvée"));

    if (["payee", "remboursee"].includes(demande.statut)) {
      return res.status(400).json({
        message: "Ce besoin est déjà finalisé et ne peut plus repasser en brouillon",
      });
    }

    if (["soumise", "approuvee"].includes(demande.statut)) {
      await demande.update({ statut: "brouillon" });
    }

    res.status(200).json({
      message: "En mode mono-utilisateur, le besoin reste en brouillon jusqu'à la facturation puis au paiement",
      demande,
    });
  } catch (error) {
    next(error);
  }
};

// ➤ Enregistrer une facture sur une demande
export const approveDemande = [
  body("nomFournisseur")
    .trim()
    .isLength({ min: 2 })
    .withMessage("Le fournisseur est requis avant l'enregistrement de la facture"),
  body("montantFacture")
    .isFloat({ min: 0.01 })
    .withMessage("Le montant de la facture doit être supérieur à 0"),
  body("numeroFacture")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 3 })
    .withMessage("Le numéro de facture doit comporter au moins 3 caractères"),
  body("dateFacture")
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage("La date de facture est invalide"),
  body("observationsFacture").optional().trim(),

  async (req, res, next) => {
    let factureDocumentPath = null;
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const {
        numeroFacture,
        dateFacture,
        nomFournisseur,
        observationsFacture,
        montantFacture,
      } = req.body;

      const demande = await DemandeDepense.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!demande) {
        await transaction.rollback();
        return next(errorHandler(404, "Demande non trouvée"));
      }

      if (["payee", "remboursee"].includes(demande.statut)) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Ce besoin est déjà finalisé et ne peut plus recevoir de nouvelle facture",
        });
      }

      if (!["brouillon", "soumise", "approuvee"].includes(demande.statut)) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Seuls les besoins en cours peuvent être facturés",
        });
      }

      const factureCount = await Facture.count({
        where: { demandeId: demande.id },
        transaction,
      });

      if (factureCount > 0) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Une facture est deja enregistree sur ce besoin",
        });
      }

      const numeroFactureFinal = (numeroFacture || `FAC-${Date.now()}`).trim();

      const factureExistante = await Facture.findOne({
        where: { numeroFacture: numeroFactureFinal },
        transaction,
      });

      if (factureExistante) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Une facture avec ce numéro existe déjà",
        });
      }

      if (req.file) {
        if (req.file.size > 5 * 1024 * 1024) {
          await transaction.rollback();
          return res.status(400).json({ message: "La facture doit faire moins de 5 Mo" });
        }

        if (!allowedUploadMimeTypes.includes(req.file.mimetype)) {
          await transaction.rollback();
          return res.status(400).json({ message: "Formats acceptés pour la facture: JPG, PNG, PDF" });
        }

        factureDocumentPath = await saveUploadedFile(req.file, "factures");
      }

      const demandeDate = toDateOnlyString(demande.dateDemande) || toDateOnlyString(new Date());
      const factureDate = dateFacture ? toDateOnlyString(dateFacture) : demandeDate;

      if (!demandeDate || !factureDate) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Impossible de déterminer la date de la facture ou de la demande",
        });
      }

      if (factureDate < demandeDate) {
        await transaction.rollback();
        return res.status(400).json({
          message: "La date de facture ne peut pas être antérieure à la date de demande",
        });
      }

      const montantApprouve = parseFloat(montantFacture);

      await Facture.create(
        {
          numeroFacture: numeroFactureFinal,
          dateFacture: new Date(factureDate),
          montant: montantApprouve,
          tva: 0,
          montantTotal: montantApprouve,
          montantPaye: 0,
          nomFournisseur,
          ficheDocument: factureDocumentPath,
          demandeId: demande.id,
          observations: observationsFacture || null,
          statut: "emise",
        },
        { transaction }
      );

      await demande.update(
        {
          montant: montantApprouve,
          statut: "brouillon",
          dateValidation: new Date(),
          approbateurId: req.user?.id || null,
          observations: observationsFacture || demande.observations,
        },
        { transaction }
      );

      await transaction.commit();

      const demandeMaj = await DemandeDepense.findByPk(id, {
        include: demandeDetailInclude,
      });

      res.status(200).json({
        message: "Facture enregistrée sur le besoin",
        demande: demandeMaj,
      });
    } catch (error) {
      await transaction.rollback();
      await removeUploadedFile(factureDocumentPath);
      next(error);
    }
  },
];

// ➤ Rejeter une demande
export const rejectDemande = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const demande = await DemandeDepense.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!demande) {
      await transaction.rollback();
      return next(errorHandler(404, "Demande non trouvée"));
    }

    if (demande.statut === "rejetee") {
      await transaction.rollback();
      return res.status(400).json({ message: "Ce besoin est deja rejete" });
    }

    await ensureDemandeDraftWithoutHistory(demande, {
      transaction,
      actionLabel: "rejeter",
    });

    await demande.update({ statut: "rejetee" }, { transaction });
    await transaction.commit();
    res.status(200).json({ message: "Demande rejetée", demande });
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    next(error);
  }
};

// ➤ Payer une demande avec retrait de caisse
export const payDemande = [
  body("sourceType")
    .isIn(["caisse", "compte", "cheque"])
    .withMessage("La source de paiement est invalide"),
  body("caisseId").optional({ nullable: true, checkFalsy: true }).isUUID(),
  body("compteId").optional({ nullable: true, checkFalsy: true }).isUUID(),
  body("chequeId").optional({ nullable: true, checkFalsy: true }).isUUID(),
  body("referenceBancaire").custom((value, { req }) => {
    const normalized = typeof value === "string" ? value.trim() : "";
    if (req.body?.sourceType === "compte" && normalized.length < 3) {
      throw new Error("La référence de virement est requise pour un paiement par compte");
    }
    return true;
  }),
  body("observationsPaiement").optional().trim(),

  async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const {
        sourceType,
        caisseId,
        compteId,
        chequeId,
        referenceBancaire,
        observationsPaiement,
      } = req.body;

      const demande = await DemandeDepense.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!demande) {
        await transaction.rollback();
        return next(errorHandler(404, "Demande non trouvée"));
      }

      if (demande.statut === "payee") {
        await transaction.rollback();
        return res.status(400).json({ message: "Ce besoin est déjà payé" });
      }

      if (["rejetee", "remboursee"].includes(demande.statut)) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Ce besoin ne peut pas être payé dans son état actuel",
        });
      }

      const paiementExistant = await Paiement.findOne({
        where: {
          demandeId: id,
          statut: {
            [Op.in]: ["a_traiter", "valide"],
          },
        },
        transaction,
      });

      if (paiementExistant) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Un paiement existe déjà pour ce besoin",
        });
      }

      const facture = await Facture.findOne({
        where: { demandeId: demande.id },
        order: [["createdAt", "DESC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!facture) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Aucune facture liée à ce besoin. Ajoutez la facture avant le paiement.",
        });
      }

      const montantFacture = parseFloat(
        facture.montantTotal || facture.montant || demande.montant || 0
      );

      if (montantFacture < 0.01) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Le montant de la facture est invalide pour le paiement",
        });
      }

      const numeroPaiement = `PAY-${Date.now()}`;
      const now = new Date();

      assertPaiementSourceSelection({
        sourceType,
        caisseId,
        compteId,
        chequeId,
        typePaiement:
          sourceType === "caisse"
            ? "retrait_caisse"
            : sourceType === "compte"
              ? "virement"
              : "cheque",
        referenceBancaire,
      });

      const sourceReservation = await reservePaiementSource({
        sourceType,
        montant: montantFacture,
        caisseId,
        compteId,
        chequeId,
        description:
          observationsPaiement ||
          `Paiement du besoin ${demande.numeroDemande || demande.id} (${facture.numeroFacture || numeroPaiement})`,
        transaction,
      });

      await facture.update(
        {
          statut: "payee",
          montantPaye: montantFacture,
          observations: observationsPaiement || facture.observations,
        },
        { transaction }
      );

      const paiement = await Paiement.create(
        {
          numeroPaiement,
          montant: montantFacture,
          typePaiement:
            sourceType === "caisse"
              ? "retrait_caisse"
              : sourceType === "compte"
                ? "virement"
                : "cheque",
          sourceType,
          datePaiement: now,
          statut: "valide",
          observations: observationsPaiement || null,
          referenceBancaire:
            sourceType === "compte"
              ? referenceBancaire
              : referenceBancaire || facture.numeroFacture,
          montantAvailable: sourceReservation.montantAvailable,
          caisseId: sourceReservation.caisseId,
          compteId: sourceReservation.compteId,
          chequeId: sourceReservation.chequeId,
          demandeId: demande.id,
        },
        { transaction }
      );

      await demande.update(
        {
          statut: "payee",
          montantPaye: montantFacture,
          datePaiement: now,
          observations: observationsPaiement || demande.observations,
        },
        { transaction }
      );

      await transaction.commit();

      const demandeMaj = await DemandeDepense.findByPk(id, {
        include: demandeDetailInclude,
      });

      res.status(200).json({
        message: "Besoin payé avec succès",
        demande: demandeMaj,
        paiement,
        facture,
      });
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  },
];

// ➤ Mettre à jour une demande
export const updateDemande = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const demande = await DemandeDepense.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!demande) {
      await transaction.rollback();
      return next(errorHandler(404, "Demande non trouvée"));
    }

    await ensureDemandeDraftWithoutHistory(demande, {
      transaction,
      actionLabel: "modifier",
    });

    const fields = {};

    if (Object.prototype.hasOwnProperty.call(req.body, "typeDepense")) {
      const nextType = String(req.body.typeDepense || "").trim();
      if (!demandeTypeOptions.includes(nextType)) {
        await transaction.rollback();
        return res.status(400).json({ message: "Type de depense invalide" });
      }
      fields.typeDepense = nextType;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "priorite")) {
      const nextPriorite = String(req.body.priorite || "").trim();
      if (!demandePrioriteOptions.includes(nextPriorite)) {
        await transaction.rollback();
        return res.status(400).json({ message: "Priorite invalide" });
      }
      fields.priorite = nextPriorite;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "description")) {
      const nextDescription = String(req.body.description || "").trim();
      if (nextDescription.length > 0 && nextDescription.length < 3) {
        await transaction.rollback();
        return res.status(400).json({ message: "Description trop courte" });
      }
      fields.description = nextDescription || "Justification non fournie";
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "categorieCout")) {
      const nextCategorie = String(req.body.categorieCout || "").trim();
      fields.categorieCout = nextCategorie || null;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "demandeurId")) {
      const nextDemandeur = await Demandeur.findByPk(req.body.demandeurId, { transaction });
      if (!nextDemandeur) {
        await transaction.rollback();
        return res.status(400).json({ message: "Demandeur introuvable" });
      }
      if (nextDemandeur.typeEmploye !== "demandeur") {
        await transaction.rollback();
        return res.status(400).json({
          message: "Seuls les profils de type demandeur peuvent porter un besoin",
        });
      }
      if (nextDemandeur.statut !== "actif") {
        await transaction.rollback();
        return res.status(400).json({
          message: "Impossible d'affecter un besoin a un demandeur inactif",
        });
      }
      fields.demandeurId = nextDemandeur.id;
      fields.demandeurNom = `${nextDemandeur.prenom} ${nextDemandeur.nom}`;
    }

    if (
      Object.prototype.hasOwnProperty.call(req.body, "siteId") ||
      Object.prototype.hasOwnProperty.call(req.body, "productionBatchId")
    ) {
      const nextSiteId =
        req.body.siteId !== undefined ? req.body.siteId || null : demande.siteId || null;
      const nextProductionBatchId =
        req.body.productionBatchId !== undefined
          ? req.body.productionBatchId || null
          : demande.productionBatchId || null;
      const operationalLinks = await resolveOperationalLinks({
        siteId: nextSiteId,
        productionBatchId: nextProductionBatchId,
        transaction,
      });

      fields.siteId = operationalLinks.site?.id || null;
      fields.productionBatchId = operationalLinks.productionBatch?.id || null;
    }

    // Si un nouveau justificatif est fourni, le sauvegarder et supprimer l'ancien
    if (req.file) {
      if (req.file.size > 2 * 1024 * 1024) {
        await transaction.rollback();
        return res.status(400).json({ message: "Fichier < 2 Mo requis" });
      }
      if (!allowedUploadMimeTypes.includes(req.file.mimetype)) {
        await transaction.rollback();
        return res.status(400).json({ message: "Formats acceptés: JPG, PNG, PDF" });
      }
      const newFilePath = await saveUploadedFile(req.file, "demandes");

      // Supprimer l'ancien fichier si existant
      await removeUploadedFile(demande.justification);
      fields.justification = newFilePath;
    }

    await demande.update(fields, { transaction });
    await transaction.commit();
    res.status(200).json({ message: "Demande mise à jour", demande });
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    next(error);
  }
};

// ➤ Supprimer une demande
export const deleteDemande = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const demande = await DemandeDepense.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!demande) {
      await transaction.rollback();
      return next(errorHandler(404, "Demande non trouvée"));
    }

    await ensureDemandeDraftWithoutHistory(demande, {
      transaction,
      actionLabel: "supprimer",
    });

    const justificationPath = demande.justification;
    await demande.destroy({ transaction });
    await transaction.commit();
    await removeUploadedFile(justificationPath);
    res.status(200).json({ message: "Demande supprimée" });
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    next(error);
  }
};
