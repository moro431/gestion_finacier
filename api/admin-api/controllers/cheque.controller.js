import Cheque from "../models/Cheque.model.js";
import Banque from "../models/Banque.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import MouvementCompte from "../models/MouvementCompte.model.js";
import { errorHandler } from "../../utils/error.js";
import { body, validationResult } from "express-validator";
import { Op } from "sequelize";
import sequelize from "../db/sequelize.js";

const chequeIncludes = [
  {
    model: Banque,
    as: "banque",
    attributes: ["id", "nom", "numeroCompte"],
  },
  {
    model: CompteBancaire,
    as: "compte",
    attributes: ["id", "numeroCompte", "statut", "banqueId"],
  },
];

// ➤ Créer un nouveau chèque
export const createCheque = [
  body("numeroCheque")
    .trim()
    .isLength({ min: 3 })
    .withMessage("Numéro de chèque invalide"),
  body("montant")
    .isFloat({ min: 0.01 })
    .withMessage("Le montant doit être supérieur à 0"),
  body("dateEmission")
    .isISO8601()
    .withMessage("Date d'émission invalide"),
  body("banqueId").isUUID().withMessage("ID banque invalide"),
  body("compteId").isUUID().withMessage("ID compte invalide"),

  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
        message: errors.array()[0]?.msg,
      });
    }

    try {
      const {
        numeroCheque,
        montant,
        dateEmission,
        banqueId,
        compteId,
        description,
        typeSource,
      } = req.body;

      // Vérifier l'existence de la banque
      const banque = await Banque.findByPk(banqueId);
      if (!banque) {
        return next(errorHandler(404, "Banque non trouvée"));
      }

      const compte = await CompteBancaire.findByPk(compteId);
      if (!compte) {
        return next(errorHandler(404, "Compte bancaire non trouvé"));
      }

      if (compte.banqueId !== banqueId) {
        return res
          .status(400)
          .json({ message: "Le compte sélectionné n'appartient pas à la banque choisie" });
      }

      if (compte.statut !== "actif") {
        return res
          .status(400)
          .json({ message: "Impossible de créer un chèque sur un compte suspendu ou fermé" });
      }

      // Vérifier l'unicité du numéro de chèque
      const existingCheque = await Cheque.findOne({
        where: { numeroCheque },
      });
      if (existingCheque) {
        return res
          .status(400)
          .json({ message: "Un chèque avec ce numéro existe déjà" });
      }

      const newCheque = await Cheque.create({
        numeroCheque,
        montant,
        dateEmission,
        banqueId,
        compteId,
        description: description || null,
        typeSource: typeSource || "externe",
      });

      const chequeWithRelations = await Cheque.findByPk(newCheque.id, {
        include: chequeIncludes,
      });

      res.status(201).json({
        message: "Chèque créé avec succès",
        cheque: chequeWithRelations,
      });
    } catch (error) {
      console.error("Erreur lors de la création du chèque:", error);
      next(error);
    }
  },
];

// ➤ Récupérer tous les chèques
export const getAllCheques = async (req, res, next) => {
  try {
    const { banqueId, statut, page = 1, limit = 10 } = req.query;

    const where = {};
    if (banqueId) where.banqueId = banqueId;
    if (statut) where.statut = statut;

    const offset = (page - 1) * limit;

    const { count, rows } = await Cheque.findAndCountAll({
      where,
      include: chequeIncludes,
      order: [["dateEmission", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.status(200).json({
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit),
      cheques: rows,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des chèques:", error);
    next(error);
  }
};

// ➤ Récupérer un chèque par ID
export const getChequeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const cheque = await Cheque.findByPk(id, {
      include: chequeIncludes,
    });

    if (!cheque) {
      return next(errorHandler(404, "Chèque non trouvé"));
    }

    res.status(200).json({ cheque });
  } catch (error) {
    console.error("Erreur lors de la récupération du chèque:", error);
    next(error);
  }
};

// ➤ Mettre à jour le statut d'un chèque
export const updateChequeStatus = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { statut, dateEncaissement } = req.body;

    const cheque = await Cheque.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!cheque) {
      await transaction.rollback();
      return next(errorHandler(404, "Chèque non trouvé"));
    }

    const validStatuts = ["en_attente", "encaisse", "rejete", "expire"];
    if (!validStatuts.includes(statut)) {
      await transaction.rollback();
      return res
        .status(400)
        .json({ message: `Statut invalide. Valeurs acceptées: ${validStatuts.join(", ")}` });
    }

    if (cheque.statut !== "en_attente") {
      await transaction.rollback();
      return res.status(400).json({
        message:
          "Ce chèque a déjà un statut final et ne peut plus être modifié.",
      });
    }

    const dateEmission = new Date(cheque.dateEmission);
    if (Number.isNaN(dateEmission.getTime())) {
      await transaction.rollback();
      return next(errorHandler(400, "La date d'émission du chèque est invalide"));
    }

    let parsedDateEncaissement = null;
    if (statut === "encaisse") {
      parsedDateEncaissement = dateEncaissement ? new Date(dateEncaissement) : new Date();
      if (Number.isNaN(parsedDateEncaissement.getTime())) {
        await transaction.rollback();
        return res.status(400).json({ message: "Date d'encaissement invalide" });
      }

      if (parsedDateEncaissement < dateEmission) {
        await transaction.rollback();
        return res.status(400).json({
          message:
            "La date d'encaissement ne peut pas être antérieure à la date de création du chèque.",
        });
      }
    }

    await cheque.update(
      {
        statut,
        dateEncaissement: statut === "encaisse" ? parsedDateEncaissement : null,
      },
      { transaction }
    );

    if (statut === "encaisse" && cheque.typeSource === "interne" && cheque.compteId) {
      const compte = await CompteBancaire.findByPk(cheque.compteId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!compte) {
        await transaction.rollback();
        return next(errorHandler(404, "Compte bancaire lié au chèque introuvable"));
      }

      if (compte.statut !== "actif") {
        await transaction.rollback();
        return res.status(400).json({
          message:
            "Le compte lié doit être actif pour encaisser un chèque interne.",
        });
      }

      const montantCheque = Number(cheque.montant || 0);
      const soldeAvant = Number(compte.solde || 0);
      const soldeApres = soldeAvant + montantCheque;

      await MouvementCompte.create(
        {
          compteId: compte.id,
          type: "ENTREE",
          montant: montantCheque,
          soldeAvant,
          soldeApres,
          dateOperation: parsedDateEncaissement,
          description:
            cheque.description ||
            `Encaissement du chèque interne ${cheque.numeroCheque}`,
          investisseurFluxType: "neutre",
          destinationType: "autre",
        },
        { transaction }
      );

      await compte.update({ solde: soldeApres }, { transaction });
    }

    const chequeWithRelations = await Cheque.findByPk(cheque.id, {
      include: chequeIncludes,
      transaction,
    });

    await transaction.commit();

    const chequeJson = chequeWithRelations?.toJSON ? chequeWithRelations.toJSON() : chequeWithRelations;
    const montantDisponible =
      Number(chequeJson?.montant || 0) - Number(chequeJson?.montantUtilise || 0);

    res.status(200).json({
      message: "Statut du chèque mis à jour avec succès",
      cheque: {
        ...chequeJson,
        montantDisponible,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Erreur lors de la mise à jour du chèque:", error);
    next(error);
  }
};

// ➤ Récupérer les chèques disponibles (non utilisés)
export const getAvailableCheques = async (req, res, next) => {
  try {
    const cheques = await Cheque.findAll({
      where: {
        statut: "encaisse",
      },
      include: chequeIncludes,
      order: [["dateEmission", "DESC"]],
    });

    const chequesAvailables = cheques.map((cheque) => {
      const montantDisponible = cheque.montant - cheque.montantUtilise;
      return {
        ...cheque.toJSON(),
        montantDisponible,
      };
    }).filter((c) => parseFloat(c.montantDisponible || 0) > 0);

    res.status(200).json({
      total: chequesAvailables.length,
      cheques: chequesAvailables,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des chèques disponibles:", error);
    next(error);
  }
};
