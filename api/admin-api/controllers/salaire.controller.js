import { sequelize, Site } from "../models/index.model.new.js";
import Salaire from "../models/Salaire.model.js";
import Demandeur from "../models/demandeur.model.js";
import HistoriqueReport from "../models/HistoriqueReport.model.js";
import Caisse from "../models/Caisse.model.js";
import PaiementSalaire from "../models/PaiementSalaire.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Cheque from "../models/Cheque.model.js";
import Banque from "../models/Banque.model.js";
import {
  assertPaiementSourceSelection,
  reservePaiementSource,
} from "../utils/paiementSource.js";
import { ensureNumberInput } from "../utils/numberValidation.js";

const toNumber = (value) => Number(value || 0);

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const sourceTypeByMethode = {
  retrait_caisse: "caisse",
  especes: "caisse",
  virement: "compte",
  cheque: "cheque",
};

const buildStatut = (salaire) => {
  const restant = toNumber(salaire.montantRestant);
  const paye = toNumber(salaire.montantPaye);
  if (restant <= 0) return "paye";
  if (paye > 0) return "partiel";
  return salaire.statut || "en_attente";
};

const listSalaires = async (req, res) => {
  try {
    const demandeurs = await Demandeur.findAll({
      include: [
        {
          model: Salaire,
          as: "salaires",
          required: false,
          include: [
            {
              model: PaiementSalaire,
              as: "paiements",
              required: false,
            },
          ],
        },
      ],
      order: [
        ["createdAt", "DESC"],
        [{ model: Salaire, as: "salaires" }, "mois", "DESC"],
      ],
    });

    const employes = demandeurs.map((demandeur) => {
      const salaires = (demandeur.salaires || []).map((salaire) => ({
        ...salaire.toJSON(),
        statutCalcule: buildStatut(salaire),
      }));
      const totalNet = salaires.reduce((sum, salaire) => sum + toNumber(salaire.montantNet), 0);
      const totalPaye = salaires.reduce((sum, salaire) => sum + toNumber(salaire.montantPaye), 0);
      const totalRestant = salaires.reduce((sum, salaire) => sum + toNumber(salaire.montantRestant), 0);
      const dernierSalaire = salaires[0] || null;

      return {
        ...demandeur.toJSON(),
        salaireBase: toNumber(demandeur.salaire),
        nombreMois: salaires.length,
        nombreMoisImpayes: salaires.filter((s) => toNumber(s.montantRestant) > 0).length,
        totalNet,
        totalPaye,
        totalRestant,
        dernierSalaire,
      };
    });

    res.json({ employes, total: employes.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

const getSalaire = async (req, res) => {
  try {
    const { id } = req.params;
    const salaire = await Salaire.findByPk(id, {
      include: [
        { model: Demandeur, as: "demandeur", attributes: ["id", "nom", "prenom"] },
        { model: HistoriqueReport, as: "reportsSource" },
        { model: HistoriqueReport, as: "reportsCible" },
        {
          model: PaiementSalaire,
          as: "paiements",
          include: [
            { model: Caisse, as: "caisse", attributes: ["id", "nom"] },
            {
              model: CompteBancaire,
              as: "compte",
              attributes: ["id", "numeroCompte", "statut"],
              include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
            },
            {
              model: Cheque,
              as: "cheque",
              attributes: ["id", "numeroCheque", "statut", "montant", "montantUtilise"],
              include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
            },
          ],
        },
      ],
    });
    if (!salaire) return res.status(404).json({ message: "Salaire non trouvé" });
    res.json({ salaire: { ...salaire.toJSON(), statutCalcule: buildStatut(salaire) } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

const getSalairesByDemandeur = async (req, res) => {
  try {
    const { id } = req.params;
    const demandeur = await Demandeur.findByPk(id, {
      include: [
        {
          model: Salaire,
          as: "salaires",
          required: false,
          include: [
            {
              model: PaiementSalaire,
              as: "paiements",
              required: false,
              include: [
                { model: Caisse, as: "caisse", attributes: ["id", "nom"] },
                {
                  model: CompteBancaire,
                  as: "compte",
                  attributes: ["id", "numeroCompte", "statut"],
                  include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
                },
                {
                  model: Cheque,
                  as: "cheque",
                  attributes: ["id", "numeroCheque", "statut", "montant", "montantUtilise"],
                  include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
                },
              ],
            },
            {
              model: HistoriqueReport,
              as: "reportsSource",
              required: false,
              include: [{ model: Salaire, as: "cibleSalaire", attributes: ["id", "mois"] }],
            },
            {
              model: HistoriqueReport,
              as: "reportsCible",
              required: false,
              include: [{ model: Salaire, as: "sourceSalaire", attributes: ["id", "mois"] }],
            },
          ],
        },
        {
          model: PaiementSalaire,
          as: "paiementsSalaire",
          required: false,
          include: [
            { model: Salaire, as: "salaire", attributes: ["id", "mois"] },
            { model: Caisse, as: "caisse", attributes: ["id", "nom"] },
            {
              model: CompteBancaire,
              as: "compte",
              attributes: ["id", "numeroCompte", "statut"],
              include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
            },
            {
              model: Cheque,
              as: "cheque",
              attributes: ["id", "numeroCheque", "statut", "montant", "montantUtilise"],
              include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
            },
          ],
        },
      ],
    });

    if (!demandeur) {
      return res.status(404).json({ message: "Employé non trouvé" });
    }

    const salaires = (demandeur.salaires || [])
      .map((salaire) => ({ ...salaire.toJSON(), statutCalcule: buildStatut(salaire) }))
      .sort((a, b) => a.mois.localeCompare(b.mois));

    const historiqueReports = await HistoriqueReport.findAll({
      where: { demandeurId: id },
      include: [
        { model: Salaire, as: "sourceSalaire", attributes: ["id", "mois"] },
        { model: Salaire, as: "cibleSalaire", attributes: ["id", "mois"] },
      ],
      order: [["dateOperation", "DESC"]],
    });

    const resume = {
      salaireBase: toNumber(demandeur.salaire),
      totalNet: salaires.reduce((sum, salaire) => sum + toNumber(salaire.montantNet), 0),
      totalPaye: salaires.reduce((sum, salaire) => sum + toNumber(salaire.montantPaye), 0),
      totalRestant: salaires.reduce((sum, salaire) => sum + toNumber(salaire.montantRestant), 0),
      nombreMois: salaires.length,
      nombreMoisImpayes: salaires.filter((salaire) => toNumber(salaire.montantRestant) > 0).length,
    };

    res.json({
      employe: {
        ...demandeur.toJSON(),
        salaireBase: toNumber(demandeur.salaire),
      },
      resume,
      salaires,
      historiqueReports,
      paiements: (demandeur.paiementsSalaire || []).sort(
        (a, b) => new Date(b.datePaiement).getTime() - new Date(a.datePaiement).getTime()
      ),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

const createSalaire = async (req, res) => {
  try {
    const { mois, montantBrut, deductions, demandeurId, siteId } = req.body;
    const demandeur = await Demandeur.findByPk(demandeurId);
    if (!demandeur) {
      return res.status(404).json({ message: "Employé non trouvé" });
    }

    if (demandeur.statut !== "actif") {
      return res.status(400).json({
        message: "Impossible de créer un salaire pour un employé inactif.",
      });
    }

    const exists = await Salaire.findOne({ where: { mois, demandeurId } });
    if (exists) return res.status(400).json({ message: "Salaire déjà créé pour ce mois" });

    let site = null;
    if (siteId) {
      site = await Site.findByPk(siteId);
      if (!site) {
        return res.status(404).json({ message: "Site introuvable" });
      }
      if (site.statut !== "actif") {
        return res.status(400).json({ message: "Le site doit etre actif" });
      }
    }

    const brut =
      montantBrut !== undefined
        ? ensureNumberInput(montantBrut, "Le montant brut", { min: 0 })
        : ensureNumberInput(demandeur.salaire, "Le salaire de base", {
            min: 0,
            defaultValue: 0,
          });
    const deductionsNum =
      deductions !== undefined
        ? ensureNumberInput(deductions, "Les deductions", { min: 0 })
        : 0;
    const montantNet = brut - deductionsNum;

    if (montantNet < 0) {
      return res.status(400).json({ message: "Le salaire net ne peut pas être négatif" });
    }

    const salaire = await Salaire.create({
      mois,
      montantBrut: brut,
      deductions: deductionsNum,
      montantNet,
      montantPaye: 0,
      montantRestant: montantNet,
      montantAjouteDepuisAncien: 0,
      demandeurId,
      siteId: site?.id || null,
      statut: "en_attente",
    });
    res.status(201).json({ salaire });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

const applyReports = async ({ reports, demandeurId, transaction }) => {
  const history = [];

  for (const report of reports || []) {
    const montantNum = ensureNumberInput(report.montant, "Le montant du report", {
      min: 0.01,
    });
    const source = await Salaire.findByPk(report.sourceSalaireId, { transaction });
    const cible = await Salaire.findByPk(report.cibleSalaireId, { transaction });

    if (!source || !cible) {
      throw createHttpError(404, "Un salaire source ou cible est introuvable");
    }
    if (source.demandeurId !== demandeurId || cible.demandeurId !== demandeurId) {
      throw createHttpError(400, "Le report doit concerner le meme employe");
    }
    if (source.id === cible.id) {
      throw createHttpError(400, "Le salaire source et le salaire cible doivent etre differents");
    }
    if (montantNum <= 0 || montantNum > toNumber(source.montantRestant)) {
      throw createHttpError(
        400,
        `Vous ne pouvez pas recuperer plus que le montant restant du mois ${source.mois}. Reste disponible: ${toNumber(source.montantRestant).toFixed(2)}`
      );
    }

    source.montantRestant = toNumber(source.montantRestant) - montantNum;
    source.statut = toNumber(source.montantRestant) <= 0 ? "paye" : "approuve";
    await source.save({ transaction });

    cible.montantAjouteDepuisAncien = toNumber(cible.montantAjouteDepuisAncien) + montantNum;
    cible.montantNet = toNumber(cible.montantNet) + montantNum;
    cible.montantRestant = toNumber(cible.montantRestant) + montantNum;
    cible.statut = "approuve";
    await cible.save({ transaction });

    const historique = await HistoriqueReport.create(
      {
        montant: montantNum,
        salaireSourceId: source.id,
        salaireCibleId: cible.id,
        demandeurId,
        statut: "valide",
      },
      { transaction }
    );

    history.push(historique);
  }

  return history;
};

const payerSalaires = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id: demandeurId } = req.params;
    const {
      sourceType: sourceTypeInput,
      caisseId,
      compteId,
      chequeId,
      methodePaiement: methodePaiementInput,
      salaires = [],
      reports = [],
      observations,
      referencePaiement,
    } = req.body;
    const methodePaiement =
      methodePaiementInput ||
      (sourceTypeInput === "compte"
        ? "virement"
        : sourceTypeInput === "cheque"
          ? "cheque"
          : "retrait_caisse");

    if (!["retrait_caisse", "especes", "virement", "cheque"].includes(methodePaiement)) {
      await t.rollback();
      return res.status(400).json({ message: "Méthode de paiement invalide" });
    }

    const sourceType = sourceTypeInput || sourceTypeByMethode[methodePaiement];

    const demandeur = await Demandeur.findByPk(demandeurId, { transaction: t });
    if (!demandeur) {
      await t.rollback();
      return res.status(404).json({ message: "Employé non trouvé" });
    }

    if (demandeur.statut !== "actif") {
      await t.rollback();
      return res.status(400).json({
        message: "Impossible de payer un salaire pour un employé inactif.",
      });
    }

    const historiqueReports = await applyReports({ reports, demandeurId, transaction: t });

    if (salaires.length === 0 && historiqueReports.length === 0) {
      await t.rollback();
      return res.status(400).json({ message: "Aucun paiement ou report a traiter" });
    }

    if (!sourceType && salaires.length > 0) {
      await t.rollback();
      return res.status(400).json({ message: "Source de paiement invalide pour les salaires" });
    }

    const lignesPaiement = [];
    let totalPaiement = 0;

    for (const ligne of salaires) {
      const salaire = await Salaire.findByPk(ligne.salaireId, { transaction: t });
      const montantAPayer = ensureNumberInput(
        ligne.montantAPayer,
        `Le montant a payer du mois ${salaire?.mois || ""}`.trim(),
        { min: 0.01 }
      );

      if (!salaire) {
        await t.rollback();
        return res.status(404).json({ message: "Un salaire selectionne est introuvable" });
      }
      if (salaire.demandeurId !== demandeurId) {
        await t.rollback();
        return res.status(400).json({ message: "Un salaire ne correspond pas a cet employe" });
      }
      if (montantAPayer <= 0 || montantAPayer > toNumber(salaire.montantRestant)) {
        await t.rollback();
        return res.status(400).json({
          message: `Le montant a payer du mois ${salaire.mois} ne doit pas depasser le restant`,
        });
      }

      totalPaiement += montantAPayer;
      lignesPaiement.push({ salaire, montantAPayer });
    }

    let sourceReservation = null;
    if (totalPaiement > 0) {
      assertPaiementSourceSelection({
        sourceType,
        caisseId,
        compteId,
        chequeId,
        typePaiement: methodePaiement,
        referenceBancaire: referencePaiement,
      });

      sourceReservation = await reservePaiementSource({
        sourceType,
        montant: totalPaiement,
        caisseId,
        compteId,
        chequeId,
        description:
          observations ||
          `Paiement salaires employé ${demandeur.prenom || ""} ${demandeur.nom || ""}`.trim(),
        transaction: t,
      });
    }

    const paiementsCrees = [];

    for (const ligne of lignesPaiement) {
      const { salaire, montantAPayer } = ligne;

      salaire.montantPaye = toNumber(salaire.montantPaye) + montantAPayer;
      salaire.montantRestant = toNumber(salaire.montantRestant) - montantAPayer;
      salaire.statut = toNumber(salaire.montantRestant) <= 0 ? "paye" : "approuve";
      await salaire.save({ transaction: t });

      const paiement = await PaiementSalaire.create(
        {
          montant: montantAPayer,
          methodePaiement,
          salaireId: salaire.id,
          demandeurId,
          sourceType: sourceReservation?.sourceType || sourceType || null,
          caisseId: sourceReservation?.caisseId || null,
          compteId: sourceReservation?.compteId || null,
          chequeId: sourceReservation?.chequeId || null,
          montantAvailable: sourceReservation?.montantAvailable || 0,
          observations: observations || null,
          referencePaiement: referencePaiement || null,
        },
        { transaction: t }
      );

      paiementsCrees.push(paiement);
    }

    await t.commit();
    return res.json({
      message: "Operation salaire validee",
      totalPaiement,
      paiements: paiementsCrees,
      reports: historiqueReports,
    });
  } catch (err) {
    console.error(err);
    await t.rollback();
    res
      .status(err.statusCode || 500)
      .json({ message: err.message || "Erreur serveur", error: err.message });
  }
};


// Récupérer l'historique des reports pour un demandeur
const getHistoriqueReports = async (req, res) => {
  try {
    const { demandeurId } = req.params;
    const historiques = await HistoriqueReport.findAll({
      where: { demandeurId },
      order: [["createdAt", "DESC"]],
      include: [
        { model: Salaire, as: "sourceSalaire", attributes: ["id", "mois"] },
        { model: Salaire, as: "cibleSalaire", attributes: ["id", "mois"] },
      ],
    });
    res.json({ historiques });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Paiement d'un salaire avec report depuis un ancien mois
const payerSalairesAvecReport = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id: demandeurId } = req.params;
    const { sourceSalaireId, cibleSalaireId, montant } = req.body;
    const demandeur = await Demandeur.findByPk(demandeurId, { transaction: t });
    if (!demandeur) {
      await t.rollback();
      return res.status(404).json({ message: "Employé non trouvé" });
    }
    if (demandeur.statut !== "actif") {
      await t.rollback();
      return res.status(400).json({
        message: "Impossible d'enregistrer un report pour un employé inactif.",
      });
    }

    const reports = await applyReports({
      reports: [{ sourceSalaireId, cibleSalaireId, montant }],
      demandeurId,
      transaction: t,
    });

    await t.commit();
    return res.json({
      message: "Report effectué",
      reports,
    });
  } catch (err) {
    console.error(err);
    await t.rollback();
    res
      .status(err.statusCode || 500)
      .json({ message: err.message || "Erreur serveur", error: err.message });
  }
};

export default {
  listSalaires,
  getSalaire,
  getSalairesByDemandeur,
  createSalaire,
  payerSalaires,
  getHistoriqueReports,
  payerSalairesAvecReport,
};
