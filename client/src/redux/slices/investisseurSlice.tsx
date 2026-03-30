import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface Investisseur {
  id: string;
  nom: string;
  numero: string;
  pourcentageBeneficiaire: number | string;
  statut: "actif" | "inactif" | string;
  createdAt?: string;
  finance?: {
    nombreComptes: number;
    totalInvesti: number;
    totalRetourne: number;
    restantARendre: number;
    totalSoldeActuel: number;
    capitalEnCours: number;
    resultatBrut: number;
    tauxRecouvrement: number;
    statutResultat: "beneficiaire" | "perte" | "equilibre" | string;
    estBeneficiaire: boolean;
    estEnPerte: boolean;
    comptes?: Array<{
      compteId: string;
      numeroCompte: string;
      soldeActuel: number;
      capitalEnCours: number;
      apportOuverture: number;
      totalApportsMouvements: number;
      totalInvesti: number;
      totalRetourne: number;
      restantARendre: number;
      resultatBrut: number;
      tauxRecouvrement: number;
      statutResultat: "beneficiaire" | "perte" | "equilibre" | string;
      estBeneficiaire: boolean;
      estEnPerte: boolean;
    }>;
  };
}

export const investisseurApi = createApi({
  reducerPath: "investisseurApi",
  tagTypes: ["Investisseur"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/investisseurs",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getInvestisseurs: builder.query<Investisseur[], void>({
      query: () => "/",
      transformResponse: (res: any) => res.investisseurs ?? res,
      providesTags: (result) =>
        result
          ? [
              ...result.map((i) => ({ type: "Investisseur" as const, id: i.id })),
              { type: "Investisseur" as const, id: "LIST" },
            ]
          : [{ type: "Investisseur" as const, id: "LIST" }],
    }),
    createInvestisseur: builder.mutation<Investisseur, Partial<Investisseur>>({
      query: (body) => ({ url: "/", method: "POST", body }),
      transformResponse: (res: any) => res.investisseur ?? res,
      invalidatesTags: [{ type: "Investisseur", id: "LIST" }],
    }),
    updateInvestisseur: builder.mutation<
      Investisseur,
      { id: string; data: Partial<Investisseur> }
    >({
      query: ({ id, data }) => ({ url: `/${id}`, method: "PUT", body: data }),
      transformResponse: (res: any) => res.investisseur ?? res,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Investisseur", id },
        { type: "Investisseur", id: "LIST" },
      ],
    }),
    deleteInvestisseur: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [
        { type: "Investisseur", id },
        { type: "Investisseur", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetInvestisseursQuery,
  useCreateInvestisseurMutation,
  useUpdateInvestisseurMutation,
  useDeleteInvestisseurMutation,
} = investisseurApi;
