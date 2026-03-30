import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface Demandeur {
  id: string;
  nom: string;
  prenom: string;
  telephone?: string | null;
  departement?: string | null;
  poste?: string | null;
  statut: "actif" | "inactif" | string;
  typeEmploye?: "demandeur" | "employe" | string;
  salaire?: number | string | null;
  methodePaiementSalaire?: "cheque" | "virement" | "especes" | "retrait_caisse" | string;
  createdAt?: string;
}

export const demandeurApi = createApi({
  reducerPath: "demandeurApi",
  tagTypes: ["Demandeur", "DemandeurStats"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/demandeurs",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getDemandeurs: builder.query<{ total: number; demandeurs: Demandeur[] }, void>({
      query: () => "/",
      providesTags: (result) =>
        result?.demandeurs
          ? [
              ...result.demandeurs.map(({ id }) => ({ type: "Demandeur" as const, id })),
              { type: "Demandeur" as const, id: "LIST" },
            ]
          : [{ type: "Demandeur" as const, id: "LIST" }],
    }),
    getDemandeurStats: builder.query<
      { stats: { totalDemandeurs: number; activeDemandeurs: number; inactiveDemandeurs: number } },
      void
    >({
      query: () => "/stats",
      providesTags: [{ type: "DemandeurStats", id: "STATS" }],
    }),
    createDemandeur: builder.mutation<Demandeur, Partial<Demandeur>>({
      query: (body) => ({ url: "/", method: "POST", body }),
      transformResponse: (res: any) => res.demandeur ?? res,
      invalidatesTags: [{ type: "Demandeur", id: "LIST" }, { type: "DemandeurStats", id: "STATS" }],
    }),
    updateDemandeur: builder.mutation<Demandeur, { id: string; data: Partial<Demandeur> }>({
      query: ({ id, data }) => ({ url: `/${id}`, method: "PUT", body: data }),
      transformResponse: (res: any) => res.demandeur ?? res,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Demandeur", id },
        { type: "Demandeur", id: "LIST" },
        { type: "DemandeurStats", id: "STATS" },
      ],
    }),
    deleteDemandeur: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [
        { type: "Demandeur", id },
        { type: "Demandeur", id: "LIST" },
        { type: "DemandeurStats", id: "STATS" },
      ],
    }),
  }),
});

export const {
  useGetDemandeursQuery,
  useGetDemandeurStatsQuery,
  useCreateDemandeurMutation,
  useUpdateDemandeurMutation,
  useDeleteDemandeurMutation,
} = demandeurApi;
