import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface DashboardPendingPaymentItem {
  id: string;
  numeroPaiement: string;
  montant: number;
  datePaiement?: string | null;
  demandeNumero?: string | null;
  typeDepense?: string | null;
  sourceType?: "caisse" | "compte" | "cheque" | string | null;
  sourceLabel: string;
}

export interface DashboardSiteItem {
  id: string;
  nom: string;
  statut: string;
  region?: string | null;
  responsable?: string | null;
  locationsCount: number;
  openLotsCount: number;
  blockedLotsCount: number;
  inventoryValue: number;
  productionVolume: number;
  transformationsOutput: number;
  salesNet: number;
  pendingReceivables: number;
}

export interface DashboardReceivableItem {
  id: string;
  numeroVente: string;
  clientNom: string;
  resteAEncaisser: number;
  montantNet: number;
  siteNom?: string | null;
  dateVente?: string | null;
}

export interface DashboardPilotageResponse {
  generatedAt: string;
  period: {
    monthKey: string;
    label: string;
    start: string;
    endExclusive: string;
  };
  snapshot: {
    treasuryTotal: number;
    totalBankBalance: number;
    totalCashBalance: number;
    totalOutstandingChecks: number;
    inventoryValue: number;
    monthlyExpenses: number;
    monthlyEncaissements: number;
    monthlyProductionVolume: number;
    monthlySalesNet: number;
    pendingReceivables: number;
    activeSitesCount: number;
    activeLocationsCount: number;
    openLotsCount: number;
    blockedLotsCount: number;
    pendingPaymentsCount: number;
    pendingPaymentsAmount: number;
  };
  finance: {
    treasury: {
      total: number;
      bank: number;
      cash: number;
      checksOutstanding: number;
    };
    expenses: {
      total: number;
      besoins: number;
      salaires: number;
    };
    encaissements: {
      ventes: number;
    };
    approvals: {
      pendingPaymentsCount: number;
      pendingPaymentsAmount: number;
      items: DashboardPendingPaymentItem[];
    };
    reconciliation: {
      totalGap: number;
      bankGap: number;
      cashGap: number;
      accountsWithGap: number;
      caissesWithGap: number;
    };
  };
  operations: {
    summary: {
      activeSitesCount: number;
      activeLocationsCount: number;
      inventoryValue: number;
      openLotsCount: number;
      blockedLotsCount: number;
      monthlyProductionVolume: number;
      monthlyTransformationOutput: number;
      monthlyTransformationsCount: number;
      monthlySalesNet: number;
      monthlyEncaissements: number;
      pendingReceivables: number;
      transfersThisMonth: number;
    };
    topSites: DashboardSiteItem[];
    receivables: DashboardReceivableItem[];
  };
  trends: {
    monthlyTimeline: Array<{
      monthKey: string;
      label: string;
      shortLabel: string;
      year: number;
      month: number;
      expenses: number;
      alimentations: number;
      encaissements: number;
      netTreasury: number;
      productionQuantity: number;
      transformationOutput: number;
      salesNet: number;
      transfers: number;
    }>;
    treasuryComposition: Array<{
      key: string;
      label: string;
      amount: number;
    }>;
  };
  alerts: Array<{
    level: "success" | "warning" | "info" | string;
    scope?: "finance" | "operations" | string;
    message: string;
  }>;
}

export const dashboardApi = createApi({
  reducerPath: "dashboardApi",
  tagTypes: ["Dashboard"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/dashboard",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getPilotageDashboard: builder.query<DashboardPilotageResponse, void>({
      query: () => "/pilotage",
      keepUnusedDataFor: 300,
      providesTags: [{ type: "Dashboard", id: "PILOTAGE" }],
    }),
  }),
});

export const { useGetPilotageDashboardQuery } = dashboardApi;
