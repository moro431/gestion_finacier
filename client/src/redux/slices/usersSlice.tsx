import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RootState } from "../store";

export const usersSlice = createApi({
  reducerPath: "usersSlice",
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5021/api/user", // Base URL for the API
    credentials: "include", // Include credentials for session cookies
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.user?.token; // Access token from global state
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["User"], // Tags for invalidating or refreshing data
  endpoints: (builder) => ({
    // Query to fetch all users
    getAllUsers: builder.query({
      query: () => ({
        url: "/all",
        method: "GET",
      }),
      providesTags: ["User"], // Cache the list of users
    }),

    // Mutation to create a new user
    createUser: builder.mutation({
      query: (newUser) => ({
        url: "/create",
        method: "POST",
        body: newUser,
      }),
      invalidatesTags: ["User"], // Invalidate user cache after creation
    }),

    // Mutation to update an existing user
    updateUser: builder.mutation({
      query: ({ id, ...updatedUser }) => ({
        url: `/update/${id}`,
        method: "PUT",
        body: updatedUser,
      }),
      invalidatesTags: ["User"], // Invalidate user cache after update
    }),

    // Mutation to delete a user
    deleteUser: builder.mutation({
      query: (id) => ({
        url: `/delete/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["User"], // Invalidate user cache after deletion
    }),

    // Query to fetch details of a specific user
    getUserDetails: builder.query({
      query: (id) => ({
        url: `/user/${id}`,
        method: "GET",
      }),
      providesTags: ["User"], // Cache the user details
    }),
  }),
});

export const {
  useGetAllUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useGetUserDetailsQuery,
} = usersSlice;
