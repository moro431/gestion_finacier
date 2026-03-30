import { Op } from "sequelize";
import { sequelize } from "../models/index.model.new.js";
import { errorHandler } from "../../utils/error.js";
import StockMatiere from "../models/StockMatiere.model.js";
import StockEquipement from "../models/StockEquipement.model.js";
import StockFourniture from "../models/StockFourniture.model.js";
import StockMovement from "../models/StockMovement.model.js";
import StockLot from "../models/StockLot.model.js";
import StockTransfer from "../models/StockTransfer.model.js";
import StockLocation from "../models/StockLocation.model.js";
import Site from "../models/Site.model.js";
import InventoryCount from "../models/InventoryCount.model.js";
import InventoryAdjustment from "../models/InventoryAdjustment.model.js";
import StockFournisseur from "../models/StockFournisseur.model.js";
import {
  ensureNumberInput,
  ensureOptionalNumberInput,
} from "../utils/numberValidation.js";

const ITEM_MODELS = {
  matiere: StockMatiere,
  equipement: StockEquipement,
  fourniture: StockFourniture,
};

const ITEM_SITE_FIELDS = {
  matiere: "siteExtraction",
  equipement: "siteAffectation",
  fourniture: "siteStockage",
};

const ITEM_VALUE_FIELDS = {
  matiere: "prixUnitaireEstime",
  equipement: "valeurActuelle",
  fourniture: "prixUnitaireEstime",
};

const parseNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toOptionalText = (value) => {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
};

const addDays = (date, days) => {
  const base = new Date(date);
  base.setDate(base.getDate() + days);
  return base;
};

const buildReference = (prefix) =>
  `${prefix}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Date.now()
    .toString()
    .slice(-6)}`;

const getDateDifferenceInDays = (start, end = new Date()) => {
  const diff = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

const getResponsibleName = (req, explicitName) =>
  toOptionalText(explicitName) || req.user?.username || "Administrateur";

const requireNonNegativeNumber = (value, label, defaultValue = 0) =>
  ensureNumberInput(value, label, { min: 0, defaultValue });

const requirePositiveNumber = (value, label) =>
  ensureNumberInput(value, label, { min: Number.EPSILON });

const isLowStock = (stockActuel, stockMinimum) =>
  parseNumber(stockActuel) <= parseNumber(stockMinimum);

const computeMaintenanceStatus = (equipement) => {
  const hoursUsed = parseNumber(equipement.heuresDepuisMaintenance);
  const hourLimit = parseNumber(equipement.maintenanceIntervalHeures, 500);
  const dayLimit = parseNumber(equipement.maintenanceIntervalJours, 180);
  const referenceDate =
    equipement.derniereMaintenanceAt ||
    equipement.dateAcquisition ||
    equipement.createdAt ||
    new Date();
  const daysSinceReference = getDateDifferenceInDays(referenceDate);
  const hoursDue = hoursUsed >= hourLimit;
  const daysDue = daysSinceReference >= dayLimit;

  return {
    hoursUsed,
    hourLimit,
    daysSinceReference,
    dayLimit,
    isMaintenanceDue: hoursDue || daysDue,
    remainingHours: Math.max(0, hourLimit - hoursUsed),
    remainingDays: Math.max(0, dayLimit - daysSinceReference),
  };
};

const normalizeMatiere = (record) => {
  const item = record.toJSON();
  return {
    ...item,
    stockActuel: parseNumber(item.stockActuel),
    stockMinimum: parseNumber(item.stockMinimum),
    prixUnitaireEstime: parseNumber(item.prixUnitaireEstime),
    valeurStock: parseNumber(item.stockActuel) * parseNumber(item.prixUnitaireEstime),
    isLowStock: isLowStock(item.stockActuel, item.stockMinimum),
  };
};

const normalizeFourniture = (record) => {
  const item = record.toJSON();
  return {
    ...item,
    stockActuel: parseNumber(item.stockActuel),
    stockMinimum: parseNumber(item.stockMinimum),
    prixUnitaireEstime: parseNumber(item.prixUnitaireEstime),
    valeurStock: parseNumber(item.stockActuel) * parseNumber(item.prixUnitaireEstime),
    isLowStock: isLowStock(item.stockActuel, item.stockMinimum),
  };
};

const normalizeEquipement = (record) => {
  const item = record.toJSON();
  return {
    ...item,
    valeurAcquisition: parseNumber(item.valeurAcquisition),
    valeurActuelle: parseNumber(item.valeurActuelle),
    heuresUtilisation: parseNumber(item.heuresUtilisation),
    heuresDepuisMaintenance: parseNumber(item.heuresDepuisMaintenance),
    maintenance: computeMaintenanceStatus(item),
  };
};

const normalizeMovement = (movement, itemLabelMap = null) => {
  const item = movement.toJSON ? movement.toJSON() : movement;
  const lookupKey = `${item.itemType}:${item.itemId}`;
  return {
    ...item,
    quantite: parseNumber(item.quantite),
    valeurUnitaire:
      item.valeurUnitaire === null || item.valeurUnitaire === undefined
        ? null
        : parseNumber(item.valeurUnitaire),
    valeurTotale:
      item.valeurTotale === null || item.valeurTotale === undefined
        ? null
        : parseNumber(item.valeurTotale),
    itemLabel: itemLabelMap?.get(lookupKey) || null,
  };
};

const normalizeTransfer = (transfer) => {
  const item = transfer.toJSON ? transfer.toJSON() : transfer;
  return {
    ...item,
    quantite: parseNumber(item.quantite),
    transportCost:
      item.transportCost === null || item.transportCost === undefined
        ? null
        : parseNumber(item.transportCost),
  };
};

const getItemModel = (itemType) => ITEM_MODELS[itemType];

const getItemValueField = (itemType) => ITEM_VALUE_FIELDS[itemType];

const resolveItem = async (itemType, itemId, transaction) => {
  const model = getItemModel(itemType);
  if (!model) {
    throw errorHandler(400, "Type d'élément invalide");
  }

  const item = await model.findByPk(itemId, { transaction });
  if (!item) {
    throw errorHandler(404, "Élément de stock introuvable");
  }

  return item;
};

const getDefaultSiteForItem = (itemType, item) => {
  const siteField = ITEM_SITE_FIELDS[itemType];
  return siteField ? item[siteField] || null : null;
};

const ensurePositiveQuantity = (value, label = "La quantité") =>
  requirePositiveNumber(value, label);

const normalizeSupplierLink = async (fournisseurId, transaction) => {
  if (!fournisseurId) return null;
  const fournisseur = await StockFournisseur.findByPk(fournisseurId, { transaction });
  if (!fournisseur) {
    throw errorHandler(404, "Fournisseur introuvable");
  }
  return fournisseur;
};

const ensureUniqueOwnedTextValue = async (
  model,
  field,
  value,
  message,
  { excludeId = null, transaction = null } = {}
) => {
  const normalizedValue = toOptionalText(value);
  if (!normalizedValue) {
    return null;
  }

  const where = { [field]: normalizedValue };
  if (excludeId) {
    where.id = { [Op.ne]: excludeId };
  }

  const existing = await model.findOne({ where, transaction });
  if (existing) {
    throw errorHandler(409, message);
  }

  return normalizedValue;
};

const requiresFinancialLink = (typeMouvement, motif) => {
  if (String(typeMouvement).toUpperCase() !== "IN") return false;
  const normalized = String(motif || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  return normalized.includes("achat") || normalized.includes("reception");
};

const enrichMovements = async (movements) => {
  const normalized = movements.map((movement) => (movement.toJSON ? movement.toJSON() : movement));
  const idsByType = {
    matiere: new Set(),
    equipement: new Set(),
    fourniture: new Set(),
  };

  normalized.forEach((movement) => {
    if (idsByType[movement.itemType]) {
      idsByType[movement.itemType].add(movement.itemId);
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

  const labelMap = new Map();

  matieres.forEach((item) => labelMap.set(`matiere:${item.id}`, item.nom));
  equipements.forEach((item) => labelMap.set(`equipement:${item.id}`, item.nom));
  fournitures.forEach((item) => labelMap.set(`fourniture:${item.id}`, item.nom));

  return normalized.map((movement) => normalizeMovement(movement, labelMap));
};

const performSupplyConsumptions = async ({
  consommations = [],
  site,
  responsable,
  motif,
  transaction,
}) => {
  const entries = Array.isArray(consommations) ? consommations : [];

  for (const entry of entries) {
    const quantity = ensurePositiveQuantity(entry.quantite, "La quantité de fourniture");
    await applyStockMovement({
      itemType: "fourniture",
      itemId: entry.fournitureId,
      typeMouvement: "OUT",
      quantite: quantity,
      dateMouvement: entry.dateMouvement || new Date(),
      motif: entry.motif || motif,
      site,
      responsable,
      fournisseurId: entry.fournisseurId || null,
      valeurUnitaire: entry.valeurUnitaire,
      details: {
        workflow: "consommation_associee",
        notes: toOptionalText(entry.notes),
      },
      transaction,
    });
  }
};

const applyStockMovement = async ({
  itemType,
  itemId,
  typeMouvement,
  quantite,
  dateMouvement,
  motif,
  site,
  responsable,
  linkedFinancialId = null,
  fournisseurId = null,
  valeurUnitaire = null,
  valeurTotale = null,
  details = null,
  transaction,
}) => {
  const normalizedType = String(typeMouvement).toUpperCase();
  if (!["IN", "OUT"].includes(normalizedType)) {
    throw errorHandler(400, "Type de mouvement invalide");
  }

  const quantity = ensurePositiveQuantity(quantite);
  const movementReason = toOptionalText(motif);
  if (!movementReason) {
    throw errorHandler(400, "Le motif du mouvement est requis");
  }

  if (requiresFinancialLink(normalizedType, movementReason) && !linkedFinancialId) {
    throw errorHandler(
      400,
      "Une référence financière est requise pour un mouvement d'achat entrant"
    );
  }

  const item = await resolveItem(itemType, itemId, transaction);
  const fournisseur = await normalizeSupplierLink(fournisseurId, transaction);
  const defaultSite = getDefaultSiteForItem(itemType, item);
  const unitValueField = getItemValueField(itemType);
  const resolvedUnitValue =
    valeurUnitaire === null || valeurUnitaire === undefined
      ? parseNumber(item[unitValueField], 0)
      : ensureOptionalNumberInput(valeurUnitaire, "La valeur unitaire", { min: 0 }) ?? 0;
  const resolvedTotalValue =
    valeurTotale === null || valeurTotale === undefined
      ? Number((resolvedUnitValue * quantity).toFixed(2))
      : ensureOptionalNumberInput(valeurTotale, "La valeur totale", { min: 0 }) ?? 0;

  const updatePayload = {};

  if (itemType === "matiere" || itemType === "fourniture") {
    const currentStock = parseNumber(item.stockActuel);
    const nextStock =
      normalizedType === "IN" ? currentStock + quantity : currentStock - quantity;

    if (nextStock < 0) {
      throw errorHandler(
        400,
        `Stock insuffisant pour ${item.nom}. Quantité disponible: ${currentStock}`
      );
    }

    updatePayload.stockActuel = Number(nextStock.toFixed(3));
  }

  if (itemType === "equipement" && details?.statutResultant) {
    updatePayload.statut = details.statutResultant;
  }

  if (itemType === "matiere" && details?.qualite) {
    updatePayload.qualite = toOptionalText(details.qualite);
  }

  if (Object.keys(updatePayload).length > 0) {
    await item.update(updatePayload, { transaction });
  }

  const movement = await StockMovement.create(
    {
      itemType,
      itemId,
      typeMouvement: normalizedType,
      quantite: quantity,
      dateMouvement: dateMouvement || new Date(),
      motif: movementReason,
      site: toOptionalText(site) || defaultSite,
      responsable: toOptionalText(responsable),
      linkedFinancialId,
      fournisseurId: fournisseur?.id || null,
      valeurUnitaire: resolvedUnitValue,
      valeurTotale: resolvedTotalValue,
      details,
    },
    { transaction }
  );

  return { item, movement };
};

export const getStockOverview = async (req, res, next) => {
  try {
    const [matieresRaw, equipementsRaw, fournituresRaw, fournisseursRaw, mouvementsRaw] =
      await Promise.all([
        StockMatiere.findAll({ order: [["nom", "ASC"]] }),
        StockEquipement.findAll({ order: [["nom", "ASC"]] }),
        StockFourniture.findAll({ order: [["nom", "ASC"]] }),
        StockFournisseur.findAll({ order: [["nom", "ASC"]] }),
        StockMovement.findAll({
          include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
          order: [["dateMouvement", "DESC"]],
          limit: 50,
        }),
      ]);

    const matieres = matieresRaw.map(normalizeMatiere);
    const equipements = equipementsRaw.map(normalizeEquipement);
    const fournitures = fournituresRaw.map(normalizeFourniture);
    const mouvements = await enrichMovements(mouvementsRaw);

    const inventoryValue =
      matieres.reduce((sum, item) => sum + item.valeurStock, 0) +
      fournitures.reduce((sum, item) => sum + item.valeurStock, 0) +
      equipements.reduce((sum, item) => sum + item.valeurActuelle, 0);

    const lowStockItems = [...matieres, ...fournitures].filter((item) => item.isLowStock);
    const maintenanceDue = equipements.filter((item) => item.maintenance.isMaintenanceDue);

    const usageByTypeMap = equipements.reduce((acc, item) => {
      if (!acc[item.type]) {
        acc[item.type] = { type: item.type, totalHours: 0, count: 0, inMaintenance: 0 };
      }
      acc[item.type].totalHours += item.heuresUtilisation;
      acc[item.type].count += 1;
      if (item.statut === "maintenance") {
        acc[item.type].inMaintenance += 1;
      }
      return acc;
    }, {});

    const equipmentUsage = Object.values(usageByTypeMap).map((entry) => ({
      type: entry.type,
      averageHours: entry.count ? Number((entry.totalHours / entry.count).toFixed(1)) : 0,
      count: entry.count,
      inMaintenance: entry.inMaintenance,
    }));

    const fournitureMap = new Map(fournitures.map((item) => [item.id, item]));
    const consumptionTrendMap = new Map();

    mouvements
      .filter((movement) => movement.itemType === "fourniture" && movement.typeMouvement === "OUT")
      .forEach((movement) => {
        const fourniture = fournitureMap.get(movement.itemId);
        const category = fourniture?.categorie || "autre";
        const date = new Date(movement.dateMouvement);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        const mapKey = `${monthKey}:${category}`;
        const current = consumptionTrendMap.get(mapKey) || {
          month: monthKey,
          category,
          quantite: 0,
          valeur: 0,
        };

        current.quantite += movement.quantite;
        current.valeur += movement.valeurTotale || 0;
        consumptionTrendMap.set(mapKey, current);
      });

    const sitePerformanceMap = new Map();

    mouvements.forEach((movement) => {
      const siteName = movement.site || "Site non renseigné";
      const current = sitePerformanceMap.get(siteName) || {
        site: siteName,
        extractionVolume: 0,
        ventesVolume: 0,
        couts: 0,
        valeurMouvements: 0,
      };

      if (
        movement.itemType === "matiere" &&
        movement.typeMouvement === "IN" &&
        String(movement.motif || "").toLowerCase().includes("extraction")
      ) {
        current.extractionVolume += movement.quantite;
      }

      if (
        movement.itemType === "matiere" &&
        movement.typeMouvement === "OUT" &&
        String(movement.motif || "").toLowerCase().includes("vente")
      ) {
        current.ventesVolume += movement.quantite;
      }

      if (movement.itemType !== "matiere" && movement.typeMouvement === "OUT") {
        current.couts += movement.valeurTotale || 0;
      }

      current.valeurMouvements += movement.valeurTotale || 0;
      sitePerformanceMap.set(siteName, current);
    });

    res.status(200).json({
      metrics: {
        inventoryValue: Number(inventoryValue.toFixed(2)),
        matieresCount: matieres.length,
        equipementsCount: equipements.length,
        fournituresCount: fournitures.length,
        fournisseursCount: fournisseursRaw.length,
        lowStockCount: lowStockItems.length,
        maintenanceDueCount: maintenanceDue.length,
      },
      // ----------------------------------------
      // Nouveau: endpoints enterprise-level
      // ----------------------------------------
    });
  } catch (error) {
    next(error);
  }
};

export const getStockTransfers = async (req, res, next) => {
  try {
    const { stockLotId, siteId, locationId, statut } = req.query;
    const where = {};

    if (stockLotId) where.stockLotId = stockLotId;
    if (siteId) where.siteId = siteId;
    if (statut) where.statut = statut;
    if (locationId) {
      where[Op.or] = [{ sourceLocationId: locationId }, { destinationLocationId: locationId }];
    }

    const transfers = await StockTransfer.findAll({
      where,
      include: [
        {
          model: StockLot,
          as: "stockLot",
          attributes: ["id", "code", "itemType", "itemId", "quantiteDisponible", "uniteMesure"],
        },
        {
          model: StockLocation,
          as: "sourceLocation",
          attributes: ["id", "code", "nom", "type", "responsable", "siteId"],
        },
        {
          model: StockLocation,
          as: "destinationLocation",
          attributes: ["id", "code", "nom", "type", "responsable", "siteId"],
        },
      ],
      order: [["dateTransfert", "DESC"]],
    });

    res.status(200).json({
      total: transfers.length,
      transfers: transfers.map(normalizeTransfer),
    });
  } catch (error) {
    next(error);
  }
};

export const transferStockLot = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const lotId = req.params.id;
    const targetLocationId = req.body.locationId;
    const dateTransfert = req.body.dateTransfert || new Date();
    const transportCost =
      ensureOptionalNumberInput(req.body.transportCost, "Le cout de transport", { min: 0 }) ?? 0;

    const lot = await StockLot.findByPk(lotId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!lot) throw errorHandler(404, "Lot introuvable");
    if (lot.statut === "bloque") {
      throw errorHandler(400, "Le lot est bloque et ne peut pas etre transfere");
    }

    const sourceLocation = await StockLocation.findByPk(lot.locationId, { transaction });
    const destinationLocation = await StockLocation.findByPk(targetLocationId, { transaction });
    if (!destinationLocation) throw errorHandler(404, "Emplacement destination introuvable");
    if (destinationLocation.statut !== "actif") {
      throw errorHandler(400, "L'emplacement destination doit etre actif");
    }
    if (destinationLocation.id === lot.locationId) {
      throw errorHandler(400, "La destination doit etre differente de l'emplacement actuel");
    }

    const quantite = parseNumber(lot.quantiteDisponible);
    if (quantite <= 0) {
      throw errorHandler(400, "Le lot ne contient plus de quantite transferable");
    }

    const valeurTotale = Number((quantite * parseNumber(lot.coutUnitaire)).toFixed(2));
    const responsable = getResponsibleName(req, req.body.responsable);
    const validatedBy = toOptionalText(req.body.validatedBy) || req.user?.username || responsable;
    const previousLocationId = lot.locationId;

    const transfer = await StockTransfer.create(
      {
        reference: toOptionalText(req.body.reference) || buildReference("TRS"),
        dateTransfert,
        quantite,
        uniteMesure: lot.uniteMesure,
        transportCost,
        transporteur: toOptionalText(req.body.transporteur),
        responsable,
        validatedBy,
        statut: req.body.statut || "valide",
        notes: toOptionalText(req.body.notes),
        stockLotId: lot.id,
        sourceLocationId: previousLocationId,
        destinationLocationId: destinationLocation.id,
        siteId: sourceLocation?.siteId || destinationLocation.siteId || null,
      },
      { transaction }
    );

    await lot.update({ locationId: destinationLocation.id }, { transaction });

    await StockMovement.create(
      {
        itemType: lot.itemType,
        itemId: lot.itemId,
        typeMouvement: "OUT",
        quantite,
        dateMouvement: dateTransfert,
        motif: "Transfert de lot",
        nature: "transfert",
        site: null,
        siteId: sourceLocation?.siteId || null,
        locationId: previousLocationId,
        responsable,
        stockLotId: lot.id,
        productionBatchId: lot.productionBatchId,
        valeurUnitaire: parseNumber(lot.coutUnitaire),
        valeurTotale,
        details: {
          transferId: transfer.id,
          transferReference: transfer.reference,
          sourceLocationId: previousLocationId,
          destinationLocationId: destinationLocation.id,
          transportCost,
          transporteur: toOptionalText(req.body.transporteur),
          validatedBy,
        },
      },
      { transaction }
    );

    await StockMovement.create(
      {
        itemType: lot.itemType,
        itemId: lot.itemId,
        typeMouvement: "IN",
        quantite,
        dateMouvement: dateTransfert,
        motif: "Transfert de lot",
        nature: "transfert",
        site: null,
        siteId: destinationLocation.siteId || null,
        locationId: destinationLocation.id,
        responsable,
        stockLotId: lot.id,
        productionBatchId: lot.productionBatchId,
        valeurUnitaire: parseNumber(lot.coutUnitaire),
        valeurTotale,
        details: {
          transferId: transfer.id,
          transferReference: transfer.reference,
          sourceLocationId: previousLocationId,
          destinationLocationId: destinationLocation.id,
          transportCost,
          transporteur: toOptionalText(req.body.transporteur),
          validatedBy,
        },
      },
      { transaction }
    );

    await transaction.commit();

    const savedTransfer = await StockTransfer.findByPk(transfer.id, {
      include: [
        {
          model: StockLot,
          as: "stockLot",
          attributes: ["id", "code", "itemType", "itemId", "quantiteDisponible", "uniteMesure"],
        },
        {
          model: StockLocation,
          as: "sourceLocation",
          attributes: ["id", "code", "nom", "type", "responsable", "siteId"],
        },
        {
          model: StockLocation,
          as: "destinationLocation",
          attributes: ["id", "code", "nom", "type", "responsable", "siteId"],
        },
      ],
    });

    res.status(201).json({
      message: "Transfert de lot effectue avec succes",
      transfer: normalizeTransfer(savedTransfer),
      lot: { ...lot.toJSON(), locationId: destinationLocation.id },
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const createInventoryAdjustment = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { stockLotId, inventoryCountId, quantitePhysique, motif } = req.body;

    const lot = await StockLot.findByPk(stockLotId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
      include: [
        {
          model: StockLocation,
          as: "location",
          include: [{ model: Site, as: "site", attributes: ["id", "code", "nom", "statut"] }],
        },
      ],
    });
    if (!lot) throw errorHandler(404, "Lot introuvable");

    const inventoryCount = await InventoryCount.findByPk(inventoryCountId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
      include: [
        {
          model: StockLocation,
          as: "location",
          include: [{ model: Site, as: "site", attributes: ["id", "code", "nom", "statut"] }],
        },
      ],
    });
    if (!inventoryCount) throw errorHandler(404, "Inventaire introuvable");

    if (inventoryCount.statut !== "valide") {
      throw errorHandler(400, "L'inventaire doit etre valide avant de creer un ajustement");
    }

    if (lot.locationId !== inventoryCount.locationId) {
      throw errorHandler(400, "Le lot et l'inventaire doivent appartenir au meme emplacement");
    }

    const qSysteme = Number(parseNumber(lot.quantiteDisponible).toFixed(3));
    const qPhysique = ensureNumberInput(quantitePhysique, "Quantite physique", { min: 0 });
    const ecart = Number((qPhysique - qSysteme).toFixed(3));
    const newQuantiteDisponible = Number(Math.max(0, qPhysique).toFixed(3));
    const newCoutTotal = Number((newQuantiteDisponible * parseNumber(lot.coutUnitaire)).toFixed(2));

    const adjustment = await InventoryAdjustment.create({
      stockLotId: lot.id,
      inventoryCountId: inventoryCount.id,
      itemType: lot.itemType,
      itemId: lot.itemId,
      quantiteSysteme: qSysteme,
      quantitePhysique: qPhysique,
      ecart,
      motif: toOptionalText(motif) || "Ajustement inventaire",
    }, { transaction });

    await lot.update(
      {
        quantiteDisponible: newQuantiteDisponible,
        coutTotal: newCoutTotal,
      },
      { transaction }
    );

    const catalogItem = await resolveItem(lot.itemType, lot.itemId, transaction);
    if (Object.prototype.hasOwnProperty.call(catalogItem.dataValues || {}, "stockActuel")) {
      const stockActuel = parseNumber(catalogItem.stockActuel);
      const nextStock = Number((stockActuel + ecart).toFixed(3));
      if (nextStock < 0) {
        throw errorHandler(400, `Stock insuffisant pour ${catalogItem.nom}`);
      }

      await catalogItem.update({ stockActuel: nextStock }, { transaction });
    }

    await syncLotStatus(lot, transaction);

    await StockMovement.create({
      itemType: lot.itemType,
      itemId: lot.itemId,
      typeMouvement: ecart >= 0 ? "IN" : "OUT",
      quantite: Math.abs(ecart),
      dateMouvement: new Date(),
      motif: "Ajustement inventaire",
      nature: "ajustement",
      site: lot.location?.site?.nom || inventoryCount.location?.site?.nom || null,
      siteId: lot.location?.site?.id || inventoryCount.location?.site?.id || null,
      locationId: lot.locationId,
      responsable: getResponsibleName(req),
      stockLotId: lot.id,
      productionBatchId: lot.productionBatchId,
      valeurUnitaire: parseNumber(lot.coutUnitaire),
      valeurTotale: Number((Math.abs(ecart) * parseNumber(lot.coutUnitaire)).toFixed(2)),
      details: { inventoryAdjustmentId: adjustment.id, motif: toOptionalText(motif) },
    }, { transaction });

    await transaction.commit();

    res.status(201).json({
      message: "Ajustement d'inventaire enregistre avec succes",
      adjustment,
      lot: { ...lot.toJSON(), quantiteDisponible: newQuantiteDisponible },
    });
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    next(error);
  }
};



export const getStockMatieres = async (req, res, next) => {
  try {
    const { type, site, lowStock } = req.query;
    const where = {};

    if (type) where.type = type;
    if (site) where.siteExtraction = { [Op.iLike]: `%${String(site).trim()}%` };

    let matieres = (await StockMatiere.findAll({
      where,
      order: [["createdAt", "DESC"]],
    })).map(normalizeMatiere);

    if (String(lowStock) === "true") {
      matieres = matieres.filter((item) => item.isLowStock);
    }

    res.status(200).json({
      total: matieres.length,
      lowStockCount: matieres.filter((item) => item.isLowStock).length,
      matieres,
    });
  } catch (error) {
    next(error);
  }
};

export const createStockMatiere = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      nom,
      type = "minerai",
      uniteMesure = "tonnes",
      qualite,
      siteExtraction,
      stockActuel = 0,
      stockMinimum = 0,
      prixUnitaireEstime = 0,
    } = req.body;
    const stockActuelNum = requireNonNegativeNumber(stockActuel, "Le stock actuel", 0);
    const stockMinimumNum = requireNonNegativeNumber(stockMinimum, "Le stock minimum", 0);
    const prixUnitaireEstimeNum = requireNonNegativeNumber(
      prixUnitaireEstime,
      "Le prix unitaire estimé",
      0
    );

    if (!toOptionalText(nom)) {
      throw errorHandler(400, "Le nom de la matière est requis");
    }

    const normalizedNom = await ensureUniqueOwnedTextValue(
      StockMatiere,
      "nom",
      nom,
      "Une matière avec ce nom existe déjà dans votre espace.",
      { transaction }
    );

    const matiere = await StockMatiere.create(
      {
        nom: normalizedNom,
        type,
        uniteMesure: toOptionalText(uniteMesure) || "tonnes",
        qualite: toOptionalText(qualite),
        siteExtraction: toOptionalText(siteExtraction),
        stockActuel: stockActuelNum,
        stockMinimum: stockMinimumNum,
        prixUnitaireEstime: prixUnitaireEstimeNum,
      },
      { transaction }
    );

    if (stockActuelNum > 0) {
      await StockMovement.create(
        {
          itemType: "matiere",
          itemId: matiere.id,
          typeMouvement: "IN",
          quantite: stockActuelNum,
          dateMouvement: new Date(),
          motif: "Stock initial",
          site: toOptionalText(siteExtraction),
          responsable: getResponsibleName(req),
          valeurUnitaire: prixUnitaireEstimeNum,
          valeurTotale: Number(
            (stockActuelNum * prixUnitaireEstimeNum).toFixed(2)
          ),
          details: { workflow: "initialisation" },
        },
        { transaction }
      );
    }

    await transaction.commit();

    res.status(201).json({
      message: "Matière de stock créée avec succès",
      matiere: normalizeMatiere(matiere),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockMatiereById = async (req, res, next) => {
  try {
    const matiere = await StockMatiere.findByPk(req.params.id);
    if (!matiere) {
      return next(errorHandler(404, "Matière de stock introuvable"));
    }

    const movements = await StockMovement.findAll({
      where: { itemType: "matiere", itemId: matiere.id },
      include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
      order: [["dateMouvement", "DESC"]],
    });

    res.status(200).json({
      matiere: normalizeMatiere(matiere),
      movements: await enrichMovements(movements),
    });
  } catch (error) {
    next(error);
  }
};

export const updateStockMatiere = async (req, res, next) => {
  try {
    const matiere = await StockMatiere.findByPk(req.params.id);
    if (!matiere) {
      return next(errorHandler(404, "Matière de stock introuvable"));
    }

    const payload = {};
    const textFields = ["nom", "type", "uniteMesure", "qualite", "siteExtraction"];

    textFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = toOptionalText(req.body[field]) || req.body[field];
      }
    });

    if (req.body.stockMinimum !== undefined) {
      payload.stockMinimum = requireNonNegativeNumber(
        req.body.stockMinimum,
        "Le stock minimum"
      );
    }

    if (req.body.prixUnitaireEstime !== undefined) {
      payload.prixUnitaireEstime = requireNonNegativeNumber(
        req.body.prixUnitaireEstime,
        "Le prix unitaire estimé"
      );
    }

    if (req.body.nom !== undefined) {
      payload.nom = await ensureUniqueOwnedTextValue(
        StockMatiere,
        "nom",
        req.body.nom,
        "Une matière avec ce nom existe déjà dans votre espace.",
        { excludeId: matiere.id }
      );
    }

    await matiere.update(payload);

    res.status(200).json({
      message: "Matière de stock mise à jour avec succès",
      matiere: normalizeMatiere(matiere),
    });
  } catch (error) {
    next(error);
  }
};

export const recordExtraction = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      quantite,
      qualite,
      site,
      responsable,
      equipementIds = [],
      consommations = [],
      linkedFinancialId = null,
      dateMouvement,
      valeurUnitaire,
      notes,
    } = req.body;

    const quantity = ensurePositiveQuantity(quantite);
    const matiere = await StockMatiere.findByPk(req.params.id, { transaction });
    if (!matiere) {
      throw errorHandler(404, "Matière de stock introuvable");
    }

    if (Array.isArray(equipementIds) && equipementIds.length > 0) {
      const equipements = await StockEquipement.findAll({
        where: { id: { [Op.in]: equipementIds } },
        transaction,
      });

      if (equipements.length !== equipementIds.length) {
        throw errorHandler(404, "Un ou plusieurs équipements sont introuvables");
      }

      const unavailable = equipements.find((item) => item.statut !== "actif");
      if (unavailable) {
        throw errorHandler(
          400,
          `L'équipement ${unavailable.nom} n'est pas disponible pour l'extraction`
        );
      }
    }

    await performSupplyConsumptions({
      consommations,
      site: toOptionalText(site) || matiere.siteExtraction,
      responsable: getResponsibleName(req, responsable),
      motif: "Consommation extraction",
      transaction,
    });

    await applyStockMovement({
      itemType: "matiere",
      itemId: matiere.id,
      typeMouvement: "IN",
      quantite: quantity,
      dateMouvement: dateMouvement || new Date(),
      motif: "Extraction",
      site: toOptionalText(site) || matiere.siteExtraction,
      responsable: getResponsibleName(req, responsable),
      linkedFinancialId,
      valeurUnitaire,
      details: {
        workflow: "extraction",
        qualite: toOptionalText(qualite),
        equipementIds,
        notes: toOptionalText(notes),
      },
      transaction,
    });

    if (qualite !== undefined) {
      await matiere.update({ qualite: toOptionalText(qualite) }, { transaction });
    }

    await transaction.commit();

    const updated = await StockMatiere.findByPk(matiere.id);
    res.status(200).json({
      message: "Extraction enregistrée avec succès",
      matiere: normalizeMatiere(updated),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const recordVente = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      quantite,
      site,
      responsable,
      linkedFinancialId = null,
      dateMouvement,
      valeurUnitaire,
      notes,
    } = req.body;

    const quantity = ensurePositiveQuantity(quantite);
    const matiere = await StockMatiere.findByPk(req.params.id, { transaction });
    if (!matiere) {
      throw errorHandler(404, "Matière de stock introuvable");
    }

    await applyStockMovement({
      itemType: "matiere",
      itemId: matiere.id,
      typeMouvement: "OUT",
      quantite: quantity,
      dateMouvement: dateMouvement || new Date(),
      motif: "Vente",
      site: toOptionalText(site) || matiere.siteExtraction,
      responsable: getResponsibleName(req, responsable),
      linkedFinancialId,
      valeurUnitaire,
      details: {
        workflow: "vente",
        notes: toOptionalText(notes),
      },
      transaction,
    });

    await transaction.commit();

    const updated = await StockMatiere.findByPk(matiere.id);
    res.status(200).json({
      message: "Vente enregistrée avec succès",
      matiere: normalizeMatiere(updated),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockEquipements = async (req, res, next) => {
  try {
    const { type, statut, site, maintenanceDue } = req.query;
    const where = {};

    if (type) where.type = type;
    if (statut) where.statut = statut;
    if (site) where.siteAffectation = { [Op.iLike]: `%${String(site).trim()}%` };

    let equipements = (await StockEquipement.findAll({
      where,
      order: [["createdAt", "DESC"]],
    })).map(normalizeEquipement);

    if (String(maintenanceDue) === "true") {
      equipements = equipements.filter((item) => item.maintenance.isMaintenanceDue);
    }

    res.status(200).json({
      total: equipements.length,
      maintenanceDueCount: equipements.filter((item) => item.maintenance.isMaintenanceDue).length,
      equipements,
    });
  } catch (error) {
    next(error);
  }
};

export const createStockEquipement = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      nom,
      type = "outil",
      numeroSerie,
      dateAcquisition,
      valeurAcquisition = 0,
      valeurActuelle = null,
      statut = "actif",
      siteAffectation,
      heuresUtilisation = 0,
      maintenanceIntervalHeures = 500,
      maintenanceIntervalJours = 180,
      derniereMaintenanceAt,
      notesMaintenance,
    } = req.body;
    const valeurAcquisitionNum = requireNonNegativeNumber(
      valeurAcquisition,
      "La valeur d'acquisition",
      0
    );
    const valeurActuelleNum =
      valeurActuelle === null || valeurActuelle === undefined || valeurActuelle === ""
        ? valeurAcquisitionNum
        : requireNonNegativeNumber(valeurActuelle, "La valeur actuelle");
    const heuresUtilisationNum = requireNonNegativeNumber(
      heuresUtilisation,
      "Les heures d'utilisation",
      0
    );
    const maintenanceIntervalHeuresNum = requireNonNegativeNumber(
      maintenanceIntervalHeures,
      "L'intervalle de maintenance en heures",
      500
    );
    const maintenanceIntervalJoursNum = requireNonNegativeNumber(
      maintenanceIntervalJours,
      "L'intervalle de maintenance en jours",
      180
    );

    if (!toOptionalText(nom) || !toOptionalText(numeroSerie)) {
      throw errorHandler(400, "Le nom et le numéro de série sont requis");
    }

    const equipement = await StockEquipement.create(
      {
        nom: toOptionalText(nom),
        type,
        numeroSerie: toOptionalText(numeroSerie),
        dateAcquisition: dateAcquisition || null,
        valeurAcquisition: valeurAcquisitionNum,
        valeurActuelle: valeurActuelleNum,
        statut,
        siteAffectation: toOptionalText(siteAffectation),
        heuresUtilisation: heuresUtilisationNum,
        heuresDepuisMaintenance: heuresUtilisationNum,
        maintenanceIntervalHeures: maintenanceIntervalHeuresNum,
        maintenanceIntervalJours: maintenanceIntervalJoursNum,
        derniereMaintenanceAt: derniereMaintenanceAt || null,
        prochaineMaintenancePrevueAt:
          derniereMaintenanceAt || dateAcquisition
            ? addDays(derniereMaintenanceAt || dateAcquisition, maintenanceIntervalJoursNum)
            : null,
        notesMaintenance: toOptionalText(notesMaintenance),
      },
      { transaction }
    );

    await StockMovement.create(
      {
        itemType: "equipement",
        itemId: equipement.id,
        typeMouvement: "IN",
        quantite: 1,
        dateMouvement: dateAcquisition || new Date(),
        motif: "Acquisition initiale",
        site: toOptionalText(siteAffectation),
        responsable: getResponsibleName(req),
        valeurUnitaire: valeurActuelleNum,
        valeurTotale: valeurActuelleNum,
        details: { workflow: "initialisation" },
      },
      { transaction }
    );

    await transaction.commit();

    res.status(201).json({
      message: "Équipement créé avec succès",
      equipement: normalizeEquipement(equipement),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockEquipementById = async (req, res, next) => {
  try {
    const equipement = await StockEquipement.findByPk(req.params.id);
    if (!equipement) {
      return next(errorHandler(404, "Équipement introuvable"));
    }

    const movements = await StockMovement.findAll({
      where: { itemType: "equipement", itemId: equipement.id },
      include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
      order: [["dateMouvement", "DESC"]],
    });

    res.status(200).json({
      equipement: normalizeEquipement(equipement),
      movements: await enrichMovements(movements),
    });
  } catch (error) {
    next(error);
  }
};

export const updateStockEquipement = async (req, res, next) => {
  try {
    const equipement = await StockEquipement.findByPk(req.params.id);
    if (!equipement) {
      return next(errorHandler(404, "Équipement introuvable"));
    }

    const payload = {};
    const textFields = ["nom", "numeroSerie", "siteAffectation", "notesMaintenance"];
    textFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = toOptionalText(req.body[field]);
      }
    });

    const passthroughFields = ["type", "statut", "dateAcquisition", "derniereMaintenanceAt"];
    passthroughFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = req.body[field];
      }
    });

    if (req.body.valeurAcquisition !== undefined) {
      payload.valeurAcquisition = requireNonNegativeNumber(
        req.body.valeurAcquisition,
        "La valeur d'acquisition"
      );
    }

    if (req.body.valeurActuelle !== undefined) {
      payload.valeurActuelle = requireNonNegativeNumber(
        req.body.valeurActuelle,
        "La valeur actuelle"
      );
    }

    if (req.body.maintenanceIntervalHeures !== undefined) {
      payload.maintenanceIntervalHeures = requireNonNegativeNumber(
        req.body.maintenanceIntervalHeures,
        "L'intervalle de maintenance en heures"
      );
    }

    if (req.body.maintenanceIntervalJours !== undefined) {
      payload.maintenanceIntervalJours = requireNonNegativeNumber(
        req.body.maintenanceIntervalJours,
        "L'intervalle de maintenance en jours"
      );
    }

    if (payload.derniereMaintenanceAt) {
      payload.prochaineMaintenancePrevueAt = addDays(
        payload.derniereMaintenanceAt,
        payload.maintenanceIntervalJours || equipement.maintenanceIntervalJours
      );
    }

    await equipement.update(payload);

    res.status(200).json({
      message: "Équipement mis à jour avec succès",
      equipement: normalizeEquipement(equipement),
    });
  } catch (error) {
    next(error);
  }
};

export const recordMaintenance = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      action = "start",
      site,
      responsable,
      linkedFinancialId = null,
      consommations = [],
      dateMouvement,
      valeurUnitaire = null,
      valeurActuelle = null,
      notes,
    } = req.body;

    const equipement = await StockEquipement.findByPk(req.params.id, { transaction });
    if (!equipement) {
      throw errorHandler(404, "Équipement introuvable");
    }

    const resolvedSite = toOptionalText(site) || equipement.siteAffectation;
    const resolvedResponsible = getResponsibleName(req, responsable);

    if (action === "start") {
      await performSupplyConsumptions({
        consommations,
        site: resolvedSite,
        responsable: resolvedResponsible,
        motif: "Consommation maintenance",
        transaction,
      });

      await equipement.update(
        {
          statut: "maintenance",
          notesMaintenance: toOptionalText(notes) || equipement.notesMaintenance,
        },
        { transaction }
      );

      await applyStockMovement({
        itemType: "equipement",
        itemId: equipement.id,
        typeMouvement: "OUT",
        quantite: 1,
        dateMouvement: dateMouvement || new Date(),
        motif: "Maintenance",
        site: resolvedSite,
        responsable: resolvedResponsible,
        linkedFinancialId,
        valeurUnitaire,
        details: {
          workflow: "maintenance_start",
          statutResultant: "maintenance",
          notes: toOptionalText(notes),
        },
        transaction,
      });
    } else if (action === "complete") {
      const maintenanceDate = dateMouvement || new Date();
      await equipement.update(
        {
          statut: "actif",
          heuresDepuisMaintenance: 0,
          derniereMaintenanceAt: maintenanceDate,
          prochaineMaintenancePrevueAt: addDays(
            maintenanceDate,
            parseNumber(equipement.maintenanceIntervalJours, 180)
          ),
          valeurActuelle:
            valeurActuelle === null || valeurActuelle === undefined
              ? equipement.valeurActuelle
              : requireNonNegativeNumber(valeurActuelle, "La valeur actuelle"),
          notesMaintenance: toOptionalText(notes) || equipement.notesMaintenance,
        },
        { transaction }
      );

      await applyStockMovement({
        itemType: "equipement",
        itemId: equipement.id,
        typeMouvement: "IN",
        quantite: 1,
        dateMouvement: maintenanceDate,
        motif: "Retour maintenance",
        site: resolvedSite,
        responsable: resolvedResponsible,
        linkedFinancialId,
        valeurUnitaire,
        details: {
          workflow: "maintenance_complete",
          statutResultant: "actif",
          notes: toOptionalText(notes),
        },
        transaction,
      });
    } else {
      throw errorHandler(400, "Action de maintenance invalide");
    }

    await transaction.commit();

    const updated = await StockEquipement.findByPk(equipement.id);
    res.status(200).json({
      message:
        action === "start"
          ? "Maintenance planifiée avec succès"
          : "Maintenance clôturée avec succès",
      equipement: normalizeEquipement(updated),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const recordUtilisation = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { heuresUtilisation, site, responsable, notes } = req.body;
    const additionalHours = ensurePositiveQuantity(
      heuresUtilisation,
      "Le nombre d'heures d'utilisation"
    );

    const equipement = await StockEquipement.findByPk(req.params.id, { transaction });
    if (!equipement) {
      throw errorHandler(404, "Équipement introuvable");
    }

    if (equipement.statut !== "actif") {
      throw errorHandler(
        400,
        "Seuls les équipements actifs peuvent enregistrer des heures d'utilisation"
      );
    }

    await equipement.update(
      {
        heuresUtilisation: parseNumber(equipement.heuresUtilisation) + additionalHours,
        heuresDepuisMaintenance:
          parseNumber(equipement.heuresDepuisMaintenance) + additionalHours,
      },
      { transaction }
    );

    await applyStockMovement({
      itemType: "equipement",
      itemId: equipement.id,
      typeMouvement: "OUT",
      quantite: additionalHours,
      dateMouvement: new Date(),
      motif: "Utilisation",
      site: toOptionalText(site) || equipement.siteAffectation,
      responsable: getResponsibleName(req, responsable),
      valeurUnitaire: 0,
      valeurTotale: 0,
      details: {
        workflow: "utilisation",
        unit: "heure",
        notes: toOptionalText(notes),
      },
      transaction,
    });

    await transaction.commit();

    const updated = await StockEquipement.findByPk(equipement.id);
    res.status(200).json({
      message: "Utilisation enregistrée avec succès",
      equipement: normalizeEquipement(updated),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockFournitures = async (req, res, next) => {
  try {
    const { categorie, site, lowStock } = req.query;
    const where = {};

    if (categorie) where.categorie = categorie;
    if (site) where.siteStockage = { [Op.iLike]: `%${String(site).trim()}%` };

    let fournitures = (
      await StockFourniture.findAll({
        where,
        include: [
          {
            model: StockFournisseur,
            as: "fournisseurPrincipalDetails",
            attributes: ["id", "nom", "contact", "specialite", "termesPaiement"],
          },
        ],
        order: [["createdAt", "DESC"]],
      })
    ).map(normalizeFourniture);

    if (String(lowStock) === "true") {
      fournitures = fournitures.filter((item) => item.isLowStock);
    }

    res.status(200).json({
      total: fournitures.length,
      lowStockCount: fournitures.filter((item) => item.isLowStock).length,
      fournitures,
    });
  } catch (error) {
    next(error);
  }
};

export const createStockFourniture = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      nom,
      categorie = "consommables",
      uniteMesure = "unite",
      stockActuel = 0,
      stockMinimum = 0,
      prixUnitaireEstime = 0,
      fournisseurPrincipalId = null,
      fournisseurPrincipal = null,
      siteStockage,
    } = req.body;
    const stockActuelNum = requireNonNegativeNumber(stockActuel, "Le stock actuel", 0);
    const stockMinimumNum = requireNonNegativeNumber(stockMinimum, "Le stock minimum", 0);
    const prixUnitaireEstimeNum = requireNonNegativeNumber(
      prixUnitaireEstime,
      "Le prix unitaire estimé",
      0
    );

    if (!toOptionalText(nom)) {
      throw errorHandler(400, "Le nom de la fourniture est requis");
    }

    const fournisseur = await normalizeSupplierLink(fournisseurPrincipalId, transaction);
    const normalizedNom = await ensureUniqueOwnedTextValue(
      StockFourniture,
      "nom",
      nom,
      "Une fourniture avec ce nom existe déjà dans votre espace.",
      { transaction }
    );

    const fourniture = await StockFourniture.create(
      {
        nom: normalizedNom,
        categorie,
        uniteMesure: toOptionalText(uniteMesure) || "unite",
        stockActuel: stockActuelNum,
        stockMinimum: stockMinimumNum,
        prixUnitaireEstime: prixUnitaireEstimeNum,
        fournisseurPrincipalId: fournisseur?.id || null,
        fournisseurPrincipal: fournisseur?.nom || toOptionalText(fournisseurPrincipal),
        siteStockage: toOptionalText(siteStockage),
      },
      { transaction }
    );

    if (stockActuelNum > 0) {
      await StockMovement.create(
        {
          itemType: "fourniture",
          itemId: fourniture.id,
          typeMouvement: "IN",
          quantite: stockActuelNum,
          dateMouvement: new Date(),
          motif: "Stock initial",
          site: fourniture.siteStockage,
          responsable: getResponsibleName(req),
          fournisseurId: fournisseur?.id || null,
          linkedFinancialId: null,
          valeurUnitaire: prixUnitaireEstimeNum,
          valeurTotale: Number(
            (stockActuelNum * prixUnitaireEstimeNum).toFixed(2)
          ),
          details: { workflow: "initialisation" },
        },
        { transaction }
      );
    }

    await transaction.commit();

    const created = await StockFourniture.findByPk(fourniture.id, {
      include: [
        {
          model: StockFournisseur,
          as: "fournisseurPrincipalDetails",
          attributes: ["id", "nom", "contact", "specialite", "termesPaiement"],
        },
      ],
    });

    res.status(201).json({
      message: "Fourniture créée avec succès",
      fourniture: normalizeFourniture(created),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockFournitureById = async (req, res, next) => {
  try {
    const fourniture = await StockFourniture.findByPk(req.params.id, {
      include: [
        {
          model: StockFournisseur,
          as: "fournisseurPrincipalDetails",
          attributes: ["id", "nom", "contact", "specialite", "termesPaiement"],
        },
      ],
    });
    if (!fourniture) {
      return next(errorHandler(404, "Fourniture introuvable"));
    }

    const movements = await StockMovement.findAll({
      where: { itemType: "fourniture", itemId: fourniture.id },
      include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
      order: [["dateMouvement", "DESC"]],
    });

    res.status(200).json({
      fourniture: normalizeFourniture(fourniture),
      movements: await enrichMovements(movements),
    });
  } catch (error) {
    next(error);
  }
};

export const updateStockFourniture = async (req, res, next) => {
  try {
    const fourniture = await StockFourniture.findByPk(req.params.id);
    if (!fourniture) {
      return next(errorHandler(404, "Fourniture introuvable"));
    }

    let fournisseur = null;
    if (req.body.fournisseurPrincipalId !== undefined) {
      fournisseur = await normalizeSupplierLink(req.body.fournisseurPrincipalId, null);
    }

    const payload = {};
    const textFields = ["nom", "uniteMesure", "fournisseurPrincipal", "siteStockage"];
    textFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = toOptionalText(req.body[field]);
      }
    });

    if (req.body.stockMinimum !== undefined) {
      payload.stockMinimum = requireNonNegativeNumber(
        req.body.stockMinimum,
        "Le stock minimum"
      );
    }

    if (req.body.prixUnitaireEstime !== undefined) {
      payload.prixUnitaireEstime = requireNonNegativeNumber(
        req.body.prixUnitaireEstime,
        "Le prix unitaire estimé"
      );
    }

    if (req.body.categorie !== undefined) {
      payload.categorie = req.body.categorie;
    }

    if (req.body.nom !== undefined) {
      payload.nom = await ensureUniqueOwnedTextValue(
        StockFourniture,
        "nom",
        req.body.nom,
        "Une fourniture avec ce nom existe déjà dans votre espace.",
        { excludeId: fourniture.id }
      );
    }

    if (req.body.fournisseurPrincipalId !== undefined) {
      payload.fournisseurPrincipalId = fournisseur?.id || null;
      payload.fournisseurPrincipal =
        fournisseur?.nom || payload.fournisseurPrincipal || null;
    }

    await fourniture.update(payload);

    const updated = await StockFourniture.findByPk(fourniture.id, {
      include: [
        {
          model: StockFournisseur,
          as: "fournisseurPrincipalDetails",
          attributes: ["id", "nom", "contact", "specialite", "termesPaiement"],
        },
      ],
    });

    res.status(200).json({
      message: "Fourniture mise à jour avec succès",
      fourniture: normalizeFourniture(updated),
    });
  } catch (error) {
    next(error);
  }
};

export const recordConsommation = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { quantite, site, responsable, dateMouvement, valeurUnitaire, notes } = req.body;
    const quantity = ensurePositiveQuantity(quantite);

    const fourniture = await StockFourniture.findByPk(req.params.id, { transaction });
    if (!fourniture) {
      throw errorHandler(404, "Fourniture introuvable");
    }

    await applyStockMovement({
      itemType: "fourniture",
      itemId: fourniture.id,
      typeMouvement: "OUT",
      quantite: quantity,
      dateMouvement: dateMouvement || new Date(),
      motif: "Consommation",
      site: toOptionalText(site) || fourniture.siteStockage,
      responsable: getResponsibleName(req, responsable),
      valeurUnitaire,
      details: {
        workflow: "consommation",
        notes: toOptionalText(notes),
      },
      transaction,
    });

    await transaction.commit();

    const updated = await StockFourniture.findByPk(fourniture.id, {
      include: [
        {
          model: StockFournisseur,
          as: "fournisseurPrincipalDetails",
          attributes: ["id", "nom", "contact", "specialite", "termesPaiement"],
        },
      ],
    });

    res.status(200).json({
      message: "Consommation enregistrée avec succès",
      fourniture: normalizeFourniture(updated),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const recordReception = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      quantite,
      site,
      responsable,
      fournisseurId = null,
      linkedFinancialId = null,
      dateMouvement,
      valeurUnitaire,
      motif = "Achat",
      notes,
    } = req.body;
    const quantity = ensurePositiveQuantity(quantite);

    const fourniture = await StockFourniture.findByPk(req.params.id, { transaction });
    if (!fourniture) {
      throw errorHandler(404, "Fourniture introuvable");
    }

    const fournisseur = await normalizeSupplierLink(fournisseurId, transaction);

    await applyStockMovement({
      itemType: "fourniture",
      itemId: fourniture.id,
      typeMouvement: "IN",
      quantite: quantity,
      dateMouvement: dateMouvement || new Date(),
      motif,
      site: toOptionalText(site) || fourniture.siteStockage,
      responsable: getResponsibleName(req, responsable),
      fournisseurId: fournisseur?.id || null,
      linkedFinancialId,
      valeurUnitaire,
      details: {
        workflow: "reception",
        notes: toOptionalText(notes),
      },
      transaction,
    });

    if (fournisseur) {
      await fourniture.update(
        {
          fournisseurPrincipalId: fournisseur.id,
          fournisseurPrincipal: fournisseur.nom,
        },
        { transaction }
      );
    }

    await transaction.commit();

    const updated = await StockFourniture.findByPk(fourniture.id, {
      include: [
        {
          model: StockFournisseur,
          as: "fournisseurPrincipalDetails",
          attributes: ["id", "nom", "contact", "specialite", "termesPaiement"],
        },
      ],
    });

    res.status(200).json({
      message: "Réception enregistrée avec succès",
      fourniture: normalizeFourniture(updated),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockFournisseurs = async (req, res, next) => {
  try {
    const fournisseurs = await StockFournisseur.findAll({
      order: [["nom", "ASC"]],
    });

    const normalized = await Promise.all(
      fournisseurs.map(async (fournisseur) => {
        const [fournituresCount, mouvementsCount] = await Promise.all([
          StockFourniture.count({ where: { fournisseurPrincipalId: fournisseur.id } }),
          StockMovement.count({ where: { fournisseurId: fournisseur.id } }),
        ]);

        return {
          ...fournisseur.toJSON(),
          fournituresCount,
          mouvementsCount,
        };
      })
    );

    res.status(200).json({
      total: normalized.length,
      fournisseurs: normalized,
    });
  } catch (error) {
    next(error);
  }
};

export const createStockFournisseur = async (req, res, next) => {
  try {
    const { nom, contact, specialite, termesPaiement } = req.body;

    if (!toOptionalText(nom)) {
      return next(errorHandler(400, "Le nom du fournisseur est requis"));
    }

    const normalizedNom = await ensureUniqueOwnedTextValue(
      StockFournisseur,
      "nom",
      nom,
      "Un fournisseur avec ce nom existe déjà dans votre espace."
    );

    const fournisseur = await StockFournisseur.create({
      nom: normalizedNom,
      contact: toOptionalText(contact),
      specialite: toOptionalText(specialite),
      termesPaiement: toOptionalText(termesPaiement),
    });

    res.status(201).json({
      message: "Fournisseur créé avec succès",
      fournisseur,
    });
  } catch (error) {
    next(error);
  }
};

export const getStockFournisseurById = async (req, res, next) => {
  try {
    const fournisseur = await StockFournisseur.findByPk(req.params.id);
    if (!fournisseur) {
      return next(errorHandler(404, "Fournisseur introuvable"));
    }

    const [fournitures, mouvementsRaw] = await Promise.all([
      StockFourniture.findAll({
        where: {
          [Op.or]: [
            { fournisseurPrincipalId: fournisseur.id },
            { fournisseurPrincipal: fournisseur.nom },
          ],
        },
        order: [["nom", "ASC"]],
      }),
      StockMovement.findAll({
        where: { fournisseurId: fournisseur.id },
        include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
        order: [["dateMouvement", "DESC"]],
      }),
    ]);

    res.status(200).json({
      fournisseur,
      fournitures: fournitures.map(normalizeFourniture),
      mouvements: await enrichMovements(mouvementsRaw),
    });
  } catch (error) {
    next(error);
  }
};

export const updateStockFournisseur = async (req, res, next) => {
  try {
    const fournisseur = await StockFournisseur.findByPk(req.params.id);
    if (!fournisseur) {
      return next(errorHandler(404, "Fournisseur introuvable"));
    }

    const nextNom =
      req.body.nom !== undefined
        ? await ensureUniqueOwnedTextValue(
            StockFournisseur,
            "nom",
            req.body.nom,
            "Un fournisseur avec ce nom existe déjà dans votre espace.",
            { excludeId: fournisseur.id }
          )
        : fournisseur.nom;

    await fournisseur.update({
      nom: nextNom,
      contact:
        req.body.contact !== undefined ? toOptionalText(req.body.contact) : fournisseur.contact,
      specialite:
        req.body.specialite !== undefined
          ? toOptionalText(req.body.specialite)
          : fournisseur.specialite,
      termesPaiement:
        req.body.termesPaiement !== undefined
          ? toOptionalText(req.body.termesPaiement)
          : fournisseur.termesPaiement,
    });

    await StockFourniture.update(
      { fournisseurPrincipal: fournisseur.nom },
      { where: { fournisseurPrincipalId: fournisseur.id } }
    );

    res.status(200).json({
      message: "Fournisseur mis à jour avec succès",
      fournisseur,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteStockFournisseur = async (req, res, next) => {
  try {
    const fournisseur = await StockFournisseur.findByPk(req.params.id);
    if (!fournisseur) {
      return next(errorHandler(404, "Fournisseur introuvable"));
    }

    const referencesCount =
      (await StockFourniture.count({ where: { fournisseurPrincipalId: fournisseur.id } })) +
      (await StockMovement.count({ where: { fournisseurId: fournisseur.id } }));

    if (referencesCount > 0) {
      return next(
        errorHandler(
          400,
          "Impossible de supprimer ce fournisseur car il est déjà lié à des stocks ou mouvements"
        )
      );
    }

    await fournisseur.destroy();

    res.status(200).json({
      message: "Fournisseur supprimé avec succès",
    });
  } catch (error) {
    next(error);
  }
};

export const getStockMovements = async (req, res, next) => {
  try {
    const { itemType, site, dateFrom, dateTo, motif, limit } = req.query;
    const where = {};

    if (itemType) where.itemType = itemType;
    if (site) where.site = { [Op.iLike]: `%${String(site).trim()}%` };
    if (motif) where.motif = { [Op.iLike]: `%${String(motif).trim()}%` };

    if (dateFrom || dateTo) {
      where.dateMouvement = {};
      if (dateFrom) {
        where.dateMouvement[Op.gte] = new Date(dateFrom);
      }
      if (dateTo) {
        where.dateMouvement[Op.lte] = new Date(dateTo);
      }
    }

    const movements = await StockMovement.findAll({
      where,
      include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
      order: [["dateMouvement", "DESC"]],
      ...(limit ? { limit: parseInt(limit, 10) } : {}),
    });

    res.status(200).json({
      total: movements.length,
      movements: await enrichMovements(movements),
    });
  } catch (error) {
    next(error);
  }
};

export const createManualStockMovement = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      itemType,
      itemId,
      typeMouvement,
      quantite,
      dateMouvement,
      motif,
      site,
      responsable,
      linkedFinancialId = null,
      fournisseurId = null,
      valeurUnitaire = null,
      valeurTotale = null,
      details = null,
    } = req.body;

    const result = await applyStockMovement({
      itemType,
      itemId,
      typeMouvement,
      quantite,
      dateMouvement: dateMouvement || new Date(),
      motif,
      site,
      responsable: getResponsibleName(req, responsable),
      linkedFinancialId,
      fournisseurId,
      valeurUnitaire,
      valeurTotale,
      details: details || { workflow: "manuel" },
      transaction,
    });

    await transaction.commit();

    res.status(201).json({
      message: "Mouvement manuel créé avec succès",
      movement: normalizeMovement(result.movement),
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getStockMovementById = async (req, res, next) => {
  try {
    const movement = await StockMovement.findByPk(req.params.id, {
      include: [{ model: StockFournisseur, as: "fournisseur", attributes: ["id", "nom"] }],
    });

    if (!movement) {
      return next(errorHandler(404, "Mouvement introuvable"));
    }

    const [enriched] = await enrichMovements([movement]);
    res.status(200).json({ movement: enriched });
  } catch (error) {
    next(error);
  }
};
