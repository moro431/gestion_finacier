import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface CurrentUser {
  id: string;
  username: string;
  email: string;
  role: string;
}

interface UserState {
  currentUser: CurrentUser | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

const storedUser = localStorage.getItem('current_user');

const initialState: UserState = {
  currentUser: storedUser ? (JSON.parse(storedUser) as CurrentUser) : null,
  token: localStorage.getItem('access_token') || null,
  isLoading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (
      state,
      action: PayloadAction<{ user: CurrentUser; token: string }>
    ) => {
      state.currentUser = action.payload.user;
      state.token = action.payload.token;
      state.isLoading = false;
      state.error = null;
      localStorage.setItem('access_token', action.payload.token);
      localStorage.setItem('current_user', JSON.stringify(action.payload.user));
    },

    clearUser: (state) => {
      state.currentUser = null;
      state.token = null;
      state.isLoading = false;
      state.error = null;
      localStorage.removeItem('access_token');
      localStorage.removeItem('current_user');
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },

    updateUser: (state, action: PayloadAction<Partial<CurrentUser>>) => {
      if (state.currentUser) {
        state.currentUser = {
          ...state.currentUser,
          ...action.payload,
        };
      }
    },
  },
});

// Actions
export const {
  setUser,
  clearUser,
  setLoading,
  setError,
  updateUser,
} = userSlice.actions;

// Selectors
export const selectCurrentUser = (state: { user: UserState }) =>
  state.user.currentUser;
export const selectToken = (state: { user: UserState }) => state.user.token;
export const selectLoading = (state: { user: UserState }) =>
  state.user.isLoading;
export const selectError = (state: { user: UserState }) => state.user.error;

// Reducer
export default userSlice.reducer;
