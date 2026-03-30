import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";
import { Investisseur } from "./investisseurSlice";
import { Banque } from "./banqueSlice";

export interface CompteBancaire {
  id: string;
  numeroCompte: string;
  solde: number;
  statut?: "actif" | "suspendu" | "ferme" | string;
  banqueId: string;
  investisseurId: string;
  banque?: Banque;
  investisseur?: Investisseur | null;
  createdAt?: string;
}

export const compteBancaireApi = createApi({
  reducerPath: "compteBancaireApi",
  tagTypes: ["CompteBancaire"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/comptes-bancaires",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getComptes: builder.query<CompteBancaire[], void>({
      query: () => "/",
      transformResponse: (res: any) => res.comptes ?? res,
      providesTags: (result) =>
        result
          ? [
              ...result.map((c) => ({ type: "CompteBancaire" as const, id: c.id })),
              { type: "CompteBancaire" as const, id: "LIST" },
            ]
          : [{ type: "CompteBancaire" as const, id: "LIST" }],
    }),
    createCompte: builder.mutation<CompteBancaire, Partial<CompteBancaire>>({
      query: (body) => ({ url: "/", method: "POST", body }),
      transformResponse: (res: any) => res.compte ?? res,
      invalidatesTags: [{ type: "CompteBancaire", id: "LIST" }],
    }),
    updateCompte: builder.mutation<
      CompteBancaire,
      { id: string; data: Partial<CompteBancaire> }
    >({
      query: ({ id, data }) => ({ url: `/${id}`, method: "PUT", body: data }),
      transformResponse: (res: any) => res.compte ?? res,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "CompteBancaire", id },
        { type: "CompteBancaire", id: "LIST" },
      ],
    }),
    deleteCompte: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [
        { type: "CompteBancaire", id },
        { type: "CompteBancaire", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetComptesQuery,
  useCreateCompteMutation,
  useUpdateCompteMutation,
  useDeleteCompteMutation,
} = compteBancaireApi;
