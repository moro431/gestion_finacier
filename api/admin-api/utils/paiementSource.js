import Caisse from "../models/Caisse.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import MouvementCompte from "../models/MouvementCompte.model.js";
import Cheque from "../models/Cheque.model.js";
import { errorHandler } from "../../utils/error.js";

export const PAIEMENT_SOURCE_TYPES = ["caisse", "compte", "cheque"];

const toNumber = (value) => {
  const parsed = parseFloat(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const isProvided = (value) => value !== undefined && value !== null && `${value}`.trim() !== "";

export const assertPaiementSourceSelection = ({
  sourceType,
  caisseId,
  compteId,
  chequeId,
  typePaiement,
  referenceBancaire,
}) => {
  if (!PAIEMENT_SOURCE_TYPES.includes(sourceType)) {
    throw errorHandler(400, "Source de paiement invalide");
  }

  const idsBySource = { caisse: caisseId, compte: compteId, cheque: chequeId };
  const providedSources = Object.entries(idsBySource)
    .filter(([, id]) => isProvided(id))
    .map(([key]) => key);

  if (providedSources.length !== 1) {
    throw errorHandler(
      400,
      "Un paiement doit être rattaché à une seule source financière (caisse, compte ou chèque)"
    );
  }

  if (!isProvided(idsBySource[sourceType])) {
    const labels = {
      caisse: "La caisse est requise",
      compte: "Le compte bancaire est requis",
      cheque: "Le chèque est requis",
    };
    throw errorHandler(400, labels[sourceType]);
  }

  if (sourceType === "compte" && !isProvided(referenceBancaire)) {
    throw errorHandler(400, "La référence de virement est requise pour un paiement par compte");
  }

  if (!typePaiement) return;

  const expectedTypes = {
    caisse: ["retrait_caisse", "especes"],
    compte: ["virement"],
    cheque: ["cheque"],
  };

  if (!expectedTypes[sourceType].includes(typePaiement)) {
    throw errorHandler(
      400,
      "Le type de paiement ne correspond pas à la source financière sélectionnée"
    );
  }
};

export const reservePaiementSource = async ({
  sourceType,
  montant,
  caisseId,
  compteId,
  chequeId,
  description,
  transaction,
}) => {
  const amount = toNumber(montant);
  if (amount < 0.01) {
    throw errorHandler(400, "Montant invalide pour la source de paiement");
  }

  if (sourceType === "caisse") {
    const caisse = await Caisse.findByPk(caisseId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!caisse) {
      throw errorHandler(404, "Caisse non trouvée");
    }

    if (["fermee", "suspendue"].includes(caisse.statut)) {
      throw errorHandler(400, "La caisse sélectionnée n'est pas disponible pour un paiement");
    }

    const soldeDisponible = toNumber(caisse.soldeActuel);
    if (amount > soldeDisponible) {
      const err = errorHandler(
        400,
        `Solde insuffisant dans la caisse ${caisse.nom}. Disponible: ${caisse.soldeActuel}`
      );
      err.disponible = caisse.soldeActuel;
      err.suggestion = "Veuillez alimenter la caisse avant de poursuivre ce paiement.";
      throw err;
    }

    await caisse.update(
      {
        soldeActuel: soldeDisponible - amount,
        montantDeclasse: toNumber(caisse.montantDeclasse) + amount,
      },
      { transaction }
    );

    return {
      sourceType: "caisse",
      caisseId: caisse.id,
      compteId: null,
      chequeId: null,
      montantAvailable: soldeDisponible,
    };
  }

  if (sourceType === "compte") {
    const compte = await CompteBancaire.findByPk(compteId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!compte) {
      throw errorHandler(404, "Compte bancaire non trouvé");
    }

    if (compte.statut !== "actif") {
      throw errorHandler(400, "Le compte bancaire sélectionné n'est pas actif");
    }

    const soldeDisponible = toNumber(compte.solde);
    if (amount > soldeDisponible) {
      const err = errorHandler(
        400,
        `Solde insuffisant dans le compte ${compte.numeroCompte}. Disponible: ${compte.solde}`
      );
      err.disponible = compte.solde;
      err.suggestion = "Veuillez approvisionner ce compte ou sélectionner une autre source.";
      throw err;
    }

    const mouvement = await MouvementCompte.create(
      {
        compteId: compte.id,
        type: "RETRAIT",
        montant: amount,
        soldeAvant: soldeDisponible,
        description:
          description || `Paiement débité depuis le compte bancaire ${compte.numeroCompte}`,
        investisseurFluxType: "neutre",
        destinationType: "autre",
      },
      { transaction }
    );

    const newSolde = soldeDisponible - amount;
    await compte.update({ solde: newSolde }, { transaction });
    await mouvement.update({ soldeApres: newSolde }, { transaction });

    return {
      sourceType: "compte",
      caisseId: null,
      compteId: compte.id,
      chequeId: null,
      montantAvailable: soldeDisponible,
    };
  }

  const cheque = await Cheque.findByPk(chequeId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!cheque) {
    throw errorHandler(404, "Chèque non trouvé");
  }

  if (cheque.statut !== "encaisse") {
    throw errorHandler(400, "Le chèque doit être encaissé avant d'être utilisé comme source");
  }

  const montantDisponible = toNumber(cheque.montant) - toNumber(cheque.montantUtilise);
  if (amount > montantDisponible) {
    const err = errorHandler(
      400,
      `Montant invalide. Montant disponible du chèque: ${montantDisponible.toFixed(2)}`
    );
    err.disponible = montantDisponible.toFixed(2);
    err.suggestion = "Sélectionnez un chèque avec un montant disponible suffisant.";
    throw err;
  }

  await cheque.update(
    {
      montantUtilise: toNumber(cheque.montantUtilise) + amount,
    },
    { transaction }
  );

  return {
    sourceType: "cheque",
    caisseId: null,
    compteId: null,
    chequeId: cheque.id,
    montantAvailable: montantDisponible,
  };
};

export const restorePaiementSource = async ({ paiement, transaction, reason }) => {
  const amount = toNumber(paiement.montant);
  const sourceType =
    paiement.sourceType ||
    (paiement.caisseId ? "caisse" : paiement.compteId ? "compte" : paiement.chequeId ? "cheque" : null);

  if (!sourceType) return;

  if (sourceType === "caisse" && paiement.caisseId) {
    const caisse = await Caisse.findByPk(paiement.caisseId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (caisse) {
      await caisse.update(
        {
          soldeActuel: toNumber(caisse.soldeActuel) + amount,
          montantDeclasse: toNumber(caisse.montantDeclasse) - amount,
        },
        { transaction }
      );
    }
    return;
  }

  if (sourceType === "compte" && paiement.compteId) {
    const compte = await CompteBancaire.findByPk(paiement.compteId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (compte) {
      const soldeAvant = toNumber(compte.solde);
      const mouvement = await MouvementCompte.create(
        {
          compteId: compte.id,
          type: "ENTREE",
          montant: amount,
          soldeAvant,
          description:
            reason || `Restitution des fonds du paiement ${paiement.numeroPaiement || paiement.id}`,
          investisseurFluxType: "neutre",
          destinationType: "autre",
        },
        { transaction }
      );

      const newSolde = soldeAvant + amount;
      await compte.update({ solde: newSolde }, { transaction });
      await mouvement.update({ soldeApres: newSolde }, { transaction });
    }
    return;
  }

  if (sourceType === "cheque" && paiement.chequeId) {
    const cheque = await Cheque.findByPk(paiement.chequeId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (cheque) {
      await cheque.update(
        {
          montantUtilise: Math.max(0, toNumber(cheque.montantUtilise) - amount),
        },
        { transaction }
      );
    }
  }
};
