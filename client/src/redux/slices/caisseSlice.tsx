import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface Caisse {
  id: string;
  nom: string;
  soldeActuel: string | number;
  soldeInitial: string | number;
  montantTotal?: string | number;
  montantDeclasse?: string | number;
  statut?: "ouverte" | "fermee" | "suspendue" | string;
  dateLimite?: string | null;
  responsable?: string | null;
  observations?: string | null;
  createdAt?: string;
  nombreAlimentations?: number;
  retraits?: Array<{
    id: string;
    retraitId: string;
    typeRetrait: "retrait_manuel" | "paiement_besoin" | "paiement_salaire" | string;
    sourceType: "manuel" | "demande" | "salaire" | string;
    sourceId?: string | null;
    demandeId?: string | null;
    demandeurId?: string | null;
    salaireId?: string | null;
    montant: number | string;
    dateOperation?: string;
    statut?: string;
    reference?: string | null;
    referenceInterne?: string | null;
    sourceLabel?: string | null;
    sourceRoute?: string | null;
    observations?: string | null;
    demande?: {
      id: string;
      numeroDemande?: string | null;
      typeDepense?: string | null;
      statut?: string | null;
    } | null;
    salaire?: {
      id: string;
      mois?: string | null;
    } | null;
    demandeur?: {
      id: string;
      nom?: string | null;
      prenom?: string | null;
    } | null;
  }>;
  alimentations?: Array<{
    id: string;
    montant: number | string;
    dateAlimentation?: string;
    typeAlimentation?: "cheque" | "depot_direct" | "retrait_bank" | "retrait_caisse" | "autre" | string;
    statut?: string;
    observations?: string | null;
    referenceTransaction?: string | null;
    compteId?: string | null;
    chequeId?: string | null;
    cheque?: {
      id: string;
      numeroCheque: string;
      montant: number | string;
      banque?: {
        nom?: string | null;
      } | null;
    } | null;
    compte?: {
      id: string;
      numeroCompte?: string | null;
      banque?: {
        nom?: string | null;
      } | null;
    } | null;
  }>;
}

export const caisseApiSlice = createApi({
  reducerPath: "caisseApi",
  tagTypes: ["Caisse"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/caisses",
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
    getCaisses: builder.query<{ total: number; caisses: Caisse[] }, void>({
      query: () => "/",
      providesTags: (result) =>
        result?.caisses
          ? [
              ...result.caisses.map(({ id }) => ({
                type: "Caisse" as const,
                id,
              })),
              { type: "Caisse" as const, id: "LIST" },
            ]
          : [{ type: "Caisse" as const, id: "LIST" }],
    }),

    getCaisseById: builder.query<Caisse, string>({
      query: (id) => `/${id}`,
      transformResponse: (response: any) => response.caisse ?? response,
      providesTags: (_result, _error, id) => [{ type: "Caisse", id }],
    }),

    createCaisse: builder.mutation<Caisse, Partial<Caisse>>({
      query: (body) => ({
        url: "/",
        method: "POST",
        body,
      }),
      transformResponse: (response: any) => response.caisse ?? response,
      invalidatesTags: [{ type: "Caisse", id: "LIST" }],
    }),

    updateCaisse: builder.mutation<
      Caisse,
      { id: string; data: Partial<Caisse> }
    >({
      query: ({ id, data }) => ({
        url: `/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: any) => response.caisse ?? response,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Caisse", id },
        { type: "Caisse", id: "LIST" },
      ],
    }),

    alimenterCaisse: builder.mutation<
      any,
      { caisseId: string; chequeId: string; montant: number; observations?: string }
    >({
      query: ({ caisseId, chequeId, montant, observations }) => ({
        url: `/${caisseId}/alimenter`,
        method: "POST",
        body: { caisseId, chequeId, montant, observations },
      }),
      invalidatesTags: (_res, _err, { caisseId }) => [
        { type: "Caisse", id: caisseId },
        { type: "Caisse", id: "LIST" },
      ],
    }),

    retirerCaisse: builder.mutation<
      any,
      { caisseId: string; montant: number; observations?: string }
    >({
      query: ({ caisseId, montant, observations }) => ({
        url: `/${caisseId}/retirer`,
        method: "POST",
        body: { caisseId, montant, observations },
      }),
      invalidatesTags: (_res, _err, { caisseId }) => [
        { type: "Caisse", id: caisseId },
        { type: "Caisse", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetCaissesQuery,
  useGetCaisseByIdQuery,
  useCreateCaisseMutation,
  useUpdateCaisseMutation,
  useAlimenterCaisseMutation,
  useRetirerCaisseMutation,
} = caisseApiSlice;
