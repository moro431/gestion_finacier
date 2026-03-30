import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface MouvementCompte {
  id: string;
  type: "ENTREE" | "RETRAIT" | string;
  montant: number;
  dateOperation: string;
  description?: string | null;
  compteId: string;
  investisseurFluxType?: "apport" | "retour" | "neutre" | string | null;
  destinationType?: "personne" | "caisse" | "autre";
  caisseId?: string | null;
  destinataireNom?: string | null;
  destinataireContact?: string | null;
  soldeAvant?: number;
  soldeApres?: number;
  caisse?: {
    id: string;
    nom: string;
  } | null;
}

export interface CreateMouvementCompteResponse {
  mouvement: MouvementCompte;
  solde: number;
}

export const mouvementCompteApi = createApi({
  reducerPath: "mouvementCompteApi",
  tagTypes: ["MouvementCompte"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/mouvements-comptes",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getMouvementsByCompte: builder.query<MouvementCompte[], string>({
      query: (compteId) => `/?compteId=${compteId}`,
      transformResponse: (res: any) => res.mouvements ?? res,
      providesTags: (result, _e, compteId) =>
        result
          ? [
              ...result.map((m) => ({ type: "MouvementCompte" as const, id: m.id })),
              { type: "MouvementCompte" as const, id: `LIST-${compteId}` },
            ]
          : [{ type: "MouvementCompte", id: `LIST-${compteId}` }],
    }),
    createMouvement: builder.mutation<
      CreateMouvementCompteResponse,
      Partial<MouvementCompte> & { compteId: string }
    >({
      query: (body) => ({ url: "/", method: "POST", body }),
      transformResponse: (res: any) => ({
        mouvement: res?.mouvement ?? res,
        solde: Number(res?.solde ?? res?.mouvement?.soldeApres ?? 0),
      }),
      invalidatesTags: (_r, _e, arg) => [
        { type: "MouvementCompte", id: `LIST-${arg.compteId}` },
      ],
    }),
  }),
});

export const { useGetMouvementsByCompteQuery, useCreateMouvementMutation } =
  mouvementCompteApi;
