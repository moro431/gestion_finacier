import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export type StockItemType = "matiere" | "equipement" | "fourniture";
export type StockMovementType = "IN" | "OUT";

export interface StockFournisseur {
  id: string;
  nom: string;
  contact?: string | null;
  specialite?: string | null;
  termesPaiement?: string | null;
  fournituresCount?: number;
  mouvementsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockMatiere {
  id: string;
  nom: string;
  type: "mineral" | "minerai" | "gemme" | "autre";
  uniteMesure: string;
  qualite?: string | null;
  siteExtraction?: string | null;
  stockActuel: number;
  stockMinimum: number;
  prixUnitaireEstime: number;
  valeurStock: number;
  isLowStock: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockEquipement {
  id: string;
  nom: string;
  type: "excavatrice" | "foreuse" | "convoyeur" | "vehicule" | "outil";
  numeroSerie: string;
  dateAcquisition?: string | null;
  valeurAcquisition: number;
  valeurActuelle: number;
  statut: "actif" | "maintenance" | "hors_service";
  siteAffectation?: string | null;
  heuresUtilisation: number;
  heuresDepuisMaintenance: number;
  maintenanceIntervalHeures: number;
  maintenanceIntervalJours: number;
  derniereMaintenanceAt?: string | null;
  prochaineMaintenancePrevueAt?: string | null;
  notesMaintenance?: string | null;
  maintenance: {
    hoursUsed: number;
    hourLimit: number;
    daysSinceReference: number;
    dayLimit: number;
    isMaintenanceDue: boolean;
    remainingHours: number;
    remainingDays: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface StockFourniture {
  id: string;
  nom: string;
  categorie: "carburant" | "explosifs" | "pieces" | "consommables";
  uniteMesure: string;
  stockActuel: number;
  stockMinimum: number;
  prixUnitaireEstime: number;
  valeurStock: number;
  isLowStock: boolean;
  fournisseurPrincipal?: string | null;
  fournisseurPrincipalId?: string | null;
  fournisseurPrincipalDetails?: StockFournisseur | null;
  siteStockage?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockMovement {
  id: string;
  itemType: StockItemType;
  itemId: string;
  itemLabel?: string | null;
  typeMouvement: StockMovementType;
  quantite: number;
  dateMouvement: string;
  motif: string;
  site?: string | null;
  responsable?: string | null;
  linkedFinancialId?: string | null;
  fournisseurId?: string | null;
  fournisseur?: Pick<StockFournisseur, "id" | "nom"> | null;
  valeurUnitaire?: number | null;
  valeurTotale?: number | null;
  details?: Record<string, unknown> | null;
  createdAt?: string;
}

export interface SiteEntity {
  id: string;
  code: string;
  nom: string;
  type?: string | null;
  statut: "actif" | "ferme" | "suspendu";
  dateOuverture?: string | null;
  dateFermeture?: string | null;
  region?: string | null;
  responsable?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockLocationEntity {
  id: string;
  code: string;
  nom: string;
  type?: string | null;
  responsable?: string | null;
  statut: "actif" | "ferme" | "suspendu";
  description?: string | null;
  siteId?: string | null;
  site?: Pick<SiteEntity, "id" | "code" | "nom" | "type" | "statut"> | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductionBatchEntity {
  id: string;
  referenceLot: string;
  dateProduction: string;
  quantiteBrute: number;
  uniteMesure: string;
  teneurEstimee?: number | null;
  qualite?: string | null;
  coutTotal: number;
  coutUnitaire: number;
  statut: string;
  notes?: string | null;
  siteId: string;
  locationId: string;
  matiereId: string;
  site?: Pick<SiteEntity, "id" | "code" | "nom" | "type" | "statut"> | null;
  location?: StockLocationEntity | null;
  matiere?: Pick<StockMatiere, "id" | "nom" | "uniteMesure"> | null;
  lots?: Array<{ id: string; code: string; quantiteDisponible: number; statut: string }>;
  demandes?: Array<{
    id: string;
    numeroDemande: string;
    typeDepense?: string | null;
    montantPaye?: number | string | null;
    categorieCout?: string | null;
    statut?: string;
  }>;
}

export interface StockLotEntity {
  id: string;
  code: string;
  itemType: StockItemType;
  itemId: string;
  itemLabel?: string | null;
  origineType: string;
  origineId?: string | null;
  quantiteInitiale: number;
  quantiteDisponible: number;
  uniteMesure: string;
  qualite?: string | null;
  purete?: number | null;
  coutUnitaire: number;
  coutTotal: number;
  statut: string;
  dateEntree: string;
  locationId: string;
  productionBatchId?: string | null;
  location?: StockLocationEntity | null;
  productionBatch?: {
    id: string;
    referenceLot: string;
    dateProduction: string;
    siteId: string;
    site?: Pick<SiteEntity, "id" | "nom"> | null;
  } | null;
}

export interface TransformationBatchEntity {
  id: string;
  reference: string;
  typeTransformation: string;
  dateTransformation: string;
  inputQuantite: number;
  outputQuantite: number;
  perteQuantite: number;
  pertePct: number;
  coutTransformation: number;
  statut: string;
  notes?: string | null;
  site?: Pick<SiteEntity, "id" | "code" | "nom" | "type" | "statut"> | null;
  location?: StockLocationEntity | null;
  locationDestination?: Pick<StockLocationEntity, "id" | "code" | "nom" | "type" | "statut"> | null;
  lignes?: Array<{
    id: string;
    sens: string;
    itemType: StockItemType;
    itemId: string;
    quantite: number;
    uniteMesure: string;
    stockLot?: { id: string; code: string } | null;
  }>;
}

export interface VenteEntity {
  id: string;
  numeroVente: string;
  dateVente: string;
  clientNom: string;
  destination?: string | null;
  statut: string;
  devise: string;
  montantBrut: number;
  frais: number;
  montantNet: number;
  montantEncaisse: number;
  resteAEncaisser: number;
  notes?: string | null;
  site?: Pick<SiteEntity, "id" | "code" | "nom" | "type" | "statut"> | null;
  location?: StockLocationEntity | null;
  lignes: Array<{
    id: string;
    stockLotId: string;
    itemType: StockItemType;
    itemId: string;
    quantite: number;
    uniteMesure: string;
    purete?: number | null;
    prixUnitaire: number;
    montantLigne: number;
    coutRevient: number;
    marge: number;
    stockLot?: { id: string; code: string; itemType: StockItemType; itemId: string } | null;
  }>;
}

export interface StockTransferEntity {
  id: string;
  reference: string;
  dateTransfert: string;
  quantite: number;
  uniteMesure: string;
  transportCost?: number | null;
  transporteur?: string | null;
  responsable?: string | null;
  validatedBy?: string | null;
  statut: string;
  notes?: string | null;
  stockLotId: string;
  sourceLocationId: string;
  destinationLocationId: string;
  siteId?: string | null;
  stockLot?: {
    id: string;
    code: string;
    itemType: StockItemType;
    itemId: string;
    quantiteDisponible?: number;
    uniteMesure?: string;
  } | null;
  sourceLocation?: Pick<
    StockLocationEntity,
    "id" | "code" | "nom" | "type" | "responsable" | "siteId"
  > | null;
  destinationLocation?: Pick<
    StockLocationEntity,
    "id" | "code" | "nom" | "type" | "responsable" | "siteId"
  > | null;
}

export interface FinancingContractEntity {
  id: string;
  numeroContrat: string;
  typeSource: "investisseur" | "fonds_propres";
  typeContrat: "murabaha" | "avance" | "capital_interne";
  dateDebut: string;
  dateFin?: string | null;
  principalAutorise: number;
  margeFixe: number;
  pourcentageProfit: number;
  statut: string;
  notes?: string | null;
  plafondRetour: number;
  totalRetourne: number;
  restantARetourner: number;
  investisseur?: { id: string; nom: string; statut: string } | null;
  site?: Pick<SiteEntity, "id" | "code" | "nom" | "type" | "statut"> | null;
  retours?: Array<{ id: string; dateRetour: string; montantTotal: number }>;
}

export interface FinancingReturnEntity {
  id: string;
  dateRetour: string;
  montantPrincipal: number;
  montantMarge: number;
  montantTotal: number;
  notes?: string | null;
  contrat?: {
    id: string;
    numeroContrat: string;
    typeContrat: string;
    principalAutorise: number;
    margeFixe: number;
    pourcentageProfit: number;
    investisseur?: { id: string; nom: string } | null;
    site?: { id: string; nom: string } | null;
  } | null;
  mouvementCompte?: {
    id: string;
    type: string;
    montant: number | string;
    dateOperation: string;
    description?: string | null;
  } | null;
}

export interface StockOverviewResponse {
  metrics: {
    inventoryValue: number;
    matieresCount: number;
    equipementsCount: number;
    fournituresCount: number;
    fournisseursCount: number;
    lowStockCount: number;
    maintenanceDueCount: number;
  };
  lowStockItems: Array<StockMatiere | StockFourniture>;
  maintenanceDue: StockEquipement[];
  equipmentUsage: Array<{
    type: string;
    averageHours: number;
    count: number;
    inMaintenance: number;
  }>;
  consumptionTrends: Array<{
    month: string;
    category: string;
    quantite: number;
    valeur: number;
  }>;
  sitePerformance: Array<{
    site: string;
    extractionVolume: number;
    ventesVolume: number;
    couts: number;
    valeurMouvements: number;
  }>;
  recentMovements: StockMovement[];
}

const buildQueryString = (params?: Record<string, unknown>) => {
  if (!params) return "";
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
};

export const stockApiSlice = createApi({
  reducerPath: "stockApi",
  tagTypes: [
    "StockOverview",
    "StockMatiere",
    "StockEquipement",
    "StockFourniture",
    "StockFournisseur",
    "StockMovement",
    "MiningSite",
    "MiningLocation",
    "ProductionBatch",
    "StockLot",
    "StockTransfer",
    "TransformationBatch",
    "Vente",
    "FinancingContract",
    "FinancingReturn",
  ],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/stock",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      return headers;
    },
  }),
  endpoints: (builder) => ({
    getStockOverview: builder.query<StockOverviewResponse, void>({
      query: () => "/overview",
      providesTags: [{ type: "StockOverview", id: "SUMMARY" }],
    }),

    getStockMatieres: builder.query<
      { total: number; lowStockCount: number; matieres: StockMatiere[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/matieres${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.matieres
          ? [
              ...result.matieres.map((item) => ({
                type: "StockMatiere" as const,
                id: item.id,
              })),
              { type: "StockMatiere" as const, id: "LIST" },
            ]
          : [{ type: "StockMatiere" as const, id: "LIST" }],
    }),

    getStockMatiereById: builder.query<
      { matiere: StockMatiere; movements: StockMovement[] },
      string
    >({
      query: (id) => `/matieres/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StockMatiere", id }],
    }),

    createStockMatiere: builder.mutation<
      { message: string; matiere: StockMatiere },
      Partial<StockMatiere>
    >({
      query: (body) => ({
        url: "/matieres",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "StockMatiere", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    updateStockMatiere: builder.mutation<
      { message: string; matiere: StockMatiere },
      { id: string; data: Partial<StockMatiere> }
    >({
      query: ({ id, data }) => ({
        url: `/matieres/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockMatiere", id },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    recordExtraction: builder.mutation<
      { message: string; matiere: StockMatiere },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/matieres/${id}/extraction`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockMatiere", id },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    recordVente: builder.mutation<
      { message: string; matiere: StockMatiere },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/matieres/${id}/vente`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockMatiere", id },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getStockEquipements: builder.query<
      { total: number; maintenanceDueCount: number; equipements: StockEquipement[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/equipements${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.equipements
          ? [
              ...result.equipements.map((item) => ({
                type: "StockEquipement" as const,
                id: item.id,
              })),
              { type: "StockEquipement" as const, id: "LIST" },
            ]
          : [{ type: "StockEquipement" as const, id: "LIST" }],
    }),

    getStockEquipementById: builder.query<
      { equipement: StockEquipement; movements: StockMovement[] },
      string
    >({
      query: (id) => `/equipements/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StockEquipement", id }],
    }),

    createStockEquipement: builder.mutation<
      { message: string; equipement: StockEquipement },
      Partial<StockEquipement>
    >({
      query: (body) => ({
        url: "/equipements",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "StockEquipement", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    updateStockEquipement: builder.mutation<
      { message: string; equipement: StockEquipement },
      { id: string; data: Partial<StockEquipement> }
    >({
      query: ({ id, data }) => ({
        url: `/equipements/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockEquipement", id },
        { type: "StockEquipement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    recordMaintenance: builder.mutation<
      { message: string; equipement: StockEquipement },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/equipements/${id}/maintenance`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockEquipement", id },
        { type: "StockEquipement", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    recordUtilisation: builder.mutation<
      { message: string; equipement: StockEquipement },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/equipements/${id}/utilisation`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockEquipement", id },
        { type: "StockEquipement", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getStockFournitures: builder.query<
      { total: number; lowStockCount: number; fournitures: StockFourniture[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/fournitures${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.fournitures
          ? [
              ...result.fournitures.map((item) => ({
                type: "StockFourniture" as const,
                id: item.id,
              })),
              { type: "StockFourniture" as const, id: "LIST" },
            ]
          : [{ type: "StockFourniture" as const, id: "LIST" }],
    }),

    getStockFournitureById: builder.query<
      { fourniture: StockFourniture; movements: StockMovement[] },
      string
    >({
      query: (id) => `/fournitures/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StockFourniture", id }],
    }),

    createStockFourniture: builder.mutation<
      { message: string; fourniture: StockFourniture },
      Partial<StockFourniture>
    >({
      query: (body) => ({
        url: "/fournitures",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "StockFourniture", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    updateStockFourniture: builder.mutation<
      { message: string; fourniture: StockFourniture },
      { id: string; data: Partial<StockFourniture> }
    >({
      query: ({ id, data }) => ({
        url: `/fournitures/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockFourniture", id },
        { type: "StockFourniture", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    recordConsommation: builder.mutation<
      { message: string; fourniture: StockFourniture },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/fournitures/${id}/consommation`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockFourniture", id },
        { type: "StockFourniture", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    recordReception: builder.mutation<
      { message: string; fourniture: StockFourniture },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/fournitures/${id}/reception`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockFourniture", id },
        { type: "StockFourniture", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getStockFournisseurs: builder.query<
      { total: number; fournisseurs: StockFournisseur[] },
      void
    >({
      query: () => "/fournisseurs",
      providesTags: (result) =>
        result?.fournisseurs
          ? [
              ...result.fournisseurs.map((item) => ({
                type: "StockFournisseur" as const,
                id: item.id,
              })),
              { type: "StockFournisseur" as const, id: "LIST" },
            ]
          : [{ type: "StockFournisseur" as const, id: "LIST" }],
    }),

    createStockFournisseur: builder.mutation<
      { message: string; fournisseur: StockFournisseur },
      Partial<StockFournisseur>
    >({
      query: (body) => ({
        url: "/fournisseurs",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "StockFournisseur", id: "LIST" },
        { type: "StockFourniture", id: "LIST" },
      ],
    }),

    updateStockFournisseur: builder.mutation<
      { message: string; fournisseur: StockFournisseur },
      { id: string; data: Partial<StockFournisseur> }
    >({
      query: ({ id, data }) => ({
        url: `/fournisseurs/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockFournisseur", id },
        { type: "StockFournisseur", id: "LIST" },
        { type: "StockFourniture", id: "LIST" },
      ],
    }),

    deleteStockFournisseur: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/fournisseurs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "StockFournisseur", id },
        { type: "StockFournisseur", id: "LIST" },
      ],
    }),

    getSites: builder.query<{ total: number; sites: SiteEntity[] }, Record<string, unknown> | void>({
      query: (params) => `/sites${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.sites
          ? [
              ...result.sites.map((item) => ({ type: "MiningSite" as const, id: item.id })),
              { type: "MiningSite" as const, id: "LIST" },
            ]
          : [{ type: "MiningSite" as const, id: "LIST" }],
    }),

    createSite: builder.mutation<{ message: string; site: SiteEntity }, Partial<SiteEntity>>({
      query: (body) => ({
        url: "/sites",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "MiningSite", id: "LIST" }],
    }),

    updateSite: builder.mutation<
      { message: string; site: SiteEntity },
      { id: string; data: Partial<SiteEntity> }
    >({
      query: ({ id, data }) => ({
        url: `/sites/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "MiningSite", id },
        { type: "MiningSite", id: "LIST" },
      ],
    }),

    getLocations: builder.query<
      { total: number; locations: StockLocationEntity[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/locations${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.locations
          ? [
              ...result.locations.map((item) => ({
                type: "MiningLocation" as const,
                id: item.id,
              })),
              { type: "MiningLocation" as const, id: "LIST" },
            ]
          : [{ type: "MiningLocation" as const, id: "LIST" }],
    }),

    createLocation: builder.mutation<
      { message: string; location: StockLocationEntity },
      Partial<StockLocationEntity>
    >({
      query: (body) => ({
        url: "/locations",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "MiningLocation", id: "LIST" },
        { type: "MiningSite", id: "LIST" },
      ],
    }),

    updateLocation: builder.mutation<
      { message: string; location: StockLocationEntity },
      { id: string; data: Partial<StockLocationEntity> }
    >({
      query: ({ id, data }) => ({
        url: `/locations/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "MiningLocation", id },
        { type: "MiningLocation", id: "LIST" },
      ],
    }),

    getProductions: builder.query<
      { total: number; productions: ProductionBatchEntity[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/productions${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.productions
          ? [
              ...result.productions.map((item) => ({
                type: "ProductionBatch" as const,
                id: item.id,
              })),
              { type: "ProductionBatch" as const, id: "LIST" },
            ]
          : [{ type: "ProductionBatch" as const, id: "LIST" }],
    }),

    createProduction: builder.mutation<
      { message: string; production: ProductionBatchEntity; lot: StockLotEntity },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/productions",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "ProductionBatch", id: "LIST" },
        { type: "StockLot", id: "LIST" },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getLots: builder.query<{ total: number; lots: StockLotEntity[] }, Record<string, unknown> | void>({
      query: (params) => `/lots${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.lots
          ? [
              ...result.lots.map((item) => ({ type: "StockLot" as const, id: item.id })),
              { type: "StockLot" as const, id: "LIST" },
            ]
          : [{ type: "StockLot" as const, id: "LIST" }],
    }),

    getStockTransfers: builder.query<
      { total: number; transfers: StockTransferEntity[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/transferts${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.transfers
          ? [
              ...result.transfers.map((item) => ({ type: "StockTransfer" as const, id: item.id })),
              { type: "StockTransfer" as const, id: "LIST" },
            ]
          : [{ type: "StockTransfer" as const, id: "LIST" }],
    }),

    createStockTransfer: builder.mutation<
      { message: string; transfer: StockTransferEntity; lot: StockLotEntity },
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/lots/${id}/transfer`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockLot", id },
        { type: "StockLot", id: "LIST" },
        { type: "StockTransfer", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getTransformations: builder.query<
      { total: number; transformations: TransformationBatchEntity[] },
      void
    >({
      query: () => "/transformations",
      providesTags: (result) =>
        result?.transformations
          ? [
              ...result.transformations.map((item) => ({
                type: "TransformationBatch" as const,
                id: item.id,
              })),
              { type: "TransformationBatch" as const, id: "LIST" },
            ]
          : [{ type: "TransformationBatch" as const, id: "LIST" }],
    }),

    createTransformation: builder.mutation<
      { message: string; transformation: TransformationBatchEntity },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/transformations",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "TransformationBatch", id: "LIST" },
        { type: "StockLot", id: "LIST" },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getVentes: builder.query<{ total: number; ventes: VenteEntity[] }, void>({
      query: () => "/ventes",
      providesTags: (result) =>
        result?.ventes
          ? [
              ...result.ventes.map((item) => ({ type: "Vente" as const, id: item.id })),
              { type: "Vente" as const, id: "LIST" },
            ]
          : [{ type: "Vente" as const, id: "LIST" }],
    }),

    createVente: builder.mutation<{ message: string; vente: VenteEntity }, Record<string, unknown>>({
      query: (body) => ({
        url: "/ventes",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Vente", id: "LIST" },
        { type: "StockLot", id: "LIST" },
        { type: "ProductionBatch", id: "LIST" },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),

    getFinancingContracts: builder.query<
      { total: number; contracts: FinancingContractEntity[] },
      void
    >({
      query: () => "/financement/contrats",
      providesTags: (result) =>
        result?.contracts
          ? [
              ...result.contracts.map((item) => ({
                type: "FinancingContract" as const,
                id: item.id,
              })),
              { type: "FinancingContract" as const, id: "LIST" },
            ]
          : [{ type: "FinancingContract" as const, id: "LIST" }],
    }),

    createFinancingContract: builder.mutation<
      { message: string; contract: FinancingContractEntity },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/financement/contrats",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "FinancingContract", id: "LIST" }],
    }),

    getFinancingReturns: builder.query<
      { total: number; returns: FinancingReturnEntity[] },
      void
    >({
      query: () => "/financement/retours",
      providesTags: (result) =>
        result?.returns
          ? [
              ...result.returns.map((item) => ({
                type: "FinancingReturn" as const,
                id: item.id,
              })),
              { type: "FinancingReturn" as const, id: "LIST" },
            ]
          : [{ type: "FinancingReturn" as const, id: "LIST" }],
    }),

    createFinancingReturn: builder.mutation<
      { message: string; retour: FinancingReturnEntity },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/financement/retours",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "FinancingReturn", id: "LIST" },
        { type: "FinancingContract", id: "LIST" },
      ],
    }),

    getStockMovements: builder.query<
      { total: number; movements: StockMovement[] },
      Record<string, unknown> | void
    >({
      query: (params) => `/mouvements${buildQueryString(params || undefined)}`,
      providesTags: (result) =>
        result?.movements
          ? [
              ...result.movements.map((item) => ({
                type: "StockMovement" as const,
                id: item.id,
              })),
              { type: "StockMovement" as const, id: "LIST" },
            ]
          : [{ type: "StockMovement" as const, id: "LIST" }],
    }),

    createManualStockMovement: builder.mutation<
      { message: string; movement: StockMovement },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/mouvements",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "StockMovement", id: "LIST" },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockEquipement", id: "LIST" },
        { type: "StockFourniture", id: "LIST" },
        { type: "StockOverview", id: "SUMMARY" },
      ],
    }),
  }),
});

export const {
  useCreateFinancingContractMutation,
  useCreateFinancingReturnMutation,
  useCreateLocationMutation,
  useCreateManualStockMovementMutation,
  useCreateProductionMutation,
  useCreateSiteMutation,
  useCreateStockTransferMutation,
  useCreateStockEquipementMutation,
  useCreateStockFournisseurMutation,
  useCreateStockFournitureMutation,
  useCreateStockMatiereMutation,
  useCreateTransformationMutation,
  useCreateVenteMutation,
  useDeleteStockFournisseurMutation,
  useGetFinancingContractsQuery,
  useGetFinancingReturnsQuery,
  useGetLocationsQuery,
  useGetLotsQuery,
  useGetProductionsQuery,
  useGetSitesQuery,
  useGetStockTransfersQuery,
  useGetStockEquipementByIdQuery,
  useGetStockEquipementsQuery,
  useGetStockFournisseursQuery,
  useGetStockFournitureByIdQuery,
  useGetStockFournituresQuery,
  useGetStockMatiereByIdQuery,
  useGetStockMatieresQuery,
  useGetStockMovementsQuery,
  useGetStockOverviewQuery,
  useGetTransformationsQuery,
  useGetVentesQuery,
  useUpdateLocationMutation,
  useUpdateSiteMutation,
  useRecordConsommationMutation,
  useRecordExtractionMutation,
  useRecordMaintenanceMutation,
  useRecordReceptionMutation,
  useRecordUtilisationMutation,
  useRecordVenteMutation,
  useUpdateStockEquipementMutation,
  useUpdateStockFournisseurMutation,
  useUpdateStockFournitureMutation,
  useUpdateStockMatiereMutation,
} = stockApiSlice;
