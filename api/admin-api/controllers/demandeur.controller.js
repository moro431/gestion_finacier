import { validationResult, body } from "express-validator";
import Demandeur from "../models/demandeur.model.js";
import sequelize from "../db/sequelize.js";
import Salaire from "../models/Salaire.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import PaiementSalaire from "../models/PaiementSalaire.model.js";
import HistoriqueReport from "../models/HistoriqueReport.model.js";
import { Op } from "sequelize";

const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/;

const hasUnpaidSalaireDebt = async (demandeurId, transaction) => {
  const impaye = await Salaire.findOne({
    where: {
      demandeurId,
      montantRestant: {
        [Op.gt]: 0,
      },
    },
    transaction,
  });

  return Boolean(impaye);
};

const hasDemandeurHistory = async (demandeurId, transaction) => {
  const [demandeCount, salaireCount, paiementCount, reportCount] = await Promise.all([
    DemandeDepense.count({ where: { demandeurId }, transaction }),
    Salaire.count({ where: { demandeurId }, transaction }),
    PaiementSalaire.count({ where: { demandeurId }, transaction }),
    HistoriqueReport.count({ where: { demandeurId }, transaction }),
  ]);

  return demandeCount > 0 || salaireCount > 0 || paiementCount > 0 || reportCount > 0;
};

const sanitizeDemandeur = (demandeurInstance) => {
  const demandeur =
    typeof demandeurInstance?.toJSON === "function"
      ? demandeurInstance.toJSON()
      : { ...demandeurInstance };

  delete demandeur.email;
  return demandeur;
};

// Validation pour créer un demandeur
export const validateCreateDemandeur = [
  body("nom").trim().notEmpty().withMessage("Le nom est requis").isLength({ min: 2 }),
  body("prenom").trim().notEmpty().withMessage("Le prénom est requis").isLength({ min: 2 }),
  body("telephone")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .matches(PHONE_REGEX)
    .withMessage("Le téléphone est invalide"),
  body("departement").optional().trim(),
  body("poste").optional().trim(),
  body("statut").optional().isIn(["actif", "inactif"]).withMessage("Statut invalide"),
  body("typeEmploye").optional().isIn(["demandeur", "employe"]).withMessage("Type invalide"),
  body("salaire").optional().isInt({ min: 0 }).withMessage("Salaire doit être un entier positif"),
  body("methodePaiementSalaire")
    .optional()
    .isIn(["cheque", "virement", "especes", "retrait_caisse"])
    .withMessage("Méthode de paiement salaire invalide"),
];

// Créer un demandeur
export const createDemandeur = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const transaction = await sequelize.transaction();
  try {
    const {
      nom,
      prenom,
      telephone,
      departement,
      poste,
      statut,
      typeEmploye,
      salaire,
      methodePaiementSalaire,
    } = req.body;

    if ((statut || "actif") === "inactif" && Number(salaire || 0) > 0) {
      await transaction.rollback();
      return res.status(400).json({
        message: "Un employé inactif ne peut pas recevoir de salaire.",
      });
    }

    const demandeur = await Demandeur.create(
      {
        nom,
        prenom,
        email: null,
        telephone,
        departement,
        poste,
        statut: statut || "actif",
        typeEmploye: typeEmploye || "employe",
        salaire: salaire || 0,
        methodePaiementSalaire: methodePaiementSalaire || "virement",
      },
      { transaction }
    );

    await transaction.commit();
    return res.status(201).json({
      message: "Demandeur créé avec succès",
      demandeur: sanitizeDemandeur(demandeur),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

// Récupérer tous les demandeurs
export const getAllDemandeurs = async (_req, res, next) => {
  try {
    const demandeurs = await Demandeur.findAll({ order: [["createdAt", "DESC"]] });
    return res.status(200).json({
      message: "Liste des demandeurs récupérée avec succès",
      total: demandeurs.length,
      demandeurs: demandeurs.map(sanitizeDemandeur),
    });
  } catch (error) {
    next(error);
  }
};

// Récupérer un demandeur par ID
export const getDemandeurById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const demandeur = await Demandeur.findByPk(id);
    if (!demandeur) return res.status(404).json({ message: "Demandeur non trouvé" });
    return res.status(200).json({
      message: "Demandeur récupéré avec succès",
      demandeur: sanitizeDemandeur(demandeur),
    });
  } catch (error) {
    next(error);
  }
};

// Mise à jour d'un demandeur
export const updateDemandeur = [
  body("nom").optional().trim().isLength({ min: 2 }),
  body("prenom").optional().trim().isLength({ min: 2 }),
  body("telephone").optional().trim(),
  body("departement").optional().trim(),
  body("poste").optional().trim(),
  body("statut").optional().isIn(["actif", "inactif"]),
  body("typeEmploye").optional().isIn(["demandeur", "employe"]),
  body("salaire").optional().isInt({ min: 0 }),
  body("methodePaiementSalaire")
    .optional()
    .isIn(["cheque", "virement", "especes", "retrait_caisse"]),

  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const transaction = await sequelize.transaction();
    try {
      const { id } = req.params;
      const {
        nom,
        prenom,
        telephone,
        departement,
        poste,
        statut,
        typeEmploye,
        salaire,
        methodePaiementSalaire,
      } = req.body;

      const demandeur = await Demandeur.findByPk(id, { transaction });
      if (!demandeur) {
        await transaction.rollback();
        return res.status(404).json({ message: "Demandeur non trouvé" });
      }

      const nextStatut = statut || demandeur.statut;
      const nextSalaire = salaire !== undefined ? Number(salaire) : Number(demandeur.salaire || 0);

      if (nextStatut === "inactif") {
        const hasDebt = await hasUnpaidSalaireDebt(id, transaction);
        if (hasDebt) {
          await transaction.rollback();
          return res.status(400).json({
            message:
              "Impossible de passer cet employé en inactif tant qu'il reste un salaire à payer.",
          });
        }

        if (nextSalaire > 0) {
          await transaction.rollback();
          return res.status(400).json({
            message: "Un employé inactif ne peut pas recevoir de salaire.",
          });
        }
      }

      if (nom) demandeur.nom = nom;
      if (prenom) demandeur.prenom = prenom;
      if (Object.prototype.hasOwnProperty.call(req.body, "email")) demandeur.email = null;
      if (telephone) demandeur.telephone = telephone;
      if (departement) demandeur.departement = departement;
      if (poste) demandeur.poste = poste;
      if (statut) demandeur.statut = statut;
      if (typeEmploye) demandeur.typeEmploye = typeEmploye;
      if (salaire !== undefined) demandeur.salaire = salaire;
      if (methodePaiementSalaire) demandeur.methodePaiementSalaire = methodePaiementSalaire;

      await demandeur.save({ transaction });
      await transaction.commit();

      return res.status(200).json({
        message: "Demandeur mis à jour avec succès",
        demandeur: sanitizeDemandeur(demandeur),
      });
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  },
];

// Supprimer un demandeur
export const deleteDemandeur = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const demandeur = await Demandeur.findByPk(id, { transaction });
    if (!demandeur) {
      await transaction.rollback();
      return res.status(404).json({ message: "Demandeur non trouvé" });
    }

    const hasHistory = await hasDemandeurHistory(id, transaction);
    if (hasHistory) {
      await transaction.rollback();
      return res.status(400).json({
        message:
          "Suppression impossible. Cet employé ou demandeur possède déjà un historique d'activité.",
      });
    }

    await demandeur.destroy({ transaction });
    await transaction.commit();
    return res.status(200).json({ message: "Demandeur supprimé avec succès" });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

// Récupérer les statistiques
export const getDemandeurStats = async (_req, res, next) => {
  try {
    const totalDemandeurs = await Demandeur.count();
    const activeDemandeurs = await Demandeur.count({ where: { statut: "actif" } });
    const inactiveDemandeurs = await Demandeur.count({ where: { statut: "inactif" } });

    return res.status(200).json({
      message: "Statistiques des demandeurs",
      stats: { totalDemandeurs, activeDemandeurs, inactiveDemandeurs },
    });
  } catch (error) {
    next(error);
  }
};
