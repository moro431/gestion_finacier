import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface Cheque {
  id: string;
  numeroCheque: string;
  montant: number | string;
  montantUtilise?: number | string;
  dateEmission: string;
  dateEncaissement?: string | null;
  description?: string | null;
  statut: "en_attente" | "encaisse" | "rejete" | "expire" | string;
  typeSource?: string | null;
  banqueId: string;
  compteId?: string | null;
  banque?: {
    id: string;
    nom: string;
    numeroCompte: string;
  };
  compte?: {
    id: string;
    numeroCompte: string;
    statut?: string;
    banqueId?: string;
  } | null;
  createdAt?: string;
  montantDisponible?: number;
}

export interface ChequeListResponse {
  total: number;
  page: number;
  limit: number;
  pages: number;
  cheques: Cheque[];
}

export const chequeApiSlice = createApi({
  reducerPath: "chequeApi",
  tagTypes: ["Cheque", "ChequeAvailable"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/cheques",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getCheques: builder.query<
      ChequeListResponse,
      { banqueId?: string; statut?: string; page?: number; limit?: number }
    >({
      query: ({ banqueId, statut, page = 1, limit = 10 }) => {
        const params = new URLSearchParams();
        if (banqueId) params.append("banqueId", banqueId);
        if (statut) params.append("statut", statut);
        params.append("page", String(page));
        params.append("limit", String(limit));
        const qs = params.toString();
        return `/?${qs}`;
      },
      providesTags: (result) =>
        result?.cheques
          ? [
              ...result.cheques.map(({ id }) => ({
                type: "Cheque" as const,
                id,
              })),
              { type: "Cheque" as const, id: "LIST" },
            ]
          : [{ type: "Cheque" as const, id: "LIST" }],
    }),

    getAvailableCheques: builder.query<
      { total: number; cheques: (Cheque & { montantDisponible: number })[] },
      void
    >({
      query: () => "/disponible/list",
      providesTags: [{ type: "ChequeAvailable", id: "LIST" }],
    }),

    createCheque: builder.mutation<Cheque, Partial<Cheque>>({
      query: (body) => ({
        url: "/",
        method: "POST",
        body,
      }),
      transformResponse: (response: any) => response.cheque ?? response,
      invalidatesTags: [
        { type: "Cheque", id: "LIST" },
        { type: "ChequeAvailable", id: "LIST" },
      ],
    }),

    updateChequeStatus: builder.mutation<
      Cheque,
      { id: string; statut: string; dateEncaissement?: string }
    >({
      query: ({ id, statut, dateEncaissement }) => ({
        url: `/${id}/status`,
        method: "PUT",
        body: { statut, dateEncaissement },
      }),
      transformResponse: (response: any) => response.cheque ?? response,
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Cheque", id },
        { type: "Cheque", id: "LIST" },
        { type: "ChequeAvailable", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetChequesQuery,
  useGetAvailableChequesQuery,
  useCreateChequeMutation,
  useUpdateChequeStatusMutation,
} = chequeApiSlice;
