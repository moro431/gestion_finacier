import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface DemandeFacture {
  id: string;
  numeroFacture: string;
  dateEcheance?: string | null;
  montant: number | string;
  tva?: number | string;
  montantTotal?: number | string;
  montantPaye?: number | string;
  statut: string;
  dateFacture?: string;
  nomFournisseur?: string | null;
  adresseFournisseur?: string | null;
  ficheDocument?: string | null;
  observations?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface DemandePaiement {
  id: string;
  numeroPaiement: string;
  montant: number | string;
  typePaiement?: string;
  sourceType?: "caisse" | "compte" | "cheque" | string;
  statut: string;
  datePaiement?: string;
  referenceBancaire?: string | null;
  motifRejection?: string | null;
  observations?: string | null;
  montantAvailable?: number | string;
  caisseId?: string | null;
  compteId?: string | null;
  chequeId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  caisse?: {
    id: string;
    nom: string;
    soldeActuel?: number | string;
    montantTotal?: number | string;
    montantDeclasse?: number | string;
    statut?: string;
    responsable?: string | null;
  } | null;
  compte?: {
    id: string;
    numeroCompte: string;
    solde?: number | string;
    statut?: string;
    banque?: {
      id: string;
      nom: string;
    } | null;
  } | null;
  cheque?: {
    id: string;
    numeroCheque: string;
    montant?: number | string;
    montantUtilise?: number | string;
    statut?: string;
    banque?: {
      id: string;
      nom: string;
    } | null;
    compte?: {
      id: string;
      numeroCompte: string;
    } | null;
  } | null;
}

export interface DemandeDepense {
  id: string;
  numeroDemande: string;
  typeDepense: string;
  montant: number | string | null;
  statut: string;
  priorite?: string;
  description?: string | null;
  justification?: string | null;
  dateDemande?: string;
  datePaiement?: string | null;
  dateValidation?: string | null;
  montantPaye?: number | string;
  observations?: string | null;
  categorieCout?: string | null;
  demandeurId?: string;
  demandeurNom?: string | null;
  siteId?: string | null;
  productionBatchId?: string | null;
  site?: {
    id: string;
    code: string;
    nom: string;
    type: string;
    statut: string;
  } | null;
  productionBatch?: {
    id: string;
    referenceLot: string;
    dateProduction?: string;
    siteId?: string;
    locationId?: string;
    statut?: string;
  } | null;
  demandeur?: {
    id: string;
    username?: string;
    nom?: string;
    prenom?: string;
    telephone?: string;
    departement?: string;
    poste?: string;
  } | null;
  approbateur?: { id: string; username?: string; email?: string } | null;
  factures?: DemandeFacture[];
  paiements?: DemandePaiement[];
}

export interface PayDemandePayload {
  sourceType: "caisse" | "compte" | "cheque";
  caisseId?: string;
  compteId?: string;
  chequeId?: string;
  referenceBancaire?: string;
  observationsPaiement?: string;
}

export interface DemandeListResponse {
  total: number;
  page?: number;
  limit?: number;
  pages?: number;
  demandes: DemandeDepense[];
}

export interface DemandeResponse {
  message?: string;
  demande: DemandeDepense;
  paiement?: DemandePaiement;
  facture?: DemandeFacture;
}

const extractDemande = (
  response: DemandeResponse | DemandeDepense
): DemandeDepense => ("demande" in response ? response.demande : response);

export const demandeDepenseApi = createApi({
  reducerPath: "demandeDepenseApi",
  tagTypes: ["Demande"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/demandes",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getDemandes: builder.query<DemandeListResponse, void>({
      query: () => "/",
      providesTags: (res) =>
        res?.demandes
          ? [
              ...res.demandes.map(({ id }) => ({ type: "Demande" as const, id })),
              { type: "Demande" as const, id: "LIST" },
            ]
          : [{ type: "Demande" as const, id: "LIST" }],
    }),
    getDemandeById: builder.query<DemandeDepense, string>({
      query: (id) => `/${id}`,
      transformResponse: extractDemande,
      providesTags: (_result, _error, id) => [{ type: "Demande", id }],
    }),
    createDemande: builder.mutation<DemandeResponse, FormData>({
      query: (body) => ({
        url: "/",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Demande", id: "LIST" }],
    }),
    updateDemande: builder.mutation<
      DemandeResponse,
      { id: string; data: Partial<DemandeDepense> | FormData }
    >({
      query: ({ id, data }) => ({
        url: `/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: "Demande", id: arg.id },
        { type: "Demande", id: "LIST" },
      ],
    }),
    submitDemande: builder.mutation<DemandeResponse, string>({
      query: (id) => ({
        url: `/${id}/soumettre`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Demande", id },
        { type: "Demande", id: "LIST" },
      ],
    }),
    approveDemande: builder.mutation<DemandeResponse, { id: string; data: FormData }>({
      query: ({ id, data }) => ({
        url: `/${id}/approuver`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Demande", id },
        { type: "Demande", id: "LIST" },
      ],
    }),
    rejectDemande: builder.mutation<DemandeResponse, string>({
      query: (id) => ({
        url: `/${id}/rejeter`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Demande", id },
        { type: "Demande", id: "LIST" },
      ],
    }),
    payDemande: builder.mutation<
      DemandeResponse,
      { id: string; data: PayDemandePayload }
    >({
      query: ({ id, data }) => ({
        url: `/${id}/payer`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Demande", id },
        { type: "Demande", id: "LIST" },
      ],
    }),
    deleteDemande: builder.mutation<void, string>({
      query: (id) => ({
        url: `/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Demande", id },
        { type: "Demande", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetDemandesQuery,
  useGetDemandeByIdQuery,
  useCreateDemandeMutation,
  useUpdateDemandeMutation,
  useSubmitDemandeMutation,
  useApproveDemandeMutation,
  useRejectDemandeMutation,
  usePayDemandeMutation,
  useDeleteDemandeMutation,
} = demandeDepenseApi;
