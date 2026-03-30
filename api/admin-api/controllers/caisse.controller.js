import Caisse from "../models/Caisse.model.js";
import AlimentationCaisse from "../models/AlimentationCaisse.model.js";
import Cheque from "../models/Cheque.model.js";
import Banque from "../models/Banque.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Paiement from "../models/Paiement.model.js";
import PaiementSalaire from "../models/PaiementSalaire.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import Salaire from "../models/Salaire.model.js";
import Demandeur from "../models/demandeur.model.js";
import { errorHandler } from "../../utils/error.js";
import { body, param, validationResult } from "express-validator";
import { sequelize } from "../models/index.model.new.js";

const toNumber = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getOpenCaisse = async (caisseId, { transaction, lock = false } = {}) => {
  const caisse = await Caisse.findByPk(caisseId, {
    transaction,
    lock: lock && transaction ? transaction.LOCK.UPDATE : undefined,
  });

  if (!caisse) {
    throw errorHandler(404, "Caisse non trouvée");
  }

  if (caisse.statut !== "ouverte") {
    throw errorHandler(
      400,
      "La caisse doit etre ouverte pour autoriser une alimentation ou un retrait"
    );
  }

  return caisse;
};

// ➤ Créer une caisse
export const createCaisse = [
  body("nom")
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage("Le nom doit comporter au moins 2 caractères"),
  body("statut")
    .optional()
    .isIn(["ouverte", "fermee", "suspendue"])
    .withMessage("Statut invalide"),
  body("responsable")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 2 })
    .withMessage("Le responsable doit comporter au moins 2 caractères"),
  body("soldeInitial")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Le solde initial doit être >= 0"),

  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { nom, soldeInitial, statut = "ouverte", responsable, observations } = req.body;

      const newCaisse = await Caisse.create({
        nom: nom || "Caisse Principale",
        soldeInitial: soldeInitial || 0,
        soldeActuel: soldeInitial || 0,
        statut,
        responsable: responsable?.trim() || req.user?.username || "Admin",
        observations: observations?.trim() || null,
      });

      res.status(201).json({
        message: "Caisse créée avec succès",
        caisse: newCaisse,
      });
    } catch (error) {
      console.error("Erreur lors de la création de la caisse:", error);
      next(error);
    }
  },
];

// ➤ Récupérer toutes les caisses
export const getAllCaisses = async (req, res, next) => {
  try {
    const caisses = await Caisse.findAll({
      include: [
        {
          association: "alimentations",
          attributes: [
            "id",
            "montant",
            "dateAlimentation",
            "statut",
            "chequeId",
            "typeAlimentation",
            "observations",
            "referenceTransaction",
            "compteId",
          ],
          order: [["dateAlimentation", "DESC"]],
          include: [
            {
              model: Cheque,
              as: "cheque",
              attributes: ["id", "numeroCheque", "montant"],
              include: [
                {
                  model: Banque,
                  as: "banque",
                  attributes: ["nom"],
                },
              ],
            },
            {
              model: CompteBancaire,
              as: "compte",
              attributes: ["id", "numeroCompte"],
              include: [
                {
                  model: Banque,
                  as: "banque",
                  attributes: ["nom"],
                },
              ],
            },
          ],
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    const caisseStats = caisses.map((caisse) => ({
      ...caisse.toJSON(),
      nombreAlimentations: caisse.alimentations.length,
    }));

    res.status(200).json({
      total: caisseStats.length,
      caisses: caisseStats,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des caisses:", error);
    next(error);
  }
};

// ➤ Récupérer une caisse par ID
export const getCaisseById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const caisse = await Caisse.findByPk(id, {
      include: [
        {
          association: "alimentations",
          attributes: [
            "id",
            "montant",
            "dateAlimentation",
            "statut",
            "chequeId",
            "typeAlimentation",
            "observations",
            "referenceTransaction",
            "compteId",
          ],
          order: [["dateAlimentation", "DESC"]],
          include: [
            {
              model: Cheque,
              as: "cheque",
              attributes: ["id", "numeroCheque", "montant"],
              include: [
                {
                  model: Banque,
                  as: "banque",
                  attributes: ["nom"],
                },
              ],
            },
            {
              model: CompteBancaire,
              as: "compte",
              attributes: ["id", "numeroCompte"],
              include: [
                {
                  model: Banque,
                  as: "banque",
                  attributes: ["nom"],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!caisse) {
      return next(errorHandler(404, "Caisse non trouvée"));
    }

    const paiementsBesoins = await Paiement.findAll({
      where: { caisseId: id },
      attributes: [
        "id",
        "numeroPaiement",
        "montant",
        "typePaiement",
        "datePaiement",
        "statut",
        "observations",
        "referenceBancaire",
        "demandeId",
      ],
      include: [
        {
          model: DemandeDepense,
          as: "demande",
          attributes: ["id", "numeroDemande", "typeDepense", "statut"],
        },
      ],
      order: [["datePaiement", "DESC"]],
    });

    const paiementsSalaires = await PaiementSalaire.findAll({
      where: { caisseId: id },
      attributes: [
        "id",
        "montant",
        "methodePaiement",
        "datePaiement",
        "observations",
        "referencePaiement",
        "salaireId",
        "demandeurId",
      ],
      include: [
        {
          model: Salaire,
          as: "salaire",
          attributes: ["id", "mois"],
        },
        {
          model: Demandeur,
          as: "demandeur",
          attributes: ["id", "nom", "prenom"],
        },
      ],
      order: [["datePaiement", "DESC"]],
    });

    const alimentationsJson = caisse.alimentations.map((item) =>
      typeof item.toJSON === "function" ? item.toJSON() : item
    );

    const retraitsManuels = alimentationsJson
      .filter(
        (item) =>
          item.typeAlimentation === "retrait_caisse" || parseFloat(item.montant || 0) < 0
      )
      .map((item) => ({
        id: `manuel-${item.id}`,
        retraitId: item.id,
        typeRetrait: "retrait_manuel",
        sourceType: "manuel",
        sourceId: item.id,
        montant: Math.abs(parseFloat(item.montant || 0)),
        dateOperation: item.dateAlimentation,
        statut: item.statut || "valide",
        reference: item.referenceTransaction || null,
        referenceInterne: item.id,
        sourceLabel: "Retrait manuel",
        sourceRoute: null,
        observations: item.observations || null,
      }));

    const retraitsBesoins = paiementsBesoins.map((item) => ({
      id: `besoin-${item.id}`,
      retraitId: item.id,
      typeRetrait: "paiement_besoin",
      sourceType: "demande",
      sourceId: item.demandeId,
      demandeId: item.demandeId,
      montant: parseFloat(item.montant || 0),
      dateOperation: item.datePaiement,
      statut: item.statut || "valide",
      reference: item.referenceBancaire || null,
      referenceInterne: item.numeroPaiement || item.id,
      sourceLabel: item.demande?.numeroDemande || "Besoin",
      sourceRoute: "/finance/besoins",
      observations: item.observations || null,
      demande: item.demande
        ? {
            id: item.demande.id,
            numeroDemande: item.demande.numeroDemande,
            typeDepense: item.demande.typeDepense,
            statut: item.demande.statut,
          }
        : null,
    }));

    const retraitsSalaires = paiementsSalaires.map((item) => {
      const employeLabel = [item.demandeur?.prenom, item.demandeur?.nom].filter(Boolean).join(" ");
      const salaireLabel = item.salaire?.mois ? ` - ${item.salaire.mois}` : "";
      return {
        id: `salaire-${item.id}`,
        retraitId: item.id,
        typeRetrait: "paiement_salaire",
        sourceType: "salaire",
        sourceId: item.demandeurId,
        demandeurId: item.demandeurId,
        salaireId: item.salaireId,
        montant: parseFloat(item.montant || 0),
        dateOperation: item.datePaiement,
        statut: "valide",
        reference: item.referencePaiement || null,
        referenceInterne: item.id,
        sourceLabel: employeLabel || salaireLabel ? `${employeLabel || "Employé"}${salaireLabel}` : "Salaire",
        sourceRoute: "/finance/salaires",
        observations: item.observations || null,
        salaire: item.salaire
          ? {
              id: item.salaire.id,
              mois: item.salaire.mois,
            }
          : null,
        demandeur: item.demandeur
          ? {
              id: item.demandeur.id,
              nom: item.demandeur.nom,
              prenom: item.demandeur.prenom,
            }
          : null,
      };
    });

    const retraits = [...retraitsManuels, ...retraitsBesoins, ...retraitsSalaires].sort(
      (a, b) =>
        new Date(b.dateOperation || 0).getTime() - new Date(a.dateOperation || 0).getTime()
    );

    const alimentationsPositives = alimentationsJson.filter(
      (item) =>
        item.typeAlimentation !== "retrait_caisse" && parseFloat(item.montant || 0) >= 0
    );

    const stats = {
      nombreAlimentations: alimentationsPositives.length,
      nombreRetraits: retraits.length,
      montantAlimentes: alimentationsPositives.reduce(
        (sum, a) => sum + parseFloat(a.montant || 0),
        0
      ),
      montantRetraits: retraits.reduce((sum, item) => sum + parseFloat(item.montant || 0), 0),
      soldeDisponible: parseFloat(caisse.soldeActuel),
    };

    res.status(200).json({
      caisse: {
        ...caisse.toJSON(),
        retraits,
      },
      stats,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération de la caisse:", error);
    next(error);
  }
};

// ➤ Transférer directement de la banque vers la caisse (via chèque)
export const transfertBanqueVersCaisse = [
  param("id").isUUID().withMessage("ID caisse invalide"),
  body("banqueId").optional({ nullable: true, checkFalsy: true }).isUUID().withMessage("ID banque invalide"),

  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      await getOpenCaisse(req.params.id);

      return res.status(400).json({
        message:
          "Ce transfert direct n'est plus autorise sans compte bancaire traçable. Utilisez un mouvement depuis un compte bancaire vers la caisse pour conserver un debit et un historique coherents.",
      });
    } catch (error) {
      console.error("Erreur transfert banque vers caisse:", error);
      next(error);
    }
  },
];

// ➤ Alimenter la caisse avec un chèque
export const alimenterCaisse = [
  param("id").isUUID().withMessage("ID caisse invalide"),
  body("chequeId").isUUID().withMessage("ID chèque invalide"),
  body("montant")
    .isFloat({ min: 0.01 })
    .withMessage("Le montant doit être supérieur à 0"),

  async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({ errors: errors.array() });
      }

      const caisseId = req.params.id;
      const { chequeId, montant, observations } = req.body;
      const caisse = await getOpenCaisse(caisseId, { transaction, lock: true });

      // Vérifier l'existence et le statut du chèque
      const cheque = await Cheque.findByPk(chequeId, { transaction });
      if (!cheque) {
        await transaction.rollback();
        return next(errorHandler(404, "Chèque non trouvé"));
      }

      // Vérifier que le chèque est encaissé
      if (cheque.statut !== "encaisse") {
        await transaction.rollback();
        return res
          .status(400)
          .json({ message: "Le chèque doit être encaissé avant alimentation" });
      }

      // Vérifier que le montant n'excède pas le solde disponible du chèque
      const montantDisponible = cheque.montant - cheque.montantUtilise;
      if (montant > montantDisponible) {
        await transaction.rollback();
        return res.status(400).json({
          message: `Montant invalide. Montant disponible du chèque: ${montantDisponible}`,
        });
      }

      // Créer l'alimentation
      const alimentation = await AlimentationCaisse.create(
        {
          caisseId,
          chequeId,
          montant,
          typeAlimentation: "cheque",
          observations: observations || null,
          statut: "valide",
        },
        { transaction }
      );

      // Mettre à jour la caisse (solde et montant total)
      await caisse.update(
        {
          soldeActuel: toNumber(caisse.soldeActuel) + toNumber(montant),
          montantTotal: toNumber(caisse.montantTotal) + toNumber(montant),
        },
        { transaction }
      );

      // Mettre à jour le chèque (montant utilisé)
      await cheque.update(
        {
          montantUtilise: toNumber(cheque.montantUtilise) + toNumber(montant),
        },
        { transaction }
      );

      await transaction.commit();

      res.status(201).json({
        message: "Caisse alimentée avec succès",
        alimentation,
        caisse: await caisse.reload(),
      });
    } catch (error) {
      await transaction.rollback();
      console.error("Erreur lors de l'alimentation de la caisse:", error);
      next(error);
    }
  },
];

// ➤ Retirer de la caisse
export const retirerCaisse = [
  param("id").isUUID().withMessage("ID caisse invalide"),
  body("montant")
    .isFloat({ min: 0.01 })
    .withMessage("Le montant doit être supérieur à 0"),

  async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await transaction.rollback();
        return res.status(400).json({ errors: errors.array() });
      }

      const caisseId = req.params.id;
      const { montant, observations } = req.body;
      const caisse = await getOpenCaisse(caisseId, { transaction, lock: true });

      // Vérifier la disponibilité des fonds
      if (toNumber(montant) > toNumber(caisse.soldeActuel)) {
        await transaction.rollback();
        return res.status(400).json({
          message: `Solde insuffisant. Solde disponible: ${caisse.soldeActuel}`,
        });
      }

      // Créer un retrait manuel tracé séparément des alimentations positives.
      const retrait = await AlimentationCaisse.create(
        {
          caisseId,
          montant: toNumber(montant),
          typeAlimentation: "retrait_caisse",
          observations: observations || null,
          statut: "valide",
        },
        { transaction }
      );

      // Mettre à jour la caisse
      await caisse.update(
        {
          soldeActuel: toNumber(caisse.soldeActuel) - toNumber(montant),
          montantDeclasse: toNumber(caisse.montantDeclasse) + toNumber(montant),
        },
        { transaction }
      );

      await transaction.commit();

      res.status(201).json({
        message: "Montant retiré de la caisse avec succès",
        retrait,
        caisse: await caisse.reload(),
      });
    } catch (error) {
      await transaction.rollback();
      console.error("Erreur lors du retrait de la caisse:", error);
      next(error);
    }
  },
];

// ➤ Mettre à jour une caisse
export const updateCaisse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nom, statut, responsable, observations } = req.body;

    const caisse = await Caisse.findByPk(id);

    if (!caisse) {
      return next(errorHandler(404, "Caisse non trouvée"));
    }

    await caisse.update({
      nom: nom || caisse.nom,
      statut: statut || caisse.statut,
      responsable: responsable || caisse.responsable,
      observations: observations || caisse.observations,
    });

    res.status(200).json({
      message: "Caisse mise à jour avec succès",
      caisse,
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la caisse:", error);
    next(error);
  }
};
