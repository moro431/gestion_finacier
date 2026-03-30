import express from "express";
import sequelize from "../db/sequelize.js";
import MouvementCompte from "../models/MouvementCompte.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Caisse from "../models/Caisse.model.js";
import AlimentationCaisse from "../models/AlimentationCaisse.model.js";
import Investisseur from "../models/Investisseur.model.js";
import { ensureNumberInput } from "../utils/numberValidation.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";
import {
  getInvestisseurFinanceStats,
  inferInvestisseurFluxType,
} from "../utils/investisseurFinance.js";

const router = express.Router();

const allowedMovementTypes = new Set(["ENTREE", "RETRAIT"]);
const allowedDestinationTypes = new Set(["personne", "caisse", "autre"]);
const allowedFluxTypes = new Set(["apport", "retour", "neutre"]);

router.use(verifyToken(["admin"]));

// List by compteId (query)
router.get("/", async (req, res, next) => {
  try {
    const { compteId } = req.query;
    const where = compteId ? { compteId } : {};
    const mouvements = await MouvementCompte.findAll({
      where,
      include: [{ model: Caisse, as: "caisse", attributes: ["id", "nom"] }],
      order: [["dateOperation", "DESC"]],
    });
    res.json({ mouvements });
  } catch (err) {
    next(err);
  }
});

// Create mouvement et mise a jour solde + destination
router.post("/", async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const {
      compteId,
      type,
      montant,
      description,
      investisseurFluxType,
      destinationType,
      caisseId,
      destinataireNom,
      destinataireContact,
    } = req.body;

    const normalizedType = String(type || "").trim().toUpperCase();
    const normalizedDestinationType = destinationType
      ? String(destinationType).trim().toLowerCase()
      : null;
    const normalizedFluxInput = investisseurFluxType
      ? String(investisseurFluxType).trim().toLowerCase()
      : null;

    if (!allowedMovementTypes.has(normalizedType)) {
      await t.rollback();
      return res.status(400).json({ message: "Type de mouvement invalide" });
    }

    if (normalizedDestinationType && !allowedDestinationTypes.has(normalizedDestinationType)) {
      await t.rollback();
      return res.status(400).json({ message: "Destination de mouvement invalide" });
    }

    if (normalizedFluxInput && !allowedFluxTypes.has(normalizedFluxInput)) {
      await t.rollback();
      return res.status(400).json({ message: "Flux investisseur invalide" });
    }

    if (normalizedType === "ENTREE" && normalizedDestinationType) {
      await t.rollback();
      return res.status(400).json({
        message: "Une entree ne doit pas porter de destination. Retirez la destination ou passez en retrait.",
      });
    }

    if (normalizedType === "ENTREE" && !normalizedFluxInput) {
      await t.rollback();
      return res.status(400).json({
        message: "Selectionnez l'impact investisseur: apport ou entree neutre.",
      });
    }

    if (normalizedType === "RETRAIT" && !normalizedDestinationType) {
      await t.rollback();
      return res.status(400).json({
        message: "La destination du retrait est requise",
      });
    }

    if (normalizedType === "RETRAIT" && normalizedDestinationType === "personne" && normalizedFluxInput && normalizedFluxInput !== "retour") {
      await t.rollback();
      return res.status(400).json({
        message: "Une sortie vers une personne doit etre en retour investisseur",
      });
    }

    const compte = await CompteBancaire.findByPk(compteId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!compte) {
      await t.rollback();
      return res.status(404).json({ message: "Compte non trouve" });
    }

    const investisseur = compte.investisseurId
      ? await Investisseur.findByPk(compte.investisseurId, {
          transaction: t,
          attributes: ["id", "nom", "numero", "statut"],
        })
      : null;

    if (compte.statut !== "actif") {
      await t.rollback();
      return res.status(400).json({
        message: "Impossible d'enregistrer un mouvement sur un compte suspendu ou ferme",
      });
    }

    if (compte.investisseurId && investisseur?.statut !== "actif") {
      await t.rollback();
      return res.status(400).json({
        message:
          "Impossible d'enregistrer un mouvement sur un compte rattache a un investisseur inactif",
      });
    }

    const amount = ensureNumberInput(montant, "Le montant du mouvement", { min: 0.01 });
    const soldeAvant = parseFloat(compte.solde);
    let normalizedFluxType = normalizedFluxInput || inferInvestisseurFluxType({
      investisseurFluxType: normalizedFluxInput,
      type: normalizedType,
      destinationType: normalizedDestinationType,
    });

    if (compte.investisseurId && normalizedType === "RETRAIT" && normalizedDestinationType === "personne") {
      normalizedFluxType = "retour";
    }

    if (!["apport", "retour", "neutre"].includes(normalizedFluxType)) {
      await t.rollback();
      return res.status(400).json({ message: "Flux investisseur invalide" });
    }

    if (!compte.investisseurId && normalizedFluxType !== "neutre") {
      await t.rollback();
      return res.status(400).json({
        message: "Seuls les comptes lies a un investisseur peuvent porter un flux investisseur",
      });
    }

    if (normalizedType === "ENTREE" && normalizedFluxType === "retour") {
      await t.rollback();
      return res.status(400).json({
        message: "Un retour investisseur ne peut pas etre enregistre comme entree",
      });
    }

    if (normalizedType === "RETRAIT" && normalizedFluxType === "apport") {
      await t.rollback();
      return res.status(400).json({
        message: "Un apport investisseur ne peut pas etre enregistre comme retrait",
      });
    }

    if (normalizedFluxType === "retour" && normalizedDestinationType !== "personne") {
      await t.rollback();
      return res.status(400).json({
        message: "Un retour investisseur doit etre rattache a une sortie vers une personne",
      });
    }

    if (normalizedDestinationType === "personne" && normalizedFluxType !== "retour") {
      await t.rollback();
      return res.status(400).json({
        message: "Une sortie vers une personne doit etre qualifiee comme retour investisseur",
      });
    }

    if (normalizedDestinationType === "caisse" && normalizedFluxType === "retour") {
      await t.rollback();
      return res.status(400).json({
        message: "Un retour investisseur ne peut pas etre enregistre vers une caisse",
      });
    }

    if (normalizedType === "RETRAIT" && amount > soldeAvant) {
      await t.rollback();
      return res.status(400).json({ message: "Solde insuffisant" });
    }

    if (normalizedFluxType === "retour" && compte.investisseurId) {
      const stats = await getInvestisseurFinanceStats(compte.investisseurId, { transaction: t });
      if (amount > stats.restantARendre) {
        await t.rollback();
        return res.status(400).json({
          message: `Retour investisseur impossible. Disponible a retourner: ${stats.restantARendre.toFixed(2)} UM`,
        });
      }
    }

    if (normalizedType === "RETRAIT" && normalizedDestinationType === "caisse") {
      const caisse = await Caisse.findByPk(caisseId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!caisse) {
        await t.rollback();
        return res.status(404).json({ message: "Caisse introuvable" });
      }
      if (caisse.statut !== "ouverte") {
        await t.rollback();
        return res.status(400).json({
          message: "La caisse de destination doit etre ouverte pour recevoir un versement",
        });
      }
      await caisse.update({ soldeActuel: parseFloat(caisse.soldeActuel) + amount }, { transaction: t });
      
      // Créer une AlimentationCaisse pour l'historique
      await AlimentationCaisse.create(
        {
          caisseId,
          compteId,
          montant: amount,
          typeAlimentation: "depot_direct",
          statut: "valide",
          dateAlimentation: new Date(),
          observations: description || `Versement du compte bancaire ${compte.numeroCompte}`,
          referenceTransaction: null,
        },
        { transaction: t }
      );
    }

    const mouvement = await MouvementCompte.create(
      {
        compteId,
        type: normalizedType,
        montant: amount,
        soldeAvant,
        description,
        investisseurFluxType: normalizedFluxType,
        destinationType: normalizedDestinationType || null,
        caisseId: normalizedDestinationType === "caisse" ? caisseId || null : null,
        destinataireNom:
          normalizedDestinationType === "personne"
            ? destinataireNom || (normalizedFluxType === "retour" ? investisseur?.nom || null : null)
            : null,
        destinataireContact:
          normalizedDestinationType === "personne"
            ? destinataireContact ||
              (normalizedFluxType === "retour" ? investisseur?.numero || null : null)
            : null,
      },
      { transaction: t }
    );

    const newSolde = normalizedType === "ENTREE" ? soldeAvant + amount : soldeAvant - amount;
    await compte.update({ solde: newSolde }, { transaction: t });
    await mouvement.update({ soldeApres: newSolde }, { transaction: t });

    await t.commit();
    res.status(201).json({ mouvement, solde: newSolde });
  } catch (err) {
    await t.rollback();
    next(err);
  }
});

export default router;
