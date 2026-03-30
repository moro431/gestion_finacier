import { body, validationResult } from "express-validator";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Banque from "../models/Banque.model.js";
import Investisseur from "../models/Investisseur.model.js";
import MouvementCompte from "../models/MouvementCompte.model.js";
import sequelize from "../db/sequelize.js";

const validationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array(), message: errors.array()[0]?.msg });
  }
  return null;
};

const compteStatuts = ["actif", "suspendu", "ferme"];

export const validateCreateCompte = [
  body("numeroCompte")
    .trim()
    .isLength({ min: 5 })
    .withMessage("Numero de compte invalide"),
  body("solde")
    .optional({ nullable: true })
    .isDecimal()
    .withMessage("Solde doit etre un nombre decimal"),
  body("banqueId").isUUID().withMessage("banqueId invalide"),
  body("investisseurId").isUUID().withMessage("investisseurId invalide"),
  body("statut")
    .optional()
    .isIn(compteStatuts)
    .withMessage("Statut invalide"),
];

export const validateUpdateCompte = [
  body("numeroCompte")
    .trim()
    .isLength({ min: 5 })
    .withMessage("Numero de compte invalide"),
  body("statut")
    .optional()
    .isIn(compteStatuts)
    .withMessage("Statut invalide"),
];

export const createCompte = [
  ...validateCreateCompte,
  async (req, res, next) => {
    const err = validationErrors(req, res);
    if (err) return;
    const transaction = await sequelize.transaction();
    try {
      const {
        numeroCompte,
        solde = 0,
        statut = "actif",
        banqueId,
        investisseurId,
      } = req.body;

      const existing = await CompteBancaire.findOne({ where: { numeroCompte }, transaction });
      if (existing) {
        await transaction.rollback();
        return res.status(400).json({ message: "Numero de compte deja utilise" });
      }

      const banque = await Banque.findByPk(banqueId, { transaction });
      if (!banque) {
        await transaction.rollback();
        return res.status(404).json({ message: "Banque introuvable" });
      }
      if (banque.statut !== "actif") {
        await transaction.rollback();
        return res.status(400).json({
          message: "Impossible de creer un compte avec une banque inactive ou suspendue",
        });
      }

      const investisseur = await Investisseur.findByPk(investisseurId, { transaction });
      if (!investisseur) {
        await transaction.rollback();
        return res.status(404).json({ message: "Investisseur introuvable" });
      }
      if (investisseur.statut !== "actif") {
        await transaction.rollback();
        return res.status(400).json({
          message: "Impossible de creer un compte pour un investisseur inactif",
        });
      }

      const compte = await CompteBancaire.create(
        {
          numeroCompte: numeroCompte.trim(),
          solde,
          statut,
          banqueId,
          investisseurId,
        },
        { transaction }
      );

      if (Number(solde || 0) > 0) {
        await MouvementCompte.create(
          {
            compteId: compte.id,
            type: "ENTREE",
            montant: Number(solde),
            soldeAvant: 0,
            soldeApres: Number(solde),
            description: `Solde initial du compte ${numeroCompte.trim()} - ${investisseur.nom}`,
            investisseurFluxType: "apport",
          },
          { transaction }
        );
      }

      await transaction.commit();

      const withRelations = await CompteBancaire.findByPk(compte.id, {
        include: [
          { model: Banque, as: "banque" },
          { model: Investisseur, as: "investisseur" },
        ],
      });
      res.status(201).json({ compte: withRelations });
    } catch (error) {
      if (!transaction.finished) {
        await transaction.rollback();
      }
      next(error);
    }
  },
];

export const getComptes = async (_req, res, next) => {
  try {
    const comptes = await CompteBancaire.findAll({
      include: [
        { model: Banque, as: "banque" },
        { model: Investisseur, as: "investisseur" },
      ],
      order: [["createdAt", "DESC"]],
    });
    res.json({ comptes });
  } catch (error) {
    next(error);
  }
};

export const getCompteById = async (req, res, next) => {
  try {
    const compte = await CompteBancaire.findByPk(req.params.id, {
      include: [
        { model: Banque, as: "banque" },
        { model: Investisseur, as: "investisseur" },
      ],
    });
    if (!compte) return res.status(404).json({ message: "Compte non trouve" });
    res.json({ compte });
  } catch (error) {
    next(error);
  }
};

export const updateCompte = [
  ...validateUpdateCompte,
  async (req, res, next) => {
    const err = validationErrors(req, res);
    if (err) return;
    try {
      const { id } = req.params;
      const compte = await CompteBancaire.findByPk(id);
      if (!compte) return res.status(404).json({ message: "Compte non trouve" });

      const { numeroCompte, statut } = req.body;

      const restrictedFields = ["solde", "banqueId", "investisseurId"];
      const hasRestrictedUpdate = restrictedFields.some((field) =>
        Object.prototype.hasOwnProperty.call(req.body, field)
      );

      if (hasRestrictedUpdate) {
        return res.status(400).json({
          message: "Modification interdite: banque, investisseur et solde initial ne peuvent pas etre changes.",
        });
      }

      if (numeroCompte && numeroCompte !== compte.numeroCompte) {
        const existing = await CompteBancaire.findOne({ where: { numeroCompte } });
        if (existing) return res.status(400).json({ message: "Numero de compte deja utilise" });
      }

      if (statut === "actif") {
        const [banque, investisseur] = await Promise.all([
          Banque.findByPk(compte.banqueId),
          compte.investisseurId ? Investisseur.findByPk(compte.investisseurId) : Promise.resolve(null),
        ]);

        if (banque && banque.statut !== "actif") {
          return res.status(400).json({
            message: "Impossible de reactiver un compte rattache a une banque inactive ou suspendue",
          });
        }

        if (investisseur && investisseur.statut !== "actif") {
          return res.status(400).json({
            message: "Impossible de reactiver un compte rattache a un investisseur inactif",
          });
        }
      }

      await compte.update({
        numeroCompte: numeroCompte.trim(),
        statut: statut || compte.statut,
      });

      const withRelations = await CompteBancaire.findByPk(compte.id, {
        include: [
          { model: Banque, as: "banque" },
          { model: Investisseur, as: "investisseur" },
        ],
      });
      res.json({ compte: withRelations });
    } catch (error) {
      next(error);
    }
  },
];

export const deleteCompte = async (req, res, next) => {
  try {
    return res.status(400).json({ message: "Suppression interdite : tracabilite requise." });
  } catch (error) {
    next(error);
  }
};
