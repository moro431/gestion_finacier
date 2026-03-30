import { combineReducers, configureStore } from "@reduxjs/toolkit"
import { authSlice } from "./slices/authSlice"
import userReducer from "./slices/userSlice"
import configurationReducer from "./slices/configurationSlice"
import storage from "redux-persist/lib/storage"
import { persistReducer, persistStore } from "redux-persist"
import { usersSlice } from "./slices/usersSlice"
import { banqueApiSlice } from "./slices/banqueSlice"
import { caisseApiSlice } from "./slices/caisseSlice"
import { chequeApiSlice } from "./slices/chequeSlice"
import { demandeurApi } from "./slices/demandeurSlice"
import { demandeDepenseApi } from "./slices/demandeDepenseSlice"
import { investisseurApi } from "./slices/investisseurSlice"
import { compteBancaireApi } from "./slices/compteBancaireSlice"
import { mouvementCompteApi } from "./slices/mouvementCompteSlice"
import { salaireApi } from "./slices/salaireSlice"
import { stockApiSlice } from "./slices/stockSlice"
import { dashboardApi } from "./slices/dashboardSlice"

const rootReducer = combineReducers({
  [authSlice.reducerPath]: authSlice.reducer,
  [usersSlice.reducerPath]: usersSlice.reducer,
  [banqueApiSlice.reducerPath]: banqueApiSlice.reducer,
  [caisseApiSlice.reducerPath]: caisseApiSlice.reducer,
  [chequeApiSlice.reducerPath]: chequeApiSlice.reducer,
  [demandeurApi.reducerPath]: demandeurApi.reducer,
  [demandeDepenseApi.reducerPath]: demandeDepenseApi.reducer,
  [investisseurApi.reducerPath]: investisseurApi.reducer,
  [compteBancaireApi.reducerPath]: compteBancaireApi.reducer,
  [mouvementCompteApi.reducerPath]: mouvementCompteApi.reducer,
  [salaireApi.reducerPath]: salaireApi.reducer,
  [stockApiSlice.reducerPath]: stockApiSlice.reducer,
  [dashboardApi.reducerPath]: dashboardApi.reducer,
  user: userReducer,
  configuration: configurationReducer,
})

const persistConfig = {
  key: "root",
  storage,
  version: 1,
}

const persistedReducer = persistReducer(persistConfig, rootReducer)

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false })
      .concat(authSlice.middleware)
      .concat(usersSlice.middleware)
      .concat(banqueApiSlice.middleware)
      .concat(caisseApiSlice.middleware)
      .concat(chequeApiSlice.middleware)
      .concat(demandeurApi.middleware)
      .concat(demandeDepenseApi.middleware)
      .concat(investisseurApi.middleware)
      .concat(compteBancaireApi.middleware)
      .concat(mouvementCompteApi.middleware)
      .concat(salaireApi.middleware)
      .concat(stockApiSlice.middleware)
      .concat(dashboardApi.middleware)
})

export const persistor = persistStore(store)
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
