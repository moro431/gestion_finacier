import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export interface Banque {
  id: string;
  nom: string;
  numeroCompte: string;
  telephone?: string | null;
  adresse?: string | null;
  responsable?: string | null;
  statut?: "actif" | "inactif" | "suspendu" | string;
  createdAt?: string;
}

export const banqueApiSlice = createApi({
  reducerPath: "banqueApi",
  tagTypes: ["Banque"],
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/banques",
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
    getBanques: builder.query<{ total: number; banques: Banque[] }, void>({
      query: () => "/",
      providesTags: (result) =>
        result?.banques
          ? [
              ...result.banques.map(({ id }) => ({
                type: "Banque" as const,
                id,
              })),
              { type: "Banque" as const, id: "LIST" },
            ]
          : [{ type: "Banque" as const, id: "LIST" }],
    }),

    getBanqueById: builder.query<Banque, string>({
      query: (id) => `/${id}`,
      transformResponse: (response: any) => response.banque ?? response,
      providesTags: (_result, _error, id) => [{ type: "Banque", id }],
    }),

    createBanque: builder.mutation<Banque, Partial<Banque>>({
      query: (body) => ({
        url: "/",
        method: "POST",
        body,
      }),
      transformResponse: (response: any) => response.banque ?? response,
      invalidatesTags: [{ type: "Banque", id: "LIST" }],
    }),

    updateBanque: builder.mutation<
      Banque,
      { id: string; data: Partial<Banque> }
    >({
      query: ({ id, data }) => ({
        url: `/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: any) => response.banque ?? response,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Banque", id },
        { type: "Banque", id: "LIST" },
      ],
    }),

    deleteBanque: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Banque", id },
        { type: "Banque", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetBanquesQuery,
  useGetBanqueByIdQuery,
  useCreateBanqueMutation,
  useUpdateBanqueMutation,
  useDeleteBanqueMutation,
} = banqueApiSlice;
