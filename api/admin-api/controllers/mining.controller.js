import { Op } from "sequelize";
import { errorHandler } from "../../utils/error.js";
import { ensureNumberInput, ensureOptionalNumberInput } from "../utils/numberValidation.js";
import {
  sequelize,
  Site,
  StockLocation,
  ProductionBatch,
  StockLot,
  TransformationBatch,
  TransformationLine,
  Vente,
  VenteLigne,
  Paiement,
  DemandeDepense,
  ContratFinancement,
  RetourFinancement,
  CostAllocation,
  StockMatiere,
  StockEquipement,
  StockFourniture,
  StockMovement,
  Investisseur,
  MouvementCompte,
  Caisse,
  CompteBancaire,
  AlimentationCaisse,
} from "../models/index.model.new.js";

const toOptionalText = (value) => {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : null;
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const buildReference = (prefix) =>
  `${prefix}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Date.now()
    .toString()
    .slice(-6)}`;

const includeSite = { model: Site, as: "site", attributes: ["id", "code", "nom", "type", "statut"] };
const includeLocation = {
  model: StockLocation,
  as: "location",
  attributes: ["id", "code", "nom", "type", "responsable", "statut", "siteId"],
  include: [{ model: Site, as: "site", attributes: ["id", "code", "nom"] }],
};

const ITEM_MODELS = {
  matiere: StockMatiere,
  equipement: StockEquipement,
  fourniture: StockFourniture,
};

const adjustCatalogStock = async ({
  itemType,
  itemId,
  deltaQuantity,
  patch = {},
  transaction,
}) => {
  const model = ITEM_MODELS[itemType];
  if (!model) {
    throw errorHandler(400, "Type d'élément de stock invalide");
  }

  const item = await model.findByPk(itemId, { transaction });
  if (!item) {
    throw errorHandler(404, "Élément de stock introuvable");
  }

  const payload = { ...patch };

  if (Object.prototype.hasOwnProperty.call(item.dataValues || {}, "stockActuel")) {
    const current = toNumber(item.stockActuel);
    const next = Number((current + deltaQuantity).toFixed(3));
    if (next < 0) {
      throw errorHandler(400, `Stock insuffisant pour ${item.nom}`);
    }
    payload.stockActuel = next;
  }

  await item.update(payload, { transaction });
  return item;
};

const getItemLabels = async (pairs = []) => {
  const idsByType = {
    matiere: new Set(),
    equipement: new Set(),
    fourniture: new Set(),
  };

  pairs.forEach((entry) => {
    if (idsByType[entry.itemType]) {
      idsByType[entry.itemType].add(entry.itemId);
    }
  });

  const [matieres, equipements, fournitures] = await Promise.all([
    idsByType.matiere.size
      ? StockMatiere.findAll({ where: { id: { [Op.in]: [...idsByType.matiere] } } })
      : [],
    idsByType.equipement.size
      ? StockEquipement.findAll({ where: { id: { [Op.in]: [...idsByType.equipement] } } })
      : [],
    idsByType.fourniture.size
      ? StockFourniture.findAll({ where: { id: { [Op.in]: [...idsByType.fourniture] } } })
      : [],
  ]);

  const labels = new Map();
  matieres.forEach((item) => labels.set(`matiere:${item.id}`, item.nom));
  equipements.forEach((item) => labels.set(`equipement:${item.id}`, item.nom));
  fournitures.forEach((item) => labels.set(`fourniture:${item.id}`, item.nom));
  return labels;
};

const serializeLot = (lot, itemLabelMap = null) => {
  const item = lot.toJSON ? lot.toJSON() : lot;
  return {
    ...item,
    quantiteInitiale: toNumber(item.quantiteInitiale),
    quantiteDisponible: toNumber(item.quantiteDisponible),
    purete: item.purete === null || item.purete === undefined ? null : toNumber(item.purete),
    coutUnitaire: toNumber(item.coutUnitaire),
    coutTotal: toNumber(item.coutTotal),
    itemLabel: itemLabelMap?.get(`${item.itemType}:${item.itemId}`) || null,
  };
};

const serializeProduction = (production) => {
  const item = production.toJSON ? production.toJSON() : production;
  return {
    ...item,
    quantiteBrute: toNumber(item.quantiteBrute),
    teneurEstimee:
      item.teneurEstimee === null || item.teneurEstimee === undefined
        ? null
        : toNumber(item.teneurEstimee),
    coutTotal: toNumber(item.coutTotal),
    coutUnitaire: toNumber(item.coutUnitaire),
  };
};

const normalizeIdArray = (value) => {
  if (value === undefined || value === null || value === "") return [];

  const items = Array.isArray(value) ? value : [value];
  return [...new Set(
    items
      .map((entry) => {
        if (entry && typeof entry === "object") {
          if ("id" in entry && entry.id) return String(entry.id);
          if ("value" in entry && entry.value) return String(entry.value);
          if ("demandeId" in entry && entry.demandeId) return String(entry.demandeId);
        }
        return String(entry || "").trim();
      })
      .filter(Boolean)
  )];
};

const resolveLinkedDemandesForProduction = async ({
  linkedDemandeIds,
  siteId,
  transaction,
}) => {
  if (!linkedDemandeIds.length) {
    return {
      demandes: [],
      coutTotal: 0,
    };
  }

  const demandes = await DemandeDepense.findAll({
    where: {
      id: {
        [Op.in]: linkedDemandeIds,
      },
    },
    include: [
      {
        model: Paiement,
        as: "paiements",
        attributes: ["id", "montant", "statut", "datePaiement"],
      },
    ],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (demandes.length !== linkedDemandeIds.length) {
    throw errorHandler(404, "Une ou plusieurs demandes de depense sont introuvables");
  }

  const demandesById = new Map(demandes.map((demande) => [demande.id, demande]));
  const orderedDemandes = linkedDemandeIds.map((id) => demandesById.get(id)).filter(Boolean);

  const normalizedDemandes = orderedDemandes.map((demande) => {
    if (demande.productionBatchId) {
      throw errorHandler(
        400,
        `La demande ${demande.numeroDemande || demande.id} est deja liee a une autre production`
      );
    }

    if (demande.siteId && siteId && demande.siteId !== siteId) {
      throw errorHandler(
        400,
        `La demande ${demande.numeroDemande || demande.id} n'appartient pas au site selectionne`
      );
    }

    const totalPaiementsValides = (demande.paiements || [])
      .filter((paiement) => paiement.statut === "valide")
      .reduce((sum, paiement) => sum + toNumber(paiement.montant), 0);

    const montantRetenu =
      totalPaiementsValides > 0 ? totalPaiementsValides : toNumber(demande.montantPaye);

    if (montantRetenu <= 0) {
      throw errorHandler(
        400,
        `La demande ${demande.numeroDemande || demande.id} n'a aucun paiement valide imputable`
      );
    }

    const latestPaiement = [...(demande.paiements || [])]
      .filter((paiement) => paiement.statut === "valide")
      .sort(
        (left, right) =>
          new Date(right.datePaiement || 0).getTime() - new Date(left.datePaiement || 0).getTime()
      )[0];

    return {
      demande,
      montant: Number(montantRetenu.toFixed(2)),
      dateAffectation:
        latestPaiement?.datePaiement || demande.datePaiement || demande.dateDemande || new Date(),
    };
  });

  const coutTotal = Number(
    normalizedDemandes.reduce((sum, entry) => sum + toNumber(entry.montant), 0).toFixed(2)
  );

  return {
    demandes: normalizedDemandes,
    coutTotal,
  };
};

const serializeTransformation = (transformation) => {
  const item = transformation.toJSON ? transformation.toJSON() : transformation;
  return {
    ...item,
    inputQuantite: toNumber(item.inputQuantite),
    outputQuantite: toNumber(item.outputQuantite),
    perteQuantite: toNumber(item.perteQuantite),
    pertePct: toNumber(item.pertePct),
    coutTransformation: toNumber(item.coutTransformation),
  };
};

const serializeVente = (vente) => {
  const item = vente.toJSON ? vente.toJSON() : vente;
  return {
    ...item,
    montantBrut: toNumber(item.montantBrut),
    frais: toNumber(item.frais),
    montantNet: toNumber(item.montantNet),
    montantEncaisse: toNumber(item.montantEncaisse),
    resteAEncaisser: toNumber(item.resteAEncaisser),
    coutRevient: toNumber(item.coutRevient),
    margeBrute: toNumber(item.margeBrute),
    distributionInvestisseur: toNumber(item.distributionInvestisseur),
    lignes: (item.lignes || []).map((line) => ({
      ...line,
      quantite: toNumber(line.quantite),
      purete: line.purete === null || line.purete === undefined ? null : toNumber(line.purete),
      prixUnitaire: toNumber(line.prixUnitaire),
      montantLigne: toNumber(line.montantLigne),
      coutRevient: toNumber(line.coutRevient),
      marge: toNumber(line.marge),
    })),
  };
};

const serializeContract = (contract) => {
  const item = contract.toJSON ? contract.toJSON() : contract;
  const plafondRetour =
    toNumber(item.principalAutorise) +
    toNumber(item.margeFixe) +
    Number(
      ((toNumber(item.principalAutorise) * toNumber(item.pourcentageProfit)) / 100).toFixed(2)
    );
  const totalRetourne = (item.retours || []).reduce(
    (sum, entry) => sum + toNumber(entry.montantTotal),
    0
  );
  return {
    ...item,
    principalAutorise: toNumber(item.principalAutorise),
    margeFixe: toNumber(item.margeFixe),
    pourcentageProfit: toNumber(item.pourcentageProfit),
    plafondRetour: Number(plafondRetour.toFixed(2)),
    totalRetourne: Number(totalRetourne.toFixed(2)),
    restantARetourner: Number(Math.max(0, plafondRetour - totalRetourne).toFixed(2)),
  };
};

const serializeReturn = (retour) => {
  const item = retour.toJSON ? retour.toJSON() : retour;
  return {
    ...item,
    montantPrincipal: toNumber(item.montantPrincipal),
    montantMarge: toNumber(item.montantMarge),
    montantTotal: toNumber(item.montantTotal),
  };
};

const requireActiveSite = async (siteId, transaction) => {
  const site = await Site.findByPk(siteId, { transaction });
  if (!site) throw errorHandler(404, "Site introuvable");
  if (site.statut !== "actif") throw errorHandler(400, "Le site doit etre actif");
  return site;
};

const requireActiveLocation = async (locationId, transaction) => {
  const location = await StockLocation.findByPk(locationId, {
    include: [{ model: Site, as: "site", attributes: ["id", "code", "nom", "statut"] }],
    transaction,
  });
  if (!location) throw errorHandler(404, "Emplacement introuvable");
  if (location.statut !== "actif") throw errorHandler(400, "L'emplacement doit etre actif");
  if (location.site && location.site.statut !== "actif") {
    throw errorHandler(400, "Le site de l'emplacement doit etre actif");
  }
  return location;
};

const requireMatiere = async (matiereId, transaction) => {
  const matiere = await StockMatiere.findByPk(matiereId, { transaction });
  if (!matiere) throw errorHandler(404, "Matiere introuvable");
  return matiere;
};

const resolveMatiere = async ({
  matiereId,
  matiereNom,
  uniteMesure,
  qualite,
  siteNom,
  transaction,
}) => {
  if (matiereId) {
    return requireMatiere(matiereId, transaction);
  }

  const normalizedNom = toOptionalText(matiereNom);
  if (!normalizedNom) {
    throw errorHandler(400, "La matiere est requise");
  }

  const existing = await StockMatiere.findOne({
    where: {
      nom: {
        [Op.iLike]: normalizedNom,
      },
    },
    transaction,
  });

  if (existing) {
    const payload = {};
    const normalizedUnite = toOptionalText(uniteMesure);
    const normalizedQualite = toOptionalText(qualite);

    if (!existing.uniteMesure && normalizedUnite) {
      payload.uniteMesure = normalizedUnite;
    }
    if (!existing.qualite && normalizedQualite) {
      payload.qualite = normalizedQualite;
    }
    if (!existing.siteExtraction && siteNom) {
      payload.siteExtraction = siteNom;
    }

    if (Object.keys(payload).length) {
      await existing.update(payload, { transaction });
    }

    return existing;
  }

  return StockMatiere.create(
    {
      nom: normalizedNom,
      type: "minerai",
      uniteMesure: toOptionalText(uniteMesure) || "kg",
      qualite: toOptionalText(qualite),
      siteExtraction: siteNom || null,
      stockActuel: 0,
      stockMinimum: 0,
      prixUnitaireEstime: 0,
    },
    { transaction }
  );
};

const loadLotForUpdate = async (lotId, transaction) => {
  const lot = await StockLot.findByPk(lotId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!lot) throw errorHandler(404, "Lot introuvable");
  return lot;
};

const syncLotStatus = async (lot, transaction) => {
  const available = toNumber(lot.quantiteDisponible);
  const statut = available <= 0 ? "epuise" : lot.statut === "bloque" ? "bloque" : "ouvert";
  await lot.update(
    {
      quantiteDisponible: Number(Math.max(0, available).toFixed(3)),
      statut,
    },
    { transaction }
  );
};

const requireOpenCaisse = async (caisseId, transaction) => {
  const caisse = await Caisse.findByPk(caisseId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!caisse) throw errorHandler(404, "Caisse introuvable");
  if (caisse.statut !== "ouverte") {
    throw errorHandler(400, "La caisse doit etre ouverte pour encaisser une vente");
  }
  return caisse;
};

const requireActiveCompte = async (compteId, transaction) => {
  const compte = await CompteBancaire.findByPk(compteId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!compte) throw errorHandler(404, "Compte bancaire introuvable");
  if (compte.statut !== "actif") {
    throw errorHandler(400, "Le compte bancaire doit etre actif pour encaisser une vente");
  }
  return compte;
};

const registerVenteEncaissement = async ({
  vente,
  montant,
  sourceType,
  caisseId = null,
  compteId = null,
  referenceBancaire = null,
  observations = null,
  transaction,
}) => {
  const amount = Number(montant);
  if (amount <= 0) {
    throw errorHandler(400, "Le montant d'encaissement doit etre superieur a zero");
  }

  const normalizedSourceType =
    toOptionalText(sourceType) || (caisseId ? "caisse" : compteId ? "compte" : null);

  if (!["caisse", "compte"].includes(normalizedSourceType)) {
    throw errorHandler(
      400,
      "L'encaissement d'une vente doit etre rattache a une caisse ou a un compte bancaire"
    );
  }

  const description = observations || `Encaissement de la vente ${vente.numeroVente}`;
  const now = new Date();

  if (normalizedSourceType === "caisse") {
    if (!caisseId) {
      throw errorHandler(400, "La caisse est requise pour l'encaissement");
    }

    const caisse = await requireOpenCaisse(caisseId, transaction);
    const soldeAvant = toNumber(caisse.soldeActuel);
    const nouveauSolde = Number((soldeAvant + amount).toFixed(2));

    const alimentation = await AlimentationCaisse.create(
      {
        caisseId: caisse.id,
        montant: Number(amount.toFixed(2)),
        dateAlimentation: now,
        typeAlimentation: "depot_direct",
        statut: "valide",
        referenceTransaction: vente.numeroVente,
        observations: description,
      },
      { transaction }
    );

    await caisse.update(
      {
        soldeActuel: nouveauSolde,
        montantTotal: Number((toNumber(caisse.montantTotal) + amount).toFixed(2)),
      },
      { transaction }
    );

    const paiement = await Paiement.create(
      {
        numeroPaiement: buildReference("PAY"),
        montant: Number(amount.toFixed(2)),
        typePaiement: "especes",
        sourceType: "caisse",
        datePaiement: now,
        statut: "valide",
        referenceBancaire: toOptionalText(referenceBancaire),
        observations: description,
        caisseId: caisse.id,
        venteId: vente.id,
      },
      { transaction }
    );

    return { paiement, sourceType: "caisse", caisse, alimentation };
  }

  if (!compteId) {
    throw errorHandler(400, "Le compte bancaire est requis pour l'encaissement");
  }

  const compte = await requireActiveCompte(compteId, transaction);
  const soldeAvant = toNumber(compte.solde);
  const nouveauSolde = Number((soldeAvant + amount).toFixed(2));

  const mouvement = await MouvementCompte.create(
    {
      compteId: compte.id,
      type: "ENTREE",
      montant: Number(amount.toFixed(2)),
      soldeAvant,
      description,
      investisseurFluxType: "neutre",
      destinationType: "autre",
    },
    { transaction }
  );

  await compte.update({ solde: nouveauSolde }, { transaction });
  await mouvement.update({ soldeApres: nouveauSolde }, { transaction });

  const paiement = await Paiement.create(
    {
      numeroPaiement: buildReference("PAY"),
      montant: Number(amount.toFixed(2)),
      typePaiement: "virement",
      sourceType: "compte",
      datePaiement: now,
      statut: "valide",
      referenceBancaire: toOptionalText(referenceBancaire),
      observations: description,
      compteId: compte.id,
      venteId: vente.id,
    },
    { transaction }
  );

  return { paiement, sourceType: "compte", compte, mouvement };
};

export const getSites = async (req, res, next) => {
  try {
    const { statut, type } = req.query;
    const where = {};
    if (statut) where.statut = statut;
    if (type) where.type = type;

    const sites = await Site.findAll({ where, order: [["nom", "ASC"]] });
    res.status(200).json({ total: sites.length, sites });
  } catch (error) {
    next(error);
  }
};

export const createSite = async (req, res, next) => {
  try {
    const code = toOptionalText(req.body.code) || buildReference("SITE");
    const nom = toOptionalText(req.body.nom);
    if (!nom) throw errorHandler(400, "Le nom du site est requis");

    const dateOuverture = req.body.dateOuverture || null;
    const dateFermeture = req.body.dateFermeture || null;
    if (dateOuverture && dateFermeture && new Date(dateFermeture) < new Date(dateOuverture)) {
      throw errorHandler(400, "La date de fermeture ne peut pas etre avant l'ouverture");
    }

    const site = await Site.create({
      code,
      nom,
      type: toOptionalText(req.body.type),
      statut: req.body.statut || "actif",
      dateOuverture,
      dateFermeture,
      region: toOptionalText(req.body.region),
      responsable: toOptionalText(req.body.responsable),
      notes: toOptionalText(req.body.notes),
    });

    res.status(201).json({ message: "Site cree avec succes", site });
  } catch (error) {
    next(error);
  }
};

export const updateSite = async (req, res, next) => {
  try {
    const site = await Site.findByPk(req.params.id);
    if (!site) throw errorHandler(404, "Site introuvable");

    const payload = {};
    ["nom", "region", "responsable", "notes"].forEach((field) => {
      if (req.body[field] !== undefined) payload[field] = toOptionalText(req.body[field]);
    });
    ["statut", "dateOuverture", "dateFermeture"].forEach((field) => {
      if (req.body[field] !== undefined) payload[field] = req.body[field] || null;
    });
    if (req.body.type !== undefined) {
      payload.type = toOptionalText(req.body.type);
    }
    if (req.body.code !== undefined) {
      payload.code = toOptionalText(req.body.code) || site.code;
    }

    const nextOuverture = payload.dateOuverture || site.dateOuverture;
    const nextFermeture = payload.dateFermeture || site.dateFermeture;
    if (nextOuverture && nextFermeture && new Date(nextFermeture) < new Date(nextOuverture)) {
      throw errorHandler(400, "La date de fermeture ne peut pas etre avant l'ouverture");
    }

    await site.update(payload);
    res.status(200).json({ message: "Site mis a jour", site });
  } catch (error) {
    next(error);
  }
};

export const getLocations = async (req, res, next) => {
  try {
    const { siteId, statut, type } = req.query;
    const where = {};
    if (siteId) where.siteId = siteId;
    if (statut) where.statut = statut;
    if (type) where.type = type;

    const locations = await StockLocation.findAll({
      where,
      include: [includeSite],
      order: [["nom", "ASC"]],
    });
    res.status(200).json({ total: locations.length, locations });
  } catch (error) {
    next(error);
  }
};

export const createLocation = async (req, res, next) => {
  try {
    const siteId = req.body.siteId || null;
    if (siteId) {
      await requireActiveSite(siteId);
    }

    const nom = toOptionalText(req.body.nom);
    const responsable = toOptionalText(req.body.responsable);
    if (!nom) throw errorHandler(400, "Le nom de l'emplacement est requis");
    if (!responsable) throw errorHandler(400, "Le responsable de l'emplacement est requis");

    const location = await StockLocation.create({
      code: toOptionalText(req.body.code) || buildReference("LOC"),
      nom,
      type: toOptionalText(req.body.type),
      responsable,
      statut: req.body.statut || "actif",
      description: toOptionalText(req.body.description),
      siteId,
    });

    const withInclude = await StockLocation.findByPk(location.id, { include: [includeSite] });
    res.status(201).json({ message: "Emplacement cree avec succes", location: withInclude });
  } catch (error) {
    next(error);
  }
};

export const updateLocation = async (req, res, next) => {
  try {
    const location = await StockLocation.findByPk(req.params.id);
    if (!location) throw errorHandler(404, "Emplacement introuvable");

    const payload = {};
    ["nom", "description", "responsable"].forEach((field) => {
      if (req.body[field] !== undefined) payload[field] = toOptionalText(req.body[field]);
    });
    ["statut"].forEach((field) => {
      if (req.body[field] !== undefined) payload[field] = req.body[field];
    });
    if (req.body.type !== undefined) {
      payload.type = toOptionalText(req.body.type);
    }
    if (req.body.code !== undefined) {
      payload.code = toOptionalText(req.body.code) || location.code;
    }
    if (req.body.siteId !== undefined) {
      if (req.body.siteId) {
        await requireActiveSite(req.body.siteId);
      }
      payload.siteId = req.body.siteId || null;
    }

    await location.update(payload);
    const withInclude = await StockLocation.findByPk(location.id, { include: [includeSite] });
    res.status(200).json({ message: "Emplacement mis a jour", location: withInclude });
  } catch (error) {
    next(error);
  }
};

export const getProductions = async (req, res, next) => {
  try {
    const { siteId, locationId, matiereId } = req.query;
    const where = {};
    if (siteId) where.siteId = siteId;
    if (locationId) where.locationId = locationId;
    if (matiereId) where.matiereId = matiereId;

    const productions = await ProductionBatch.findAll({
      where,
      include: [
        includeSite,
        includeLocation,
        { model: StockMatiere, as: "matiere", attributes: ["id", "nom", "uniteMesure"] },
        { model: StockLot, as: "lots", attributes: ["id", "code", "quantiteDisponible", "statut"] },
        {
          model: DemandeDepense,
          as: "demandes",
          attributes: ["id", "numeroDemande", "typeDepense", "montantPaye", "categorieCout", "statut"],
        },
      ],
      order: [["dateProduction", "DESC"]],
    });

    res.status(200).json({
      total: productions.length,
      productions: productions.map(serializeProduction),
    });
  } catch (error) {
    next(error);
  }
};

export const createProduction = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    if (req.body.coutTotal !== undefined && req.body.coutTotal !== null && req.body.coutTotal !== "") {
      throw errorHandler(
        400,
        "Le cout total n'est plus saisissable manuellement. Liez des demandes payees a la production."
      );
    }

    const site = await requireActiveSite(req.body.siteId, transaction);
    const location = await requireActiveLocation(req.body.locationId, transaction);
    if (location.siteId && location.siteId !== site.id) {
      throw errorHandler(400, "L'emplacement ne depend pas du site selectionne");
    }

    const matiere = await resolveMatiere({
      matiereId: req.body.matiereId,
      matiereNom: req.body.matiereNom,
      uniteMesure: req.body.uniteMesure,
      qualite: req.body.qualite,
      siteNom: site.nom,
      transaction,
    });
    const quantiteBrute = ensureNumberInput(req.body.quantiteBrute, "La quantite produite", {
      min: 0.001,
    });
    const linkedDemandeIds = normalizeIdArray(req.body.linkedDemandeIds || req.body.linkedExpenses);
    const linkedDemandesSummary = await resolveLinkedDemandesForProduction({
      linkedDemandeIds,
      siteId: site.id,
      transaction,
    });
    const coutTotal = linkedDemandesSummary.coutTotal;
    const coutUnitaire =
      quantiteBrute > 0 ? Number((coutTotal / quantiteBrute).toFixed(4)) : 0;

    const production = await ProductionBatch.create(
      {
        referenceLot: toOptionalText(req.body.referenceLot) || buildReference("PROD"),
        dateProduction: req.body.dateProduction || new Date(),
        quantiteBrute,
        uniteMesure: toOptionalText(req.body.uniteMesure) || matiere.uniteMesure || "kg",
        teneurEstimee:
          ensureOptionalNumberInput(req.body.teneurEstimee, "La teneur estimee", { min: 0 }) ??
          null,
        qualite: toOptionalText(req.body.qualite),
        coutTotal,
        coutUnitaire,
        statut: req.body.statut || "valide",
        notes: toOptionalText(req.body.notes),
        siteId: site.id,
        locationId: location.id,
        matiereId: matiere.id,
      },
      { transaction }
    );

    for (const linkedDemande of linkedDemandesSummary.demandes) {
      await linkedDemande.demande.update(
        {
          productionBatchId: production.id,
          siteId: linkedDemande.demande.siteId || site.id,
        },
        { transaction }
      );

      await CostAllocation.create(
        {
          sourceType: "demande",
          sourceId: linkedDemande.demande.id,
          categorieCout:
            linkedDemande.demande.categorieCout ||
            linkedDemande.demande.typeDepense ||
            "autre",
          montant: linkedDemande.montant,
          dateAffectation: linkedDemande.dateAffectation,
          notes: `Imputation automatique de ${linkedDemande.demande.numeroDemande || linkedDemande.demande.id}`,
          siteId: site.id,
          productionBatchId: production.id,
        },
        { transaction }
      );
    }

    const lot = await StockLot.create(
      {
        code: buildReference("LOT"),
        itemType: "matiere",
        itemId: matiere.id,
        origineType: "production",
        origineId: production.id,
        quantiteInitiale: quantiteBrute,
        quantiteDisponible: quantiteBrute,
        uniteMesure: production.uniteMesure,
        qualite: toOptionalText(req.body.qualite) || matiere.qualite,
        purete:
          ensureOptionalNumberInput(req.body.teneurEstimee, "La teneur estimee", { min: 0 }) ??
          null,
        coutUnitaire,
        coutTotal,
        locationId: location.id,
        productionBatchId: production.id,
        dateEntree: production.dateProduction,
        notes: toOptionalText(req.body.notes),
      },
      { transaction }
    );

    await adjustCatalogStock({
      itemType: "matiere",
      itemId: matiere.id,
      deltaQuantity: quantiteBrute,
      patch: {
        qualite: toOptionalText(req.body.qualite) || matiere.qualite,
        siteExtraction: site.nom,
      },
      transaction,
    });

    await StockMovement.create(
      {
        itemType: "matiere",
        itemId: matiere.id,
        typeMouvement: "IN",
        quantite: quantiteBrute,
        dateMouvement: production.dateProduction,
        motif: "Production",
        nature: "production",
        site: site.nom,
        siteId: site.id,
        locationId: location.id,
        responsable: req.user?.username || "Administrateur",
        stockLotId: lot.id,
        productionBatchId: production.id,
        valeurUnitaire: coutUnitaire,
        valeurTotale: coutTotal,
        details: {
          workflow: "production_batch",
          referenceLot: production.referenceLot,
          notes: toOptionalText(req.body.notes),
        },
      },
      { transaction }
    );

    await transaction.commit();

    const created = await ProductionBatch.findByPk(production.id, {
      include: [
        includeSite,
        includeLocation,
        { model: StockMatiere, as: "matiere", attributes: ["id", "nom", "uniteMesure"] },
        { model: StockLot, as: "lots", attributes: ["id", "code", "quantiteDisponible", "statut"] },
        {
          model: DemandeDepense,
          as: "demandes",
          attributes: ["id", "numeroDemande", "typeDepense", "montantPaye", "categorieCout", "statut"],
        },
      ],
    });

    res.status(201).json({
      message: "Production enregistree avec succes",
      production: serializeProduction(created),
      lot: serializeLot(lot, new Map([[`matiere:${matiere.id}`, matiere.nom]])),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getLots = async (req, res, next) => {
  try {
    const { locationId, productionBatchId, statut } = req.query;
    const where = {};
    if (locationId) where.locationId = locationId;
    if (productionBatchId) where.productionBatchId = productionBatchId;
    if (statut) where.statut = statut;

    const lots = await StockLot.findAll({
      where,
      include: [
        includeLocation,
        {
          model: ProductionBatch,
          as: "productionBatch",
          attributes: ["id", "referenceLot", "dateProduction", "siteId"],
          include: [{ model: Site, as: "site", attributes: ["id", "nom"] }],
        },
      ],
      order: [["dateEntree", "DESC"]],
    });

    const itemLabelMap = await getItemLabels(lots);
    res.status(200).json({
      total: lots.length,
      lots: lots.map((lot) => serializeLot(lot, itemLabelMap)),
    });
  } catch (error) {
    next(error);
  }
};

export const getTransformations = async (req, res, next) => {
  try {
    const transformations = await TransformationBatch.findAll({
      include: [
        includeSite,
        includeLocation,
        {
          model: StockLocation,
          as: "locationDestination",
          attributes: ["id", "code", "nom", "type", "statut"],
        },
        {
          model: TransformationLine,
          as: "lignes",
          include: [{ model: StockLot, as: "stockLot", attributes: ["id", "code", "itemType", "itemId"] }],
        },
      ],
      order: [["dateTransformation", "DESC"]],
    });

    res.status(200).json({
      total: transformations.length,
      transformations: transformations.map(serializeTransformation),
    });
  } catch (error) {
    next(error);
  }
};

export const createTransformation = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const site = await requireActiveSite(req.body.siteId, transaction);
    const location = await requireActiveLocation(req.body.locationId, transaction);
    const destination =
      req.body.locationDestinationId && req.body.locationDestinationId !== req.body.locationId
        ? await requireActiveLocation(req.body.locationDestinationId, transaction)
        : location;

    const inputLot = await loadLotForUpdate(req.body.inputLotId, transaction);
    if (inputLot.locationId !== location.id) {
      throw errorHandler(400, "Le lot source n'est pas stocke dans cet emplacement");
    }

    const inputQuantite = ensureNumberInput(req.body.inputQuantite, "La quantite d'entree", {
      min: 0.001,
    });
    if (inputQuantite > toNumber(inputLot.quantiteDisponible)) {
      throw errorHandler(400, "La quantite d'entree depasse le disponible du lot");
    }

    const outputQuantite = ensureNumberInput(req.body.outputQuantite, "La quantite de sortie", {
      min: 0,
    });
    if (outputQuantite > inputQuantite) {
      throw errorHandler(400, "La sortie ne peut pas depasser l'entree");
    }

    const outputMatiere = await resolveMatiere({
      matiereId: req.body.outputMatiereId,
      matiereNom: req.body.outputMatiereNom,
      uniteMesure: req.body.outputUniteMesure || inputLot.uniteMesure,
      qualite: req.body.outputQualite,
      siteNom: site.nom,
      transaction,
    });
    const coutTransformation =
      ensureOptionalNumberInput(req.body.coutTransformation, "Le cout de transformation", {
        min: 0,
      }) ?? 0;
    const perteQuantite = Number((inputQuantite - outputQuantite).toFixed(3));
    const pertePct = inputQuantite > 0 ? Number(((perteQuantite / inputQuantite) * 100).toFixed(4)) : 0;
    const coutConsommeInput = Number((inputQuantite * toNumber(inputLot.coutUnitaire)).toFixed(2));
    const coutRevientSortie =
      outputQuantite > 0
        ? Number(((coutConsommeInput + coutTransformation) / outputQuantite).toFixed(4))
        : 0;

    const transformation = await TransformationBatch.create(
      {
        reference: toOptionalText(req.body.reference) || buildReference("TRF"),
        typeTransformation: req.body.typeTransformation || "brut_vers_raffine",
        dateTransformation: req.body.dateTransformation || new Date(),
        inputQuantite,
        outputQuantite,
        perteQuantite,
        pertePct,
        coutTransformation,
        statut: req.body.statut || "valide",
        notes: toOptionalText(req.body.notes),
        siteId: site.id,
        locationId: location.id,
        locationDestinationId: destination.id,
      },
      { transaction }
    );

    const remainingInputQuantity = Number(
      (toNumber(inputLot.quantiteDisponible) - inputQuantite).toFixed(3)
    );
    const remainingInputCost = Number(
      (remainingInputQuantity * toNumber(inputLot.coutUnitaire)).toFixed(2)
    );
    await inputLot.update(
      {
        quantiteDisponible: remainingInputQuantity,
        coutTotal: remainingInputCost,
      },
      { transaction }
    );
    await syncLotStatus(inputLot, transaction);

    await adjustCatalogStock({
      itemType: inputLot.itemType,
      itemId: inputLot.itemId,
      deltaQuantity: -inputQuantite,
      transaction,
    });

    const outputLot = await StockLot.create(
      {
        code: buildReference("LOT"),
        itemType: "matiere",
        itemId: outputMatiere.id,
        origineType: "transformation",
        origineId: transformation.id,
        quantiteInitiale: outputQuantite,
        quantiteDisponible: outputQuantite,
        uniteMesure: outputMatiere.uniteMesure || inputLot.uniteMesure,
        qualite: toOptionalText(req.body.outputQualite) || outputMatiere.qualite,
        purete:
          ensureOptionalNumberInput(req.body.outputPurete, "La purete de sortie", { min: 0 }) ??
          null,
        coutUnitaire: coutRevientSortie,
        coutTotal: Number((coutRevientSortie * outputQuantite).toFixed(2)),
        locationId: destination.id,
        dateEntree: transformation.dateTransformation,
        notes: toOptionalText(req.body.notes),
      },
      { transaction }
    );

    await adjustCatalogStock({
      itemType: "matiere",
      itemId: outputMatiere.id,
      deltaQuantity: outputQuantite,
      patch: {
        qualite: toOptionalText(req.body.outputQualite) || outputMatiere.qualite,
        siteExtraction: site.nom,
      },
      transaction,
    });

    await TransformationLine.bulkCreate(
      [
        {
          transformationBatchId: transformation.id,
          stockLotId: inputLot.id,
          sens: "input",
          itemType: inputLot.itemType,
          itemId: inputLot.itemId,
          quantite: inputQuantite,
          uniteMesure: inputLot.uniteMesure,
          purete: inputLot.purete,
          notes: "Consommation du lot source",
        },
        {
          transformationBatchId: transformation.id,
          stockLotId: outputLot.id,
          sens: "output",
          itemType: outputLot.itemType,
          itemId: outputLot.itemId,
          quantite: outputQuantite,
          uniteMesure: outputLot.uniteMesure,
          purete: outputLot.purete,
          notes: "Production du lot transforme",
        },
        {
          transformationBatchId: transformation.id,
          sens: perteQuantite > 0 ? "perte" : "rejet",
          itemType: inputLot.itemType,
          itemId: inputLot.itemId,
          quantite: perteQuantite,
          uniteMesure: inputLot.uniteMesure,
          purete: null,
          notes: "Perte ou rejet de transformation",
        },
      ],
      { transaction }
    );

    await StockMovement.bulkCreate(
      [
        {
          itemType: inputLot.itemType,
          itemId: inputLot.itemId,
          typeMouvement: "OUT",
          quantite: inputQuantite,
          dateMouvement: transformation.dateTransformation,
          motif: "Transformation",
          nature: "transformation",
          site: site.nom,
          siteId: site.id,
          locationId: location.id,
          responsable: req.user?.username || "Administrateur",
          stockLotId: inputLot.id,
          transformationBatchId: transformation.id,
          valeurUnitaire: toNumber(inputLot.coutUnitaire),
          valeurTotale: Number((toNumber(inputLot.coutUnitaire) * inputQuantite).toFixed(2)),
          details: { sens: "input", reference: transformation.reference },
        },
        {
          itemType: outputLot.itemType,
          itemId: outputLot.itemId,
          typeMouvement: "IN",
          quantite: outputQuantite,
          dateMouvement: transformation.dateTransformation,
          motif: "Transformation",
          nature: "transformation",
          site: site.nom,
          siteId: site.id,
          locationId: destination.id,
          responsable: req.user?.username || "Administrateur",
          stockLotId: outputLot.id,
          transformationBatchId: transformation.id,
          valeurUnitaire: coutRevientSortie,
          valeurTotale: Number((coutRevientSortie * outputQuantite).toFixed(2)),
          details: { sens: "output", reference: transformation.reference, perteQuantite, pertePct },
        },
      ],
      { transaction }
    );

    if (coutTransformation > 0) {
      await CostAllocation.create(
        {
          sourceType: "autre",
          sourceId: transformation.id,
          categorieCout: "transformation",
          montant: coutTransformation,
          dateAffectation: transformation.dateTransformation,
          notes: `Transformation ${transformation.reference}`,
          siteId: site.id,
        },
        { transaction }
      );
    }

    await transaction.commit();

    const created = await TransformationBatch.findByPk(transformation.id, {
      include: [
        includeSite,
        includeLocation,
        {
          model: StockLocation,
          as: "locationDestination",
          attributes: ["id", "code", "nom", "type", "statut"],
        },
        {
          model: TransformationLine,
          as: "lignes",
          include: [{ model: StockLot, as: "stockLot", attributes: ["id", "code"] }],
        },
      ],
    });

    res.status(201).json({
      message: "Transformation enregistree avec succes",
      transformation: serializeTransformation(created),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getVentes = async (req, res, next) => {
  try {
    const ventes = await Vente.findAll({
      include: [
        includeSite,
        includeLocation,
        {
          model: VenteLigne,
          as: "lignes",
          include: [{ model: StockLot, as: "stockLot", attributes: ["id", "code", "itemType", "itemId"] }],
        },
      ],
      order: [["dateVente", "DESC"]],
    });

    res.status(200).json({
      total: ventes.length,
      ventes: ventes.map(serializeVente),
    });
  } catch (error) {
    next(error);
  }
};

export const createVente = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const lignes = Array.isArray(req.body.lignes) ? req.body.lignes : [];
    if (!lignes.length) {
      throw errorHandler(400, "Au moins une ligne de vente est requise");
    }

    const firstLot = await loadLotForUpdate(lignes[0].stockLotId, transaction);
    const location = req.body.locationId
      ? await requireActiveLocation(req.body.locationId, transaction)
      : await requireActiveLocation(firstLot.locationId, transaction);
    const site =
      req.body.siteId
        ? await requireActiveSite(req.body.siteId, transaction)
        : location.siteId
          ? await requireActiveSite(location.siteId, transaction)
          : null;

    const clientNom = toOptionalText(req.body.clientNom);
    if (!clientNom) throw errorHandler(400, "Le client est requis");

    const montantEncaisseSaisi =
      ensureOptionalNumberInput(req.body.montantEncaisse, "Le montant encaisse", { min: 0 }) ?? 0;
    if (montantEncaisseSaisi > 0) {
      throw errorHandler(
        400,
        "L'encaissement de vente doit etre enregistre depuis la tresorerie, pas a la creation de la vente"
      );
    }

    const requestedStatus = toOptionalText(req.body.statut) || "confirmee";
    if (requestedStatus === "encaissee") {
      throw errorHandler(
        400,
        "Une vente ne peut pas etre enregistree comme encaissee sans passage par la tresorerie"
      );
    }

    const vente = await Vente.create(
      {
        numeroVente: toOptionalText(req.body.numeroVente) || buildReference("VENTE"),
        dateVente: req.body.dateVente || new Date(),
        clientNom,
        destination: toOptionalText(req.body.destination),
        statut: requestedStatus,
        devise: toOptionalText(req.body.devise) || "UM",
        frais: ensureOptionalNumberInput(req.body.frais, "Les frais", { min: 0 }) ?? 0,
        montantEncaisse: 0,
        notes: toOptionalText(req.body.notes),
        siteId: site?.id || null,
        locationId: location.id,
      },
      { transaction }
    );

    let montantBrut = 0;
    let coutRevient = 0;
    let margeBrute = 0;
    const lineRecords = [];
    const lotIds = lignes.map((line) => line.stockLotId);
    const lots = await StockLot.findAll({
      where: { id: { [Op.in]: lotIds } },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const lotsById = new Map(lots.map((lot) => [lot.id, lot]));

    for (const line of lignes) {
      const lot = lotsById.get(line.stockLotId);
      if (!lot) throw errorHandler(404, "Un lot selectionne est introuvable");
      if (lot.locationId !== location.id) {
        throw errorHandler(400, "Tous les lots vendus doivent venir du meme emplacement");
      }

      const quantite = ensureNumberInput(line.quantite, "La quantite vendue", { min: 0.001 });
      if (quantite > toNumber(lot.quantiteDisponible)) {
        throw errorHandler(400, `Le lot ${lot.code} n'a pas assez de stock disponible`);
      }

      const prixUnitaire = ensureNumberInput(line.prixUnitaire, "Le prix unitaire", { min: 0 });
      const montantLigne = Number((quantite * prixUnitaire).toFixed(2));
      const lineCoutRevient = Number((quantite * toNumber(lot.coutUnitaire)).toFixed(2));
      const marge = Number((montantLigne - lineCoutRevient).toFixed(2));
      montantBrut += montantLigne;
      coutRevient += lineCoutRevient;
      margeBrute += marge;

      lot.quantiteDisponible = Number((toNumber(lot.quantiteDisponible) - quantite).toFixed(3));
      await syncLotStatus(lot, transaction);

      await adjustCatalogStock({
        itemType: lot.itemType,
        itemId: lot.itemId,
        deltaQuantity: -quantite,
        transaction,
      });

      await StockMovement.create(
        {
          itemType: lot.itemType,
          itemId: lot.itemId,
          typeMouvement: "OUT",
          quantite,
          dateMouvement: vente.dateVente,
          motif: "Vente",
          nature: "vente",
          site: site?.nom || null,
          siteId: site?.id || null,
          locationId: location.id,
          responsable: req.user?.username || "Administrateur",
          stockLotId: lot.id,
          venteId: vente.id,
          valeurUnitaire: prixUnitaire,
          valeurTotale: montantLigne,
          details: { numeroVente: vente.numeroVente, clientNom },
        },
        { transaction }
      );

      lineRecords.push({
        venteId: vente.id,
        stockLotId: lot.id,
        itemType: lot.itemType,
        itemId: lot.itemId,
        quantite,
        uniteMesure: lot.uniteMesure,
        purete:
          ensureOptionalNumberInput(line.purete, "La purete", { min: 0 }) ??
          (lot.purete === null || lot.purete === undefined ? null : toNumber(lot.purete)),
        prixUnitaire,
        montantLigne,
        coutRevient: lineCoutRevient,
        marge,
        notes: toOptionalText(line.notes),
      });

      if (lot.productionBatchId) {
        const batch = await ProductionBatch.findByPk(lot.productionBatchId, { transaction });
        if (batch && batch.statut !== "vendu") {
          batch.statut =
            lot.statut === "epuise" ? "vendu" : "vendu_partiel";
          await batch.save({ transaction });
        }
      }
    }

    await VenteLigne.bulkCreate(lineRecords, { transaction });

    const frais = toNumber(vente.frais);
    if (frais > montantBrut) {
      throw errorHandler(400, "Les frais ne peuvent pas depasser le montant brut de la vente");
    }

    const montantNet = Number((montantBrut - frais).toFixed(2));
    const resteAEncaisser = Number(montantNet.toFixed(2));

    await vente.update(
      {
        montantBrut: Number(montantBrut.toFixed(2)),
        montantNet,
        montantEncaisse: 0,
        resteAEncaisser,
        coutRevient: Number(coutRevient.toFixed(2)),
        margeBrute: Number(margeBrute.toFixed(2)),
        distributionInvestisseur: Number(vente.distributionInvestisseur || 0),
        statut: vente.statut === "encaissee" ? "encaissee" : vente.statut,
      },
      { transaction }
    );

    await transaction.commit();

    const created = await Vente.findByPk(vente.id, {
      include: [
        includeSite,
        includeLocation,
        {
          model: VenteLigne,
          as: "lignes",
          include: [{ model: StockLot, as: "stockLot", attributes: ["id", "code", "itemType", "itemId"] }],
        },
      ],
    });

    res.status(201).json({
      message: "Vente enregistree avec succes",
      vente: serializeVente(created),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const recordVenteEncaissement = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const venteId = req.params.id;
    const montant = ensureNumberInput(req.body.montant, "Le montant d'encaissement", { min: 0.01 });
    const vente = await Vente.findByPk(venteId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!vente) throw errorHandler(404, "Vente introuvable");
    if (vente.statut === "annulee") {
      throw errorHandler(400, "Impossible d'encaisser une vente annulee");
    }

    const montantNet = toNumber(vente.montantNet);
    const montantEncaisseActuel = toNumber(vente.montantEncaisse);
    if (montantEncaisseActuel + montant > montantNet + 0.001) {
      throw errorHandler(400, "Encaissement depasse le montant net de la vente");
    }

    const sourceType = toOptionalText(req.body.sourceType) || (req.body.caisseId ? "caisse" : "compte");
    const { paiement } = await registerVenteEncaissement({
      vente,
      montant,
      sourceType,
      caisseId: req.body.caisseId || null,
      compteId: req.body.compteId || null,
      referenceBancaire: req.body.referenceBancaire,
      observations: req.body.observations,
      transaction,
    });

    const nouveauEncaisse = Number((montantEncaisseActuel + montant).toFixed(2));
    const resteAEncaisser = Number(Math.max(0, montantNet - nouveauEncaisse).toFixed(2));
    const nextStatus = resteAEncaisser <= 0 ? "encaissee" : vente.statut === "brouillon" ? "confirmee" : vente.statut;

    await vente.update(
      {
        montantEncaisse: nouveauEncaisse,
        resteAEncaisser,
        statut: nextStatus,
      },
      { transaction }
    );

    await transaction.commit();

    res.status(201).json({
      message: "Encaissement de vente enregistre",
      vente,
      paiement,
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const distributeVenteProfit = async (req, res, next) => {
  try {
    const venteId = req.params.id;
    const contratId = req.body.contratFinancementId;

    const vente = await Vente.findByPk(venteId);
    if (!vente) throw errorHandler(404, "Vente introuvable");

    const margeBrute = toNumber(vente.margeBrute);
    if (margeBrute <= 0) throw errorHandler(400, "Aucune marge disponible pour distribution");

    const contrat = await ContratFinancement.findByPk(contratId, {
      include: [{ model: RetourFinancement, as: "retours", attributes: ["id", "montantTotal"] }],
    });
    if (!contrat) throw errorHandler(404, "Contrat de financement introuvable");

    const pourcentage =
      ensureOptionalNumberInput(req.body.pourcentage, "Pourcentage de distribution", {
        min: 0,
        max: 100,
      }) ?? toNumber(contrat.pourcentageProfit);
    if (pourcentage < 0 || pourcentage > 100) {
      throw errorHandler(400, "Pourcentage de distribution invalide");
    }

    const montantDistribution = Number((margeBrute * pourcentage / 100).toFixed(2));
    if (montantDistribution <= 0) {
      throw errorHandler(400, "Montant de distribution invalide");
    }

    const plafondRetour =
      toNumber(contrat.principalAutorise) +
      toNumber(contrat.margeFixe) +
      Number(
        ((toNumber(contrat.principalAutorise) * toNumber(contrat.pourcentageProfit)) / 100).toFixed(2)
      );
    const totalDejaRetourne = (contrat.retours || []).reduce(
      (sum, entry) => sum + toNumber(entry.montantTotal),
      0
    );
    if (totalDejaRetourne + montantDistribution > plafondRetour + 0.001) {
      throw errorHandler(
        400,
        `La distribution depasse le plafond contractuel. Reste autorise: ${Math.max(
          0,
          plafondRetour - totalDejaRetourne
        ).toFixed(2)}`
      );
    }

    if (req.body.mouvementCompteId) {
      const mouvement = await MouvementCompte.findByPk(req.body.mouvementCompteId);
      if (!mouvement) {
        throw errorHandler(404, "Mouvement bancaire introuvable");
      }
    }

    const retour = await RetourFinancement.create({
      contratFinancementId: contrat.id,
      mouvementCompteId: req.body.mouvementCompteId || null,
      dateRetour: req.body.dateRetour || new Date(),
      montantPrincipal: 0,
      montantMarge: montantDistribution,
      montantTotal: montantDistribution,
      notes: toOptionalText(req.body.notes) || `Distribution de profit vente ${vente.numeroVente}`,
    });

    await vente.update({
      distributionInvestisseur: Number(
        (toNumber(vente.distributionInvestisseur || 0) + montantDistribution).toFixed(2)
      ),
      contratFinancementId: contrat.id,
    });

    res.status(201).json({
      message: "Distribution de profit enregistree",
      vente: await Vente.findByPk(vente.id),
      retour,
    });
  } catch (error) {
    next(error);
  }
};

export const getFinancingContracts = async (req, res, next) => {
  try {
    const contracts = await ContratFinancement.findAll({
      include: [
        { model: Investisseur, as: "investisseur", attributes: ["id", "nom", "statut"] },
        includeSite,
        { model: RetourFinancement, as: "retours", attributes: ["id", "dateRetour", "montantTotal"] },
      ],
      order: [["dateDebut", "DESC"]],
    });

    res.status(200).json({
      total: contracts.length,
      contracts: contracts.map(serializeContract),
    });
  } catch (error) {
    next(error);
  }
};

export const createFinancingContract = async (req, res, next) => {
  try {
    const principalAutorise = ensureNumberInput(req.body.principalAutorise, "Le principal", {
      min: 0,
    });
    const investisseurId = req.body.investisseurId || null;
    if (investisseurId) {
      const investisseur = await Investisseur.findByPk(investisseurId);
      if (!investisseur) throw errorHandler(404, "Investisseur introuvable");
      if (investisseur.statut !== "actif") {
        throw errorHandler(400, "Le contrat doit viser un investisseur actif");
      }
    }
    const siteId = req.body.siteId || null;
    if (siteId) {
      await requireActiveSite(siteId);
    }

    const contract = await ContratFinancement.create({
      numeroContrat: toOptionalText(req.body.numeroContrat) || buildReference("CTR"),
      typeSource: req.body.typeSource || (investisseurId ? "investisseur" : "fonds_propres"),
      typeContrat: req.body.typeContrat || "murabaha",
      dateDebut: req.body.dateDebut || new Date(),
      dateFin: req.body.dateFin || null,
      principalAutorise,
      margeFixe: ensureOptionalNumberInput(req.body.margeFixe, "La marge fixe", { min: 0 }) ?? 0,
      pourcentageProfit:
        ensureOptionalNumberInput(req.body.pourcentageProfit, "Le pourcentage de profit", {
          min: 0,
        }) ?? 0,
      statut: req.body.statut || "actif",
      notes: toOptionalText(req.body.notes),
      investisseurId,
      siteId,
    });

    const withInclude = await ContratFinancement.findByPk(contract.id, {
      include: [
        { model: Investisseur, as: "investisseur", attributes: ["id", "nom", "statut"] },
        includeSite,
        { model: RetourFinancement, as: "retours", attributes: ["id", "dateRetour", "montantTotal"] },
      ],
    });

    res.status(201).json({
      message: "Contrat de financement cree avec succes",
      contract: serializeContract(withInclude),
    });
  } catch (error) {
    next(error);
  }
};

export const getFinancingReturns = async (req, res, next) => {
  try {
    const returns = await RetourFinancement.findAll({
      include: [
        {
          model: ContratFinancement,
          as: "contrat",
          attributes: ["id", "numeroContrat", "typeContrat", "principalAutorise", "margeFixe", "pourcentageProfit"],
          include: [
            { model: Investisseur, as: "investisseur", attributes: ["id", "nom"] },
            { model: Site, as: "site", attributes: ["id", "nom"] },
          ],
        },
        {
          model: MouvementCompte,
          as: "mouvementCompte",
          attributes: ["id", "type", "montant", "dateOperation", "description"],
        },
      ],
      order: [["dateRetour", "DESC"]],
    });

    res.status(200).json({
      total: returns.length,
      returns: returns.map(serializeReturn),
    });
  } catch (error) {
    next(error);
  }
};

export const createFinancingReturn = async (req, res, next) => {
  try {
    const contract = await ContratFinancement.findByPk(req.body.contratFinancementId, {
      include: [{ model: RetourFinancement, as: "retours", attributes: ["id", "montantTotal"] }],
    });
    if (!contract) throw errorHandler(404, "Contrat introuvable");

    let mouvementCompteId = req.body.mouvementCompteId || null;
    if (mouvementCompteId) {
      const mouvement = await MouvementCompte.findByPk(mouvementCompteId);
      if (!mouvement) throw errorHandler(404, "Mouvement bancaire introuvable");
    }

    const montantPrincipal =
      ensureOptionalNumberInput(req.body.montantPrincipal, "Le montant principal", { min: 0 }) ?? 0;
    const montantMarge =
      ensureOptionalNumberInput(req.body.montantMarge, "Le montant de marge", { min: 0 }) ?? 0;
    const montantTotal = Number((montantPrincipal + montantMarge).toFixed(2));
    if (montantTotal <= 0) {
      throw errorHandler(400, "Le montant de retour doit etre strictement positif");
    }

    const plafondRetour =
      toNumber(contract.principalAutorise) +
      toNumber(contract.margeFixe) +
      Number(
        ((toNumber(contract.principalAutorise) * toNumber(contract.pourcentageProfit)) / 100).toFixed(2)
      );
    const totalDejaRetourne = (contract.retours || []).reduce(
      (sum, entry) => sum + toNumber(entry.montantTotal),
      0
    );

    if (totalDejaRetourne + montantTotal > plafondRetour + 0.001) {
      throw errorHandler(
        400,
        `Le retour depasse le plafond contractuel. Reste autorise: ${Math.max(
          0,
          plafondRetour - totalDejaRetourne
        ).toFixed(2)}`
      );
    }

    const retour = await RetourFinancement.create({
      contratFinancementId: contract.id,
      mouvementCompteId,
      dateRetour: req.body.dateRetour || new Date(),
      montantPrincipal,
      montantMarge,
      montantTotal,
      notes: toOptionalText(req.body.notes),
    });

    const withInclude = await RetourFinancement.findByPk(retour.id, {
      include: [
        {
          model: ContratFinancement,
          as: "contrat",
          attributes: ["id", "numeroContrat", "typeContrat", "principalAutorise", "margeFixe", "pourcentageProfit"],
          include: [
            { model: Investisseur, as: "investisseur", attributes: ["id", "nom"] },
            { model: Site, as: "site", attributes: ["id", "nom"] },
          ],
        },
        {
          model: MouvementCompte,
          as: "mouvementCompte",
          attributes: ["id", "type", "montant", "dateOperation", "description"],
        },
      ],
    });

    res.status(201).json({
      message: "Retour de financement enregistre avec succes",
      retour: serializeReturn(withInclude),
    });
  } catch (error) {
    next(error);
  }
};
