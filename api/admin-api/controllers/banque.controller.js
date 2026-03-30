import Banque from "../models/Banque.model.js";
import { errorHandler } from "../../utils/error.js";
import { body, validationResult } from "express-validator";

const normalizeOptionalText = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  const normalized = String(value).trim();
  return normalized.length ? normalized : null;
};

const banqueValidation = [
  body("nom")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Le nom doit comporter entre 2 et 100 caractères"),
  body("numeroCompte")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 5 })
    .withMessage("Le numéro de compte invalide"),
  body("statut")
    .optional()
    .isIn(["actif", "inactif", "suspendu"])
    .withMessage("Statut invalide"),
];

export const createBanque = [
  ...banqueValidation,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { nom, numeroCompte, telephone, adresse, responsable, statut } = req.body;
      const normalizedNumeroCompte = normalizeOptionalText(numeroCompte);

      if (normalizedNumeroCompte) {
        const existingBanque = await Banque.findOne({
          where: { numeroCompte: normalizedNumeroCompte },
        });

        if (existingBanque) {
          return res.status(400).json({
            message: "Une banque avec ce numéro de compte existe déjà",
          });
        }
      }

      const newBanque = await Banque.create({
        nom: nom.trim(),
        numeroCompte: normalizedNumeroCompte || null,
        email: null,
        telephone: normalizeOptionalText(telephone) || null,
        adresse: normalizeOptionalText(adresse) || null,
        responsable: normalizeOptionalText(responsable) || null,
        statut: statut || "actif",
      });

      res.status(201).json({
        message: "Banque créée avec succès",
        banque: newBanque,
      });
    } catch (error) {
      console.error("Erreur lors de la création de la banque:", error);
      next(error);
    }
  },
];

export const getAllBanques = async (_req, res, next) => {
  try {
    const banques = await Banque.findAll({
      attributes: [
        "id",
        "nom",
        "numeroCompte",
        "telephone",
        "adresse",
        "responsable",
        "statut",
        "createdAt",
      ],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      total: banques.length,
      banques,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des banques:", error);
    next(error);
  }
};

export const getBanqueById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const banque = await Banque.findByPk(id, {
      attributes: {
        exclude: ["email"],
      },
      include: [
        {
          association: "cheques",
          attributes: ["id", "numeroCheque", "montant", "statut", "dateEmission"],
        },
      ],
    });

    if (!banque) {
      return next(errorHandler(404, "Banque non trouvée"));
    }

    res.status(200).json({ banque });
  } catch (error) {
    console.error("Erreur lors de la récupération de la banque:", error);
    next(error);
  }
};

export const updateBanque = [
  ...banqueValidation,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { id } = req.params;
      const { nom, numeroCompte, telephone, adresse, responsable, statut } = req.body;

      const banque = await Banque.findByPk(id);
      if (!banque) {
        return next(errorHandler(404, "Banque non trouvée"));
      }

      const normalizedNumeroCompte = normalizeOptionalText(numeroCompte);

      if (normalizedNumeroCompte && normalizedNumeroCompte !== banque.numeroCompte) {
        const existingBanque = await Banque.findOne({
          where: { numeroCompte: normalizedNumeroCompte },
        });

        if (existingBanque) {
          return res.status(400).json({
            message: "Une autre banque avec ce numéro de compte existe déjà",
          });
        }
      }

      const updatePayload = {};

      if (nom !== undefined) {
        updatePayload.nom = String(nom).trim();
      }
      if (numeroCompte !== undefined) {
        updatePayload.numeroCompte = normalizedNumeroCompte;
      }
      if (Object.prototype.hasOwnProperty.call(req.body, "email")) {
        updatePayload.email = null;
      }
      if (telephone !== undefined) {
        updatePayload.telephone = normalizeOptionalText(telephone);
      }
      if (adresse !== undefined) {
        updatePayload.adresse = normalizeOptionalText(adresse);
      }
      if (responsable !== undefined) {
        updatePayload.responsable = normalizeOptionalText(responsable);
      }
      if (statut !== undefined) {
        updatePayload.statut = statut;
      }

      await banque.update(updatePayload);

      res.status(200).json({
        message: "Banque mise à jour avec succès",
        banque,
      });
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la banque:", error);
      next(error);
    }
  },
];

export const deleteBanque = async (req, res, next) => {
  try {
    const { id } = req.params;
    const banque = await Banque.findByPk(id);

    if (!banque) {
      return next(errorHandler(404, "Banque non trouvée"));
    }

    const [chequeCount, compteCount] = await Promise.all([
      banque.countCheques(),
      banque.countComptes(),
    ]);

    const blockingAssociations = [];

    if (chequeCount > 0) {
      blockingAssociations.push(`${chequeCount} chèque(s) associé(s)`);
    }

    if (compteCount > 0) {
      blockingAssociations.push(`${compteCount} compte(s) bancaire(s) associé(s)`);
    }

    if (blockingAssociations.length > 0) {
      return res.status(400).json({
        message: `Impossible de supprimer la banque. Elle a ${blockingAssociations.join(" et ")}.`,
      });
    }

    await banque.destroy();

    res.status(200).json({
      message: "Banque supprimée avec succès",
    });
  } catch (error) {
    console.error("Erreur lors de la suppression de la banque:", error);
    next(error);
  }
};
