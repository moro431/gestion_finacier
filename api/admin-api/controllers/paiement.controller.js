import Paiement from "../models/Paiement.model.js";
import Caisse from "../models/Caisse.model.js";
import Banque from "../models/Banque.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Cheque from "../models/Cheque.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import Facture from "../models/Facture.model.js";
import { errorHandler } from "../../utils/error.js";
import { body, validationResult } from "express-validator";
import { sequelize } from "../models/index.model.new.js";
import {
  assertPaiementSourceSelection,
  reservePaiementSource,
  restorePaiementSource,
} from "../utils/paiementSource.js";

const paiementIncludes = [
  {
    model: Caisse,
    as: "caisse",
    attributes: ["id", "nom", "soldeActuel", "montantTotal", "montantDeclasse", "statut"],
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
  {
    model: DemandeDepense,
    as: "demande",
    attributes: ["id", "numeroDemande", "typeDepense", "montant"],
  },
];

const toNumber = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getLatestFacture = async ({ demandeId, transaction }) =>
  Facture.findOne({
    where: { demandeId },
    order: [["createdAt", "DESC"]],
    transaction,
    lock: transaction?.LOCK.UPDATE,
  });

const syncDemandeFactureState = async ({ demandeId, transaction, paidAt = null }) => {
  const demande = await DemandeDepense.findByPk(demandeId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!demande) {
    return { demande: null, facture: null, montantFacture: 0, totalValide: 0 };
  }

  const facture = await getLatestFacture({ demandeId, transaction });
  if (!facture) {
    return { demande, facture: null, montantFacture: 0, totalValide: 0 };
  }

  const paiementsValides = await Paiement.findAll({
    where: {
      demandeId,
      statut: "valide",
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  const totalValide = paiementsValides.reduce(
    (sum, paiement) => sum + toNumber(paiement.montant),
    0
  );
  const montantFacture = toNumber(facture.montantTotal || facture.montant || demande.montant);
  const totalRegle = Math.min(totalValide, montantFacture);

  let factureStatut = "emise";
  if (montantFacture > 0 && totalRegle >= montantFacture) {
    factureStatut = "payee";
  } else if (totalRegle > 0) {
    factureStatut = "partiellement_payee";
  }

  await facture.update(
    {
      montantPaye: totalRegle,
      statut: factureStatut,
    },
    { transaction }
  );

  await demande.update(
    {
      montantPaye: totalRegle,
      datePaiement: factureStatut === "payee" ? paidAt || new Date() : null,
      statut: factureStatut === "payee" ? "payee" : "brouillon",
    },
    { transaction }
  );

  return { demande, facture, montantFacture, totalValide: totalRegle };
};

// ➤ Créer un paiement
export const createPaiement = [
  body("montant")
    .isFloat({ min: 0.01 })
    .withMessage("Le montant doit être supérieur à 0"),
  body("typePaiement")
    .isIn(["cheque", "especes", "virement", "retrait_caisse"])
    .withMessage("Type de paiement invalide"),
  body("demandeId").isUUID().withMessage("ID demande invalide"),
  body("sourceType")
    .isIn(["caisse", "compte", "cheque"])
    .withMessage("Source de paiement invalide"),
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

  async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({
          errors: errors.array(),
          message: errors.array()[0]?.msg,
        });
      }

      const {
        montant,
        typePaiement,
        sourceType,
        caisseId,
        compteId,
        chequeId,
        demandeId,
        motif,
        observations,
        referenceBancaire,
      } = req.body;

      // Vérifier l'existence de la demande
      const demande = await DemandeDepense.findByPk(demandeId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!demande) {
        await transaction.rollback();
        return next(errorHandler(404, "Demande non trouvée"));
      }

      if (demande.statut === "payee") {
        await transaction.rollback();
        return res.status(400).json({
          message: "Ce besoin est déjà payé",
        });
      }

      if (["rejetee", "remboursee"].includes(demande.statut)) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Ce besoin ne peut pas être payé dans son état actuel",
        });
      }

      const facture = await getLatestFacture({ demandeId, transaction });

      if (!facture) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Aucune facture liée à ce besoin. Ajoutez la facture avant le paiement.",
        });
      }

      const paiementExistant = await Paiement.findOne({
        where: {
          demandeId,
          statut: "a_traiter",
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (paiementExistant) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Un paiement est deja en attente de validation pour ce besoin",
        });
      }

      const { montantFacture, totalValide } = await syncDemandeFactureState({
        demandeId,
        transaction,
      });
      const montantRestant = Math.max(0, montantFacture - totalValide);

      if (montantRestant < 0.01) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Ce besoin est deja integralement regle",
        });
      }

      if (Math.abs(toNumber(montant) - montantRestant) > 0.009) {
        await transaction.rollback();
        return res.status(400).json({
          message: `Le paiement doit couvrir exactement le restant de la facture: ${montantRestant.toFixed(2)} UM`,
        });
      }

      // Générer le numéro de paiement
      const numeroPaiement = `PAY-${Date.now()}`;

      assertPaiementSourceSelection({
        sourceType,
        caisseId,
        compteId,
        chequeId,
        typePaiement,
        referenceBancaire,
      });

      const sourceReservation = await reservePaiementSource({
        sourceType,
        montant: montantRestant,
        caisseId,
        compteId,
        chequeId,
        description:
          observations ||
          motif ||
          `Paiement ${numeroPaiement} pour le besoin ${demande.numeroDemande || demande.id}`,
        transaction,
      });

      const paiement = await Paiement.create(
        {
          numeroPaiement,
          montant: montantRestant,
          typePaiement,
          sourceType,
          caisseId: sourceReservation.caisseId,
          compteId: sourceReservation.compteId,
          chequeId: sourceReservation.chequeId,
          demandeId,
          statut: "a_traiter",
          observations: observations || motif || null,
          referenceBancaire: referenceBancaire || null,
          montantAvailable: sourceReservation.montantAvailable,
        },
        { transaction }
      );

      await transaction.commit();

      const paiementWithRelations = await Paiement.findByPk(paiement.id, {
        include: paiementIncludes,
      });

      res.status(201).json({
        message: "Paiement créé avec succès",
        paiement: paiementWithRelations,
      });
    } catch (error) {
      await transaction.rollback();
      console.error("Erreur lors de la création du paiement:", error);
      next(error);
    }
  },
];

// ➤ Récupérer tous les paiements
export const getAllPaiements = async (req, res, next) => {
  try {
    const { statut, typePaiement, page = 1, limit = 10 } = req.query;

    const where = {};
    if (statut) where.statut = statut;
    if (typePaiement) where.typePaiement = typePaiement;

    const offset = (page - 1) * limit;

    const { count, rows } = await Paiement.findAndCountAll({
      where,
      include: paiementIncludes,
      order: [["datePaiement", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.status(200).json({
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit),
      paiements: rows,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des paiements:", error);
    next(error);
  }
};

// ➤ Récupérer un paiement par ID
export const getPaiementById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const paiement = await Paiement.findByPk(id, {
      include: paiementIncludes,
    });

    if (!paiement) {
      return next(errorHandler(404, "Paiement non trouvé"));
    }

    res.status(200).json({ paiement });
  } catch (error) {
    console.error("Erreur lors de la récupération du paiement:", error);
    next(error);
  }
};

// ➤ Valider un paiement
export const validatePaiement = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;

    const paiement = await Paiement.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!paiement) {
      await transaction.rollback();
      return next(errorHandler(404, "Paiement non trouvé"));
    }

    if (paiement.statut !== "a_traiter") {
      await transaction.rollback();
      return res
        .status(400)
        .json({
          message: "Seuls les paiements en attente peuvent être validés",
        });
    }

    assertPaiementSourceSelection({
      sourceType: paiement.sourceType,
      caisseId: paiement.caisseId,
      compteId: paiement.compteId,
      chequeId: paiement.chequeId,
      typePaiement: paiement.typePaiement,
      referenceBancaire: paiement.referenceBancaire,
    });

    const paidAt = new Date();

    await paiement.update(
      {
        statut: "valide",
        datePaiement: paidAt,
      },
      { transaction }
    );

    await syncDemandeFactureState({
      demandeId: paiement.demandeId,
      transaction,
      paidAt,
    });

    await transaction.commit();

    res.status(200).json({
      message: "Paiement validé avec succès",
      paiement: await paiement.reload({ include: paiementIncludes }),
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Erreur lors de la validation du paiement:", error);
    next(error);
  }
};

// ➤ Rejeter un paiement
export const rejectPaiement = [
  body("motifRejection")
    .isLength({ min: 5 })
    .withMessage("Le motif du rejet doit être spécifié"),

  async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({
          errors: errors.array(),
          message: errors.array()[0]?.msg,
        });
      }

      const { id } = req.params;
      const { motifRejection } = req.body;

      const paiement = await Paiement.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!paiement) {
        await transaction.rollback();
        return next(errorHandler(404, "Paiement non trouvé"));
      }

      if (paiement.statut !== "a_traiter") {
        await transaction.rollback();
        return res
          .status(400)
          .json({
            message: "Seuls les paiements en attente peuvent être rejetés",
          });
      }

      await restorePaiementSource({
        paiement,
        transaction,
        reason: `Rejet du paiement ${paiement.numeroPaiement || paiement.id}`,
      });

      await paiement.update(
        {
          statut: "rejete",
          motifRejection,
        },
        { transaction }
      );

      await transaction.commit();

      res.status(200).json({
        message: "Paiement rejeté avec succès",
        paiement: await paiement.reload({ include: paiementIncludes }),
      });
    } catch (error) {
      await transaction.rollback();
      console.error("Erreur lors du rejet du paiement:", error);
      next(error);
    }
  },
];

// ➤ Récupérer les paiements en attente de validation
export const getPaiementsEnAttente = async (req, res, next) => {
  try {
    const paiements = await Paiement.findAll({
      where: {
        statut: "a_traiter",
      },
      include: paiementIncludes,
      order: [["datePaiement", "ASC"]],
    });

    res.status(200).json({
      total: paiements.length,
      paiements,
    });
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des paiements en attente:",
      error
    );
    next(error);
  }
};

// ➤ Rembourser un paiement
export const refundPaiement = [
  body("motif").isLength({ min: 5 }).withMessage("Le motif doit être spécifié"),

  async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({
          errors: errors.array(),
          message: errors.array()[0]?.msg,
        });
      }

      const { id } = req.params;
      const { motif } = req.body;

      const paiement = await Paiement.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!paiement) {
        await transaction.rollback();
        return next(errorHandler(404, "Paiement non trouvé"));
      }

      if (paiement.statut !== "valide") {
        await transaction.rollback();
        return res
          .status(400)
          .json({
            message: "Seuls les paiements validés peuvent être remboursés",
          });
      }

      await restorePaiementSource({
        paiement,
        transaction,
        reason: `Remboursement du paiement ${paiement.numeroPaiement || paiement.id}`,
      });

      await paiement.update(
        {
          statut: "remboursee",
          motifRejection: motif,
        },
        { transaction }
      );

      await syncDemandeFactureState({
        demandeId: paiement.demandeId,
        transaction,
      });

      await transaction.commit();

      res.status(200).json({
        message: "Paiement remboursé avec succès",
        paiement: await paiement.reload({ include: paiementIncludes }),
      });
    } catch (error) {
      await transaction.rollback();
      console.error("Erreur lors du remboursement du paiement:", error);
      next(error);
    }
  },
];
