import Facture from "../models/Facture.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import { errorHandler } from "../../utils/error.js";
import { body, validationResult } from "express-validator";
import { ensureNumberInput } from "../utils/numberValidation.js";

// ➤ Créer une facture
export const createFacture = [
  body("numeroFacture")
    .trim()
    .isLength({ min: 3 })
    .withMessage("Numéro de facture invalide"),
  body("dateFacture")
    .isISO8601()
    .withMessage("Date de facture invalide"),
  body("montant")
    .isFloat({ min: 0.01 })
    .withMessage("Le montant doit être supérieur à 0"),
  body("nomFournisseur")
    .trim()
    .isLength({ min: 2 })
    .withMessage("Nom du fournisseur invalide"),

  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const {
        numeroFacture,
        dateFacture,
        dateEcheance,
        montant,
        tva = 0,
        nomFournisseur,
        ficheDocument,
        demandeId,
      } = req.body;

      // Vérifier l'unicité du numéro de facture
      const existingFacture = await Facture.findOne({
        where: { numeroFacture },
      });
      if (existingFacture) {
        return res
          .status(400)
          .json({ message: "Une facture avec ce numéro existe déjà" });
      }

      // Vérifier l'existence de la demande (optionnel)
      if (demandeId) {
        const demande = await DemandeDepense.findByPk(demandeId);
        if (!demande) {
          return next(errorHandler(404, "Demande non trouvée"));
        }
      }

      // Calculer le montant total avec TVA
      const montantNumber = ensureNumberInput(montant, "Le montant", { min: 0.01 });
      const tvaNumber =
        tva === undefined || tva === null || tva === ""
          ? 0
          : ensureNumberInput(tva, "La TVA", { min: 0 });
      const montantTVA = montantNumber * (tvaNumber / 100);
      const montantTotal = montantNumber + montantTVA;

      const newFacture = await Facture.create({
        numeroFacture,
        dateFacture,
        dateEcheance: dateEcheance || null,
        montant: montantNumber,
        tva: tvaNumber,
        montantTotal,
        nomFournisseur,
        ficheDocument: ficheDocument || null,
        demandeId: demandeId || null,
        statut: "emise",
      });

      res.status(201).json({
        message: "Facture créée avec succès",
        facture: newFacture,
      });
    } catch (error) {
      console.error("Erreur lors de la création de la facture:", error);
      next(error);
    }
  },
];

// ➤ Récupérer toutes les factures
export const getAllFactures = async (req, res, next) => {
  try {
    const { statut, page = 1, limit = 10 } = req.query;

    const where = {};
    if (statut) where.statut = statut;

    const offset = (page - 1) * limit;

    const { count, rows } = await Facture.findAndCountAll({
      where,
      include: [
        {
          model: DemandeDepense,
          as: "demande",
          attributes: [
            "id",
            "numeroDemande",
            "typeDepense",
            "montant",
            "statut",
          ],
        },
      ],
      order: [["dateFacture", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.status(200).json({
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit),
      factures: rows,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des factures:", error);
    next(error);
  }
};

// ➤ Récupérer une facture par ID
export const getFactureById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const facture = await Facture.findByPk(id, {
      include: [
        {
          model: DemandeDepense,
          as: "demande",
          attributes: ["id", "numeroDemande", "typeDepense", "montant"],
        },
      ],
    });

    if (!facture) {
      return next(errorHandler(404, "Facture non trouvée"));
    }

    res.status(200).json({ facture });
  } catch (error) {
    console.error("Erreur lors de la récupération de la facture:", error);
    next(error);
  }
};

// ➤ Mettre à jour le statut d'une facture
export const updateFactureStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { statut, montantPaye } = req.body;

    const facture = await Facture.findByPk(id);

    if (!facture) {
      return next(errorHandler(404, "Facture non trouvée"));
    }

    const validStatuts = [
      "brouillon",
      "emise",
      "payee",
      "partiellement_payee",
      "annulee",
    ];
    if (!validStatuts.includes(statut)) {
      return res
        .status(400)
        .json({
          message: `Statut invalide. Valeurs acceptées: ${validStatuts.join(", ")}`,
        });
    }

    // Si paiement partiel, vérifier que montantPaye < montantTotal
    if (statut === "partiellement_payee") {
      if (montantPaye === undefined || montantPaye === null || montantPaye === "") {
        return res
          .status(400)
          .json({
            message: "Le montant payé est requis pour un paiement partiel",
          });
      }

      const montantPayeNumber = ensureNumberInput(montantPaye, "Le montant paye", {
        min: 0,
      });

      if (montantPayeNumber > parseFloat(facture.montantTotal)) {
        return res
          .status(400)
          .json({
            message: `Le montant payé doit être entre 0 et ${facture.montantTotal}`,
          });
      }
    }

    await facture.update({
      statut,
      montantPaye:
        montantPaye === undefined || montantPaye === null || montantPaye === ""
          ? facture.montantPaye
          : ensureNumberInput(montantPaye, "Le montant paye", { min: 0 }),
    });

    res.status(200).json({
      message: "Statut de la facture mis à jour avec succès",
      facture,
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la facture:", error);
    next(error);
  }
};

// ➤ Ajouter une facture à une demande
export const attachFactureToDemande = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { demandeId } = req.body;

    const facture = await Facture.findByPk(id);

    if (!facture) {
      return next(errorHandler(404, "Facture non trouvée"));
    }

    const demande = await DemandeDepense.findByPk(demandeId);

    if (!demande) {
      return next(errorHandler(404, "Demande non trouvée"));
    }

    // Vérifier que le montant de la facture ne dépasse pas le montant de la demande
    if (parseFloat(facture.montantTotal) > parseFloat(demande.montant)) {
      return res
        .status(400)
        .json({
          message: "Le montant de la facture dépasse le montant de la demande",
        });
    }

    await facture.update({
      demandeId,
    });

    res.status(200).json({
      message: "Facture attachée à la demande avec succès",
      facture,
    });
  } catch (error) {
    console.error("Erreur lors de l'attachement de la facture:", error);
    next(error);
  }
};

// ➤ Récupérer les factures en attente de paiement
export const getFacturesEnAttente = async (req, res, next) => {
  try {
    const factures = await Facture.findAll({
      where: {
        statut: ["emise", "partiellement_payee"],
      },
      include: [
        {
          model: DemandeDepense,
          as: "demande",
          attributes: [
            "id",
            "numeroDemande",
            "typeDepense",
            "montant",
            "statut",
          ],
        },
      ],
      order: [["dateEcheance", "ASC"]],
    });

    // Ajouter le montant restant à payer
    const facturesAvecReste = factures.map((facture) => {
      const montantRestant =
        parseFloat(facture.montantTotal) -
        (parseFloat(facture.montantPaye) || 0);
      return {
        ...facture.toJSON(),
        montantRestant,
      };
    });

    res.status(200).json({
      total: facturesAvecReste.length,
      factures: facturesAvecReste,
    });
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des factures en attente:",
      error
    );
    next(error);
  }
};
