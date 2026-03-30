import Banque from "../models/Banque.model.js";
import CompteBancaire from "../models/CompteBancaire.model.js";
import Caisse from "../models/Caisse.model.js";
import Cheque from "../models/Cheque.model.js";
import Paiement from "../models/Paiement.model.js";
import PaiementSalaire from "../models/PaiementSalaire.model.js";
import AlimentationCaisse from "../models/AlimentationCaisse.model.js";
import MouvementCompte from "../models/MouvementCompte.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import Site from "../models/Site.model.js";
import StockLocation from "../models/StockLocation.model.js";
import ProductionBatch from "../models/ProductionBatch.model.js";
import StockLot from "../models/StockLot.model.js";
import StockTransfer from "../models/StockTransfer.model.js";
import TransformationBatch from "../models/TransformationBatch.model.js";
import Vente from "../models/Vente.model.js";

const monthLabelFormatter = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
});

const shortMonthLabelFormatter = new Intl.DateTimeFormat("fr-FR", {
  month: "short",
  year: "2-digit",
});

const toNumber = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const roundAmount = (value) => Number(toNumber(value).toFixed(2));

const resolveDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getMonthBounds = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  return { now, start, end };
};

const buildMonthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const formatMonthLabel = (date) => monthLabelFormatter.format(date);
const formatShortMonthLabel = (date) => shortMonthLabelFormatter.format(date);

const createTrendBucket = (date) => ({
  monthKey: buildMonthKey(date),
  label: formatMonthLabel(date),
  shortLabel: formatShortMonthLabel(date),
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  expenses: 0,
  alimentations: 0,
  encaissements: 0,
  productionQuantity: 0,
  transformationOutput: 0,
  salesNet: 0,
  transfers: 0,
});

const buildRollingWindow = (now, monthCount = 12) =>
  Array.from({ length: monthCount }, (_, index) => {
    const offset = monthCount - index - 1;
    return createTrendBucket(new Date(now.getFullYear(), now.getMonth() - offset, 1));
  });

const addTrendAmount = (monthlyMap, dateValue, field, amount) => {
  const date = resolveDate(dateValue);
  if (!date) return;

  const monthKey = buildMonthKey(date);
  if (!monthlyMap[monthKey]) {
    return;
  }

  monthlyMap[monthKey][field] = roundAmount(monthlyMap[monthKey][field] + toNumber(amount));
};

const normalizeSourceType = (operation) =>
  operation?.sourceType ||
  (operation?.compteId ? "compte" : operation?.chequeId ? "cheque" : operation?.caisseId ? "caisse" : null);

const buildPaiementSourceLabel = (paiement) => {
  const resolvedSourceType = normalizeSourceType(paiement);

  if (resolvedSourceType === "compte") {
    const banqueNom = paiement.compte?.banque?.nom ? ` (${paiement.compte.banque.nom})` : "";
    return paiement.compte?.numeroCompte
      ? `Compte ${paiement.compte.numeroCompte}${banqueNom}`
      : "Compte bancaire";
  }

  if (resolvedSourceType === "cheque") {
    const banqueNom = paiement.cheque?.banque?.nom ? ` (${paiement.cheque.banque.nom})` : "";
    return paiement.cheque?.numeroCheque
      ? `Chèque ${paiement.cheque.numeroCheque}${banqueNom}`
      : "Chèque";
  }

  return paiement.caisse?.nom || "Caisse";
};

export const getPilotageDashboard = async (_req, res, next) => {
  try {
    const { now, start, end } = getMonthBounds();

    const [
      comptes,
      caisses,
      cheques,
      paiementsEnAttente,
      paiementsDepensesValides,
      encaissementsVentesValides,
      paiementsSalaire,
      alimentations,
      mouvements,
      sites,
      locations,
      productions,
      lots,
      transfers,
      transformations,
      ventes,
    ] = await Promise.all([
      CompteBancaire.findAll({
        attributes: ["id", "numeroCompte", "solde", "statut", "createdAt"],
        include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
        order: [
          ["solde", "DESC"],
          ["createdAt", "DESC"],
        ],
      }),
      Caisse.findAll({
        attributes: ["id", "nom", "soldeActuel", "soldeInitial", "statut", "createdAt"],
        order: [
          ["soldeActuel", "DESC"],
          ["createdAt", "DESC"],
        ],
      }),
      Cheque.findAll({
        attributes: ["id", "numeroCheque", "montant", "montantUtilise", "statut", "dateEmission", "createdAt"],
        include: [
          { model: Banque, as: "banque", attributes: ["id", "nom"] },
          { model: CompteBancaire, as: "compte", attributes: ["id", "numeroCompte"] },
        ],
        order: [
          ["dateEmission", "DESC"],
          ["createdAt", "DESC"],
        ],
      }),
      Paiement.findAll({
        attributes: [
          "id",
          "numeroPaiement",
          "montant",
          "datePaiement",
          "statut",
          "sourceType",
          "caisseId",
          "compteId",
          "chequeId",
          "createdAt",
          "demandeId",
        ],
        where: { statut: "a_traiter" },
        include: [
          { model: DemandeDepense, as: "demande", attributes: ["id", "numeroDemande", "typeDepense"] },
          { model: Caisse, as: "caisse", attributes: ["id", "nom"] },
          {
            model: CompteBancaire,
            as: "compte",
            attributes: ["id", "numeroCompte"],
            include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
          },
          {
            model: Cheque,
            as: "cheque",
            attributes: ["id", "numeroCheque"],
            include: [{ model: Banque, as: "banque", attributes: ["id", "nom"] }],
          },
        ],
        order: [
          ["createdAt", "ASC"],
          ["datePaiement", "ASC"],
        ],
      }),
      Paiement.findAll({
        attributes: ["id", "montant", "datePaiement", "sourceType", "caisseId", "compteId", "chequeId", "demandeId"],
        where: { statut: "valide" },
      }),
      Paiement.findAll({
        attributes: ["id", "montant", "datePaiement", "venteId"],
        where: { statut: "valide" },
      }),
      PaiementSalaire.findAll({
        attributes: ["id", "montant", "datePaiement", "sourceType", "caisseId", "compteId", "chequeId"],
      }),
      AlimentationCaisse.findAll({
        attributes: ["id", "montant", "dateAlimentation", "statut", "caisseId", "compteId", "chequeId"],
        where: { statut: "valide" },
      }),
      MouvementCompte.findAll({
        attributes: ["id", "compteId", "soldeApres", "dateOperation", "createdAt"],
        order: [
          ["dateOperation", "DESC"],
          ["createdAt", "DESC"],
        ],
      }),
      Site.findAll({
        attributes: ["id", "nom", "statut", "responsable", "region"],
      }),
      StockLocation.findAll({
        attributes: ["id", "nom", "statut", "siteId", "responsable", "type"],
      }),
      ProductionBatch.findAll({
        attributes: ["id", "siteId", "dateProduction", "quantiteBrute", "coutTotal", "statut"],
      }),
      StockLot.findAll({
        attributes: ["id", "locationId", "quantiteDisponible", "coutUnitaire", "statut", "dateEntree"],
      }),
      StockTransfer.findAll({
        attributes: ["id", "siteId", "dateTransfert", "quantite", "transportCost", "statut"],
      }),
      TransformationBatch.findAll({
        attributes: ["id", "siteId", "dateTransformation", "outputQuantite", "coutTransformation", "statut"],
      }),
      Vente.findAll({
        attributes: [
          "id",
          "numeroVente",
          "dateVente",
          "clientNom",
          "montantNet",
          "montantEncaisse",
          "resteAEncaisser",
          "statut",
          "siteId",
        ],
      }),
    ]);

    const paiementsEnAttenteBesoins = paiementsEnAttente.filter((paiement) => Boolean(paiement.demandeId));
    const paiementsBesoinsValides = paiementsDepensesValides.filter((paiement) => Boolean(paiement.demandeId));
    const encaissementsVentes = encaissementsVentesValides.filter((paiement) => Boolean(paiement.venteId));

    const totalBankBalance = roundAmount(comptes.reduce((sum, compte) => sum + toNumber(compte.solde), 0));
    const totalCashBalance = roundAmount(caisses.reduce((sum, caisse) => sum + toNumber(caisse.soldeActuel), 0));

    const chequeStats = cheques.reduce(
      (accumulator, cheque) => {
        const remaining = roundAmount(
          Math.max(0, toNumber(cheque.montant) - toNumber(cheque.montantUtilise))
        );

        if (remaining <= 0 || ["rejete", "expire"].includes(cheque.statut)) {
          return accumulator;
        }

        accumulator.totalOutstanding += remaining;
        accumulator.totalCount += 1;

        if (cheque.statut === "en_attente") {
          accumulator.pendingAmount += remaining;
          accumulator.pendingCount += 1;
        }

        if (cheque.statut === "encaisse") {
          accumulator.availableAmount += remaining;
          accumulator.availableCount += 1;
        }

        return accumulator;
      },
      {
        totalOutstanding: 0,
        totalCount: 0,
        pendingAmount: 0,
        pendingCount: 0,
        availableAmount: 0,
        availableCount: 0,
      }
    );

    const paiementsValidesMois = paiementsBesoinsValides.filter((paiement) => {
      const datePaiement = resolveDate(paiement.datePaiement);
      return datePaiement && datePaiement >= start && datePaiement < end;
    });

    const paiementsSalaireMois = paiementsSalaire.filter((paiement) => {
      const datePaiement = resolveDate(paiement.datePaiement);
      return datePaiement && datePaiement >= start && datePaiement < end;
    });

    const encaissementsVentesMois = encaissementsVentes.filter((paiement) => {
      const datePaiement = resolveDate(paiement.datePaiement);
      return datePaiement && datePaiement >= start && datePaiement < end;
    });

    const productionsMois = productions.filter((item) => {
      const dateProduction = resolveDate(item.dateProduction);
      return dateProduction && dateProduction >= start && dateProduction < end;
    });

    const transformationsMois = transformations.filter((item) => {
      const dateTransformation = resolveDate(item.dateTransformation);
      return dateTransformation && dateTransformation >= start && dateTransformation < end;
    });

    const ventesMois = ventes.filter((item) => {
      const dateVente = resolveDate(item.dateVente);
      return dateVente && dateVente >= start && dateVente < end;
    });

    const transfersMois = transfers.filter((item) => {
      const dateTransfert = resolveDate(item.dateTransfert);
      return dateTransfert && dateTransfert >= start && dateTransfert < end;
    });

    const monthlyExpenseNeeds = roundAmount(
      paiementsValidesMois.reduce((sum, paiement) => sum + toNumber(paiement.montant), 0)
    );
    const monthlyExpenseSalaries = roundAmount(
      paiementsSalaireMois.reduce((sum, paiement) => sum + toNumber(paiement.montant), 0)
    );
    const monthlyExpenses = roundAmount(monthlyExpenseNeeds + monthlyExpenseSalaries);
    const monthlyEncaissements = roundAmount(
      encaissementsVentesMois.reduce((sum, paiement) => sum + toNumber(paiement.montant), 0)
    );
    const monthlyProductionVolume = roundAmount(
      productionsMois.reduce((sum, item) => sum + toNumber(item.quantiteBrute), 0)
    );
    const monthlyTransformationOutput = roundAmount(
      transformationsMois.reduce((sum, item) => sum + toNumber(item.outputQuantite), 0)
    );
    const monthlySalesNet = roundAmount(
      ventesMois.reduce((sum, item) => sum + toNumber(item.montantNet), 0)
    );

    const pendingPaymentsAmount = roundAmount(
      paiementsEnAttenteBesoins.reduce((sum, paiement) => sum + toNumber(paiement.montant), 0)
    );

    const locationById = locations.reduce((accumulator, location) => {
      accumulator[location.id] = location;
      return accumulator;
    }, {});

    const siteMetrics = sites.reduce((accumulator, site) => {
      accumulator[site.id] = {
        id: site.id,
        nom: site.nom,
        statut: site.statut,
        region: site.region || null,
        responsable: site.responsable || null,
        locationsCount: 0,
        openLotsCount: 0,
        blockedLotsCount: 0,
        inventoryValue: 0,
        productionVolume: 0,
        transformationsOutput: 0,
        salesNet: 0,
        pendingReceivables: 0,
      };
      return accumulator;
    }, {});

    locations.forEach((location) => {
      if (!location.siteId || !siteMetrics[location.siteId]) return;
      siteMetrics[location.siteId].locationsCount += 1;
    });

    lots.forEach((lot) => {
      const location = locationById[lot.locationId];
      const siteId = location?.siteId;
      if (!siteId || !siteMetrics[siteId]) return;

      const availableQuantity = toNumber(lot.quantiteDisponible);
      const availableValue = roundAmount(availableQuantity * toNumber(lot.coutUnitaire));
      siteMetrics[siteId].inventoryValue = roundAmount(siteMetrics[siteId].inventoryValue + availableValue);

      if (lot.statut === "bloque") {
        siteMetrics[siteId].blockedLotsCount += 1;
      }

      if (lot.statut !== "epuise" && availableQuantity > 0) {
        siteMetrics[siteId].openLotsCount += 1;
      }
    });

    productions.forEach((item) => {
      if (!item.siteId || !siteMetrics[item.siteId]) return;
      siteMetrics[item.siteId].productionVolume = roundAmount(
        siteMetrics[item.siteId].productionVolume + toNumber(item.quantiteBrute)
      );
    });

    transformations.forEach((item) => {
      if (!item.siteId || !siteMetrics[item.siteId]) return;
      siteMetrics[item.siteId].transformationsOutput = roundAmount(
        siteMetrics[item.siteId].transformationsOutput + toNumber(item.outputQuantite)
      );
    });

    ventes.forEach((item) => {
      if (!item.siteId || !siteMetrics[item.siteId]) return;
      siteMetrics[item.siteId].salesNet = roundAmount(
        siteMetrics[item.siteId].salesNet + toNumber(item.montantNet)
      );
      siteMetrics[item.siteId].pendingReceivables = roundAmount(
        siteMetrics[item.siteId].pendingReceivables + toNumber(item.resteAEncaisser)
      );
    });

    const inventoryValue = roundAmount(
      lots.reduce(
        (sum, lot) => sum + toNumber(lot.quantiteDisponible) * toNumber(lot.coutUnitaire),
        0
      )
    );

    const activeSitesCount = sites.filter((site) => site.statut === "actif").length;
    const activeLocationsCount = locations.filter((location) => location.statut === "actif").length;
    const locationsWithoutResponsibleCount = locations.filter(
      (location) => location.statut === "actif" && !String(location.responsable || "").trim()
    ).length;
    const openLotsCount = lots.filter(
      (lot) => lot.statut !== "epuise" && toNumber(lot.quantiteDisponible) > 0
    ).length;
    const blockedLotsCount = lots.filter((lot) => lot.statut === "bloque").length;
    const pendingReceivables = roundAmount(
      ventes.reduce((sum, vente) => sum + toNumber(vente.resteAEncaisser), 0)
    );
    const treasuryTotal = roundAmount(
      totalBankBalance + totalCashBalance + roundAmount(chequeStats.totalOutstanding)
    );

    const mouvementsByCompte = mouvements.reduce((accumulator, mouvement) => {
      if (!accumulator[mouvement.compteId]) {
        accumulator[mouvement.compteId] = [];
      }
      accumulator[mouvement.compteId].push(mouvement);
      return accumulator;
    }, {});

    const accountGaps = comptes
      .map((compte) => {
        const lastMouvement = mouvementsByCompte[compte.id]?.[0];
        const theoreticalBalance = lastMouvement
          ? toNumber(lastMouvement.soldeApres)
          : toNumber(compte.solde);
        const currentBalance = toNumber(compte.solde);
        const gap = roundAmount(currentBalance - theoreticalBalance);

        return {
          id: compte.id,
          label: compte.numeroCompte,
          banqueNom: compte.banque?.nom || "Banque",
          statut: compte.statut,
          currentBalance: roundAmount(currentBalance),
          theoreticalBalance: roundAmount(theoreticalBalance),
          gap,
          absoluteGap: roundAmount(Math.abs(gap)),
          lastMovementAt: lastMouvement?.dateOperation || null,
        };
      })
      .filter((item) => item.absoluteGap >= 0.01)
      .sort((first, second) => second.absoluteGap - first.absoluteGap);

    const alimentationsByCaisse = alimentations.reduce((accumulator, alimentation) => {
      if (!accumulator[alimentation.caisseId]) {
        accumulator[alimentation.caisseId] = [];
      }
      accumulator[alimentation.caisseId].push(alimentation);
      return accumulator;
    }, {});

    const paiementsCaisseActifs = [...paiementsBesoinsValides, ...paiementsEnAttenteBesoins].filter(
      (paiement) => normalizeSourceType(paiement) === "caisse" && paiement.caisseId
    );

    const paiementsCaisseByCaisse = paiementsCaisseActifs.reduce((accumulator, paiement) => {
      if (!paiement.caisseId) return accumulator;
      if (!accumulator[paiement.caisseId]) {
        accumulator[paiement.caisseId] = [];
      }
      accumulator[paiement.caisseId].push(paiement);
      return accumulator;
    }, {});

    const paiementsSalaireCaisse = paiementsSalaire.filter(
      (paiement) => normalizeSourceType(paiement) === "caisse" && paiement.caisseId
    );

    const paiementsSalaireByCaisse = paiementsSalaireCaisse.reduce((accumulator, paiement) => {
      if (!paiement.caisseId) return accumulator;
      if (!accumulator[paiement.caisseId]) {
        accumulator[paiement.caisseId] = [];
      }
      accumulator[paiement.caisseId].push(paiement);
      return accumulator;
    }, {});

    const caisseGaps = caisses
      .map((caisse) => {
        const alimentationNet = (alimentationsByCaisse[caisse.id] || []).reduce(
          (sum, alimentation) => sum + toNumber(alimentation.montant),
          0
        );
        const besoinsOut = (paiementsCaisseByCaisse[caisse.id] || []).reduce(
          (sum, paiement) => sum + toNumber(paiement.montant),
          0
        );
        const salairesOut = (paiementsSalaireByCaisse[caisse.id] || []).reduce(
          (sum, paiement) => sum + toNumber(paiement.montant),
          0
        );

        const theoreticalBalance = roundAmount(
          toNumber(caisse.soldeInitial) + alimentationNet - besoinsOut - salairesOut
        );
        const currentBalance = roundAmount(toNumber(caisse.soldeActuel));
        const gap = roundAmount(currentBalance - theoreticalBalance);

        return {
          id: caisse.id,
          label: caisse.nom,
          statut: caisse.statut,
          currentBalance,
          theoreticalBalance,
          gap,
          absoluteGap: roundAmount(Math.abs(gap)),
        };
      })
      .filter((item) => item.absoluteGap >= 0.01)
      .sort((first, second) => second.absoluteGap - first.absoluteGap);

    const bankReconciliationGap = roundAmount(
      accountGaps.reduce((sum, item) => sum + item.absoluteGap, 0)
    );
    const cashReconciliationGap = roundAmount(
      caisseGaps.reduce((sum, item) => sum + item.absoluteGap, 0)
    );
    const reconciliationGapTotal = roundAmount(bankReconciliationGap + cashReconciliationGap);

    const pendingItems = paiementsEnAttenteBesoins.slice(0, 5).map((paiement) => ({
      id: paiement.id,
      numeroPaiement: paiement.numeroPaiement,
      montant: roundAmount(paiement.montant),
      datePaiement: paiement.datePaiement,
      demandeNumero: paiement.demande?.numeroDemande || null,
      typeDepense: paiement.demande?.typeDepense || null,
      sourceType: normalizeSourceType(paiement),
      sourceLabel: buildPaiementSourceLabel(paiement),
    }));

    const rollingWindow = buildRollingWindow(now, 12);
    const monthlyMap = rollingWindow.reduce((accumulator, bucket) => {
      accumulator[bucket.monthKey] = { ...bucket };
      return accumulator;
    }, {});

    paiementsBesoinsValides.forEach((paiement) =>
      addTrendAmount(monthlyMap, paiement.datePaiement, "expenses", paiement.montant)
    );
    paiementsSalaire.forEach((paiement) =>
      addTrendAmount(monthlyMap, paiement.datePaiement, "expenses", paiement.montant)
    );
    alimentations.forEach((alimentation) =>
      addTrendAmount(monthlyMap, alimentation.dateAlimentation, "alimentations", alimentation.montant)
    );
    encaissementsVentes.forEach((paiement) =>
      addTrendAmount(monthlyMap, paiement.datePaiement, "encaissements", paiement.montant)
    );
    productions.forEach((item) =>
      addTrendAmount(monthlyMap, item.dateProduction, "productionQuantity", item.quantiteBrute)
    );
    transformations.forEach((item) =>
      addTrendAmount(monthlyMap, item.dateTransformation, "transformationOutput", item.outputQuantite)
    );
    ventes.forEach((item) =>
      addTrendAmount(monthlyMap, item.dateVente, "salesNet", item.montantNet)
    );
    transfers.forEach((item) =>
      addTrendAmount(monthlyMap, item.dateTransfert, "transfers", 1)
    );

    const monthlyTimeline = rollingWindow.map((bucket) => {
      const current = monthlyMap[bucket.monthKey] || bucket;
      return {
        monthKey: current.monthKey,
        label: current.label,
        shortLabel: current.shortLabel,
        year: current.year,
        month: current.month,
        expenses: roundAmount(current.expenses),
        alimentations: roundAmount(current.alimentations),
        encaissements: roundAmount(current.encaissements),
        netTreasury: roundAmount(
          toNumber(current.alimentations) +
            toNumber(current.encaissements) -
            toNumber(current.expenses)
        ),
        productionQuantity: roundAmount(current.productionQuantity),
        transformationOutput: roundAmount(current.transformationOutput),
        salesNet: roundAmount(current.salesNet),
        transfers: roundAmount(current.transfers),
      };
    });

    const treasuryComposition = [
      { key: "bank", label: "Banque", amount: totalBankBalance },
      { key: "cash", label: "Caisse", amount: totalCashBalance },
      {
        key: "checks",
        label: "Chèques en circulation",
        amount: roundAmount(chequeStats.totalOutstanding),
      },
      {
        key: "inventory",
        label: "Stock valorisé",
        amount: inventoryValue,
      },
    ].filter((item) => item.amount > 0);

    const outstandingSales = ventes
      .filter((vente) => toNumber(vente.resteAEncaisser) > 0 && vente.statut !== "annulee")
      .sort((first, second) => toNumber(second.resteAEncaisser) - toNumber(first.resteAEncaisser))
      .slice(0, 5)
      .map((vente) => ({
        id: vente.id,
        numeroVente: vente.numeroVente,
        clientNom: vente.clientNom,
        resteAEncaisser: roundAmount(vente.resteAEncaisser),
        montantNet: roundAmount(vente.montantNet),
        siteNom: siteMetrics[vente.siteId]?.nom || null,
        dateVente: vente.dateVente,
      }));

    const topSites = Object.values(siteMetrics)
      .sort((first, second) => {
        const scoreFirst =
          first.salesNet + first.inventoryValue + first.productionVolume + first.openLotsCount;
        const scoreSecond =
          second.salesNet + second.inventoryValue + second.productionVolume + second.openLotsCount;
        return scoreSecond - scoreFirst;
      })
      .slice(0, 6)
      .map((site) => ({
        ...site,
        inventoryValue: roundAmount(site.inventoryValue),
        productionVolume: roundAmount(site.productionVolume),
        transformationsOutput: roundAmount(site.transformationsOutput),
        salesNet: roundAmount(site.salesNet),
        pendingReceivables: roundAmount(site.pendingReceivables),
      }));

    const alerts = [];

    const suspendedAccountsWithBalance = comptes.filter(
      (compte) => compte.statut !== "actif" && toNumber(compte.solde) > 0
    ).length;
    if (suspendedAccountsWithBalance > 0) {
      alerts.push({
        level: "warning",
        scope: "finance",
        message: `${suspendedAccountsWithBalance} compte(s) non actif(s) portent encore un solde.`,
      });
    }

    const suspendedCashWithBalance = caisses.filter(
      (caisse) => caisse.statut !== "ouverte" && toNumber(caisse.soldeActuel) > 0
    ).length;
    if (suspendedCashWithBalance > 0) {
      alerts.push({
        level: "warning",
        scope: "finance",
        message: `${suspendedCashWithBalance} caisse(s) fermée(s) ou suspendue(s) gardent encore un solde.`,
      });
    }

    if (pendingPaymentsAmount > 0) {
      alerts.push({
        level: "info",
        scope: "finance",
        message: `${paiementsEnAttenteBesoins.length} paiement(s) restent en attente pour ${pendingPaymentsAmount.toLocaleString(
          "fr-FR",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} UM.`,
      });
    }

    if (reconciliationGapTotal > 0) {
      alerts.push({
        level: "warning",
        scope: "finance",
        message: `Des écarts internes de rapprochement totalisent ${reconciliationGapTotal.toLocaleString(
          "fr-FR",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} UM.`,
      });
    }

    if (pendingReceivables > 0) {
      alerts.push({
        level: "info",
        scope: "operations",
        message: `${pendingReceivables.toLocaleString("fr-FR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} UM restent à encaisser sur les ventes.`,
      });
    }

    if (blockedLotsCount > 0) {
      alerts.push({
        level: "warning",
        scope: "operations",
        message: `${blockedLotsCount} lot(s) sont actuellement bloqués dans le stock.`,
      });
    }

    if (locationsWithoutResponsibleCount > 0) {
      alerts.push({
        level: "warning",
        scope: "operations",
        message: `${locationsWithoutResponsibleCount} lieu(x) actif(s) n'ont pas encore de responsable renseigné.`,
      });
    }

    res.status(200).json({
      generatedAt: now.toISOString(),
      period: {
        monthKey: buildMonthKey(now),
        label: formatMonthLabel(now),
        start,
        endExclusive: end,
      },
      snapshot: {
        treasuryTotal,
        totalBankBalance,
        totalCashBalance,
        totalOutstandingChecks: roundAmount(chequeStats.totalOutstanding),
        inventoryValue,
        monthlyExpenses,
        monthlyEncaissements,
        monthlyProductionVolume,
        monthlySalesNet,
        pendingReceivables,
        activeSitesCount,
        activeLocationsCount,
        openLotsCount,
        blockedLotsCount,
        pendingPaymentsCount: paiementsEnAttenteBesoins.length,
        pendingPaymentsAmount,
      },
      finance: {
        treasury: {
          total: treasuryTotal,
          bank: totalBankBalance,
          cash: totalCashBalance,
          checksOutstanding: roundAmount(chequeStats.totalOutstanding),
        },
        expenses: {
          total: monthlyExpenses,
          besoins: monthlyExpenseNeeds,
          salaires: monthlyExpenseSalaries,
        },
        encaissements: {
          ventes: monthlyEncaissements,
        },
        approvals: {
          pendingPaymentsCount: paiementsEnAttenteBesoins.length,
          pendingPaymentsAmount,
          items: pendingItems,
        },
        reconciliation: {
          totalGap: reconciliationGapTotal,
          bankGap: bankReconciliationGap,
          cashGap: cashReconciliationGap,
          accountsWithGap: accountGaps.length,
          caissesWithGap: caisseGaps.length,
        },
      },
      operations: {
        summary: {
          activeSitesCount,
          activeLocationsCount,
          inventoryValue,
          openLotsCount,
          blockedLotsCount,
          monthlyProductionVolume,
          monthlyTransformationOutput,
          monthlyTransformationsCount: transformationsMois.length,
          monthlySalesNet,
          monthlyEncaissements,
          pendingReceivables,
          transfersThisMonth: transfersMois.length,
        },
        topSites,
        receivables: outstandingSales,
      },
      trends: {
        monthlyTimeline,
        treasuryComposition,
      },
      alerts: alerts.slice(0, 6),
    });
  } catch (error) {
    next(error);
  }
};
