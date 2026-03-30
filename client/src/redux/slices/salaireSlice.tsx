import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface PaiementSalaire {
  id: string;
  montant: number | string;
  methodePaiement: string;
  sourceType?: "caisse" | "compte" | "cheque" | null;
  datePaiement: string;
  observations?: string | null;
  referencePaiement?: string | null;
  salaireId: string;
  demandeurId: string;
  caisseId?: string | null;
  compteId?: string | null;
  chequeId?: string | null;
  montantAvailable?: number | string;
  salaire?: {
    id: string;
    mois: string;
  };
  caisse?: {
    id: string;
    nom: string;
  } | null;
  compte?: {
    id: string;
    numeroCompte: string;
    statut?: string;
    banque?: {
      id: string;
      nom: string;
    } | null;
  } | null;
  cheque?: {
    id: string;
    numeroCheque: string;
    statut?: string;
    montant?: number | string;
    montantUtilise?: number | string;
    banque?: {
      id: string;
      nom: string;
    } | null;
  } | null;
}

export interface HistoriqueReport {
  id: string;
  montant: number | string;
  dateOperation: string;
  statut: string;
  salaireSourceId: string;
  salaireCibleId: string;
  sourceSalaire?: {
    id: string;
    mois: string;
  };
  cibleSalaire?: {
    id: string;
    mois: string;
  };
}

export interface Salaire {
  id: string;
  mois: string;
  montantBrut: number | string;
  deductions: number | string;
  montantNet: number | string;
  montantPaye: number | string;
  montantRestant: number | string;
  montantAjouteDepuisAncien: number | string;
  statut: string;
  siteId?: string | null;
  site?: {
    id: string;
    code: string;
    nom: string;
    type: string;
    statut: string;
  } | null;
  statutCalcule?: string;
  paiements?: PaiementSalaire[];
  reportsSource?: HistoriqueReport[];
  reportsCible?: HistoriqueReport[];
}

export interface EmployeSalaireSummary {
  id: string;
  nom: string;
  prenom: string;
  telephone?: string | null;
  poste?: string | null;
  departement?: string | null;
  statut: string;
  salaireBase: number;
  nombreMois: number;
  nombreMoisImpayes: number;
  totalNet: number;
  totalPaye: number;
  totalRestant: number;
  dernierSalaire?: Salaire | null;
}

export interface EmployeSalaireDetail {
  employe: EmployeSalaireSummary & {
    typeEmploye?: string;
    methodePaiementSalaire?: string;
  };
  resume: {
    salaireBase: number;
    totalNet: number;
    totalPaye: number;
    totalRestant: number;
    nombreMois: number;
    nombreMoisImpayes: number;
  };
  salaires: Salaire[];
  historiqueReports: HistoriqueReport[];
  paiements: PaiementSalaire[];
}

export const salaireApi = createApi({
  reducerPath: "salaireApi",
  tagTypes: ["Salaire"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/salaires",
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
    getEmployesSalaires: builder.query<
      { employes: EmployeSalaireSummary[]; total: number },
      void
    >({
      query: () => "/",
      providesTags: (result) =>
        result?.employes
          ? [
              ...result.employes.map(({ id }) => ({ type: "Salaire" as const, id })),
              { type: "Salaire" as const, id: "LIST" },
            ]
          : [{ type: "Salaire" as const, id: "LIST" }],
    }),

    getEmployeSalaireDetail: builder.query<EmployeSalaireDetail, string>({
      query: (id) => `/employe/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Salaire", id }],
    }),

    createSalaire: builder.mutation<
      { salaire: Salaire },
      { mois: string; demandeurId: string; montantBrut?: number; deductions?: number; siteId?: string }
    >({
      query: (body) => ({
        url: "/",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: "Salaire", id: arg.demandeurId },
        { type: "Salaire", id: "LIST" },
      ],
    }),

    payerSalairesEmploye: builder.mutation<
      any,
      {
        employeId: string;
        sourceType?: "caisse" | "compte" | "cheque";
        caisseId?: string;
        compteId?: string;
        chequeId?: string;
        methodePaiement: string;
        salaires: Array<{ salaireId: string; montantAPayer: number }>;
        reports?: Array<{ sourceSalaireId: string; cibleSalaireId: string; montant: number }>;
        observations?: string;
        referencePaiement?: string;
      }
    >({
      query: ({ employeId, ...body }) => ({
        url: `/employe/${employeId}/payer`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: "Salaire", id: arg.employeId },
        { type: "Salaire", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetEmployesSalairesQuery,
  useGetEmployeSalaireDetailQuery,
  useCreateSalaireMutation,
  usePayerSalairesEmployeMutation,
} = salaireApi;
