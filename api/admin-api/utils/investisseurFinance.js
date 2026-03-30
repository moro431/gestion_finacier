import CompteBancaire from "../models/CompteBancaire.model.js";
import MouvementCompte from "../models/MouvementCompte.model.js";

const toNumber = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const inferInvestisseurFluxType = (mouvement) => {
  if (mouvement?.investisseurFluxType) {
    return mouvement.investisseurFluxType;
  }

  if (mouvement?.type === "RETRAIT" && mouvement?.destinationType === "personne") {
    return "retour";
  }

  return "neutre";
};

const buildCompteInvestisseurStats = (compte) => {
  const mouvements = Array.isArray(compte?.mouvements) ? compte.mouvements : [];

  const totalApportsMouvements = mouvements
    .filter((mouvement) => inferInvestisseurFluxType(mouvement) === "apport")
    .reduce((sum, mouvement) => sum + toNumber(mouvement.montant), 0);

  const totalRetours = mouvements
    .filter((mouvement) => inferInvestisseurFluxType(mouvement) === "retour")
    .reduce((sum, mouvement) => sum + toNumber(mouvement.montant), 0);

  const apportOuverture = 0;
  const totalInvesti = totalApportsMouvements;
  const capitalEnCours = toNumber(compte.solde);
  const resultatBrut = Number((totalRetours + capitalEnCours - totalInvesti).toFixed(2));
  const tauxRecouvrement =
    totalInvesti > 0 ? Number(((totalRetours / totalInvesti) * 100).toFixed(2)) : 0;
  const statutResultat =
    resultatBrut > 0 ? "beneficiaire" : resultatBrut < 0 ? "perte" : "equilibre";

  return {
    compteId: compte.id,
    numeroCompte: compte.numeroCompte,
    soldeActuel: toNumber(compte.solde),
    capitalEnCours,
    apportOuverture,
    totalApportsMouvements,
    totalInvesti,
    totalRetourne: totalRetours,
    restantARendre: Math.max(0, totalInvesti - totalRetours),
    resultatBrut,
    tauxRecouvrement,
    statutResultat,
    estBeneficiaire: resultatBrut > 0,
    estEnPerte: resultatBrut < 0,
  };
};

export const getInvestisseurFinanceStats = async (investisseurId, options = {}) => {
  const comptes = await CompteBancaire.findAll({
    where: { investisseurId },
    include: [
      {
        model: MouvementCompte,
        as: "mouvements",
        required: false,
      },
    ],
    order: [
      ["createdAt", "ASC"],
      [{ model: MouvementCompte, as: "mouvements" }, "dateOperation", "ASC"],
      [{ model: MouvementCompte, as: "mouvements" }, "createdAt", "ASC"],
    ],
    transaction: options.transaction,
  });

  const comptesStats = comptes.map((compteInstance) =>
    buildCompteInvestisseurStats(
      typeof compteInstance.toJSON === "function" ? compteInstance.toJSON() : compteInstance
    )
  );

  const totalInvesti = comptesStats.reduce((sum, compte) => sum + toNumber(compte.totalInvesti), 0);
  const totalRetourne = comptesStats.reduce(
    (sum, compte) => sum + toNumber(compte.totalRetourne),
    0
  );
  const totalSoldeActuel = comptesStats.reduce(
    (sum, compte) => sum + toNumber(compte.soldeActuel),
    0
  );
  const capitalEnCours = totalSoldeActuel;
  const resultatBrut = Number((totalRetourne + capitalEnCours - totalInvesti).toFixed(2));
  const tauxRecouvrement =
    totalInvesti > 0 ? Number(((totalRetourne / totalInvesti) * 100).toFixed(2)) : 0;
  const statutResultat =
    resultatBrut > 0 ? "beneficiaire" : resultatBrut < 0 ? "perte" : "equilibre";

  return {
    nombreComptes: comptesStats.length,
    totalInvesti,
    totalRetourne,
    restantARendre: Math.max(0, totalInvesti - totalRetourne),
    totalSoldeActuel,
    capitalEnCours,
    resultatBrut,
    tauxRecouvrement,
    statutResultat,
    estBeneficiaire: resultatBrut > 0,
    estEnPerte: resultatBrut < 0,
    comptes: comptesStats,
  };
};
