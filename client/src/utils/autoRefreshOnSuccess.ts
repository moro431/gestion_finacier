import { message } from "antd";
import { banqueApiSlice } from "../redux/slices/banqueSlice";
import { caisseApiSlice } from "../redux/slices/caisseSlice";
import { chequeApiSlice } from "../redux/slices/chequeSlice";
import { compteBancaireApi } from "../redux/slices/compteBancaireSlice";
import { dashboardApi } from "../redux/slices/dashboardSlice";
import { demandeDepenseApi } from "../redux/slices/demandeDepenseSlice";
import { demandeurApi } from "../redux/slices/demandeurSlice";
import { investisseurApi } from "../redux/slices/investisseurSlice";
import { salaireApi } from "../redux/slices/salaireSlice";
import { stockApiSlice } from "../redux/slices/stockSlice";
import { usersSlice } from "../redux/slices/usersSlice";
import type { AppDispatch } from "../redux/store";

const REFRESH_DELAY_MS = 250;

const SKIP_REFRESH_MESSAGE_KEYWORDS = [
  "connexion",
  "inscription",
  "telechargement",
  "téléchargement",
  "reinitialisation",
  "réinitialisation",
];

let refreshTimer: number | null = null;

const extractContent = (args: unknown) => {
  if (typeof args === "string") {
    return args;
  }

  if (
    args &&
    typeof args === "object" &&
    "content" in args &&
    typeof args.content === "string"
  ) {
    return args.content;
  }

  return "";
};

const shouldSkipAutoRefresh = (content: string) => {
  const pathname = window.location.pathname.toLowerCase();

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname.startsWith("/password/reset/") ||
    pathname.startsWith("/finance/besoins") ||
    pathname.startsWith("/finance/salaires")
  ) {
    return true;
  }

  const normalizedContent = content.trim().toLowerCase();

  return SKIP_REFRESH_MESSAGE_KEYWORDS.some((keyword) =>
    normalizedContent.includes(keyword)
  );
};

const refreshApplicationData = (dispatch: AppDispatch) => {
  if (refreshTimer !== null) {
    window.clearTimeout(refreshTimer);
  }

  refreshTimer = window.setTimeout(() => {
    dispatch(usersSlice.util.invalidateTags(["User"]));
    dispatch(banqueApiSlice.util.invalidateTags([{ type: "Banque", id: "LIST" }]));
    dispatch(caisseApiSlice.util.invalidateTags([{ type: "Caisse", id: "LIST" }]));
    dispatch(
      chequeApiSlice.util.invalidateTags([
        { type: "Cheque", id: "LIST" },
        { type: "ChequeAvailable", id: "LIST" },
      ])
    );
    dispatch(
      demandeurApi.util.invalidateTags([
        { type: "Demandeur", id: "LIST" },
        { type: "DemandeurStats", id: "STATS" },
      ])
    );
    dispatch(demandeDepenseApi.util.invalidateTags([{ type: "Demande", id: "LIST" }]));
    dispatch(investisseurApi.util.invalidateTags([{ type: "Investisseur", id: "LIST" }]));
    dispatch(compteBancaireApi.util.invalidateTags([{ type: "CompteBancaire", id: "LIST" }]));
    dispatch(salaireApi.util.invalidateTags([{ type: "Salaire", id: "LIST" }]));
    dispatch(
      stockApiSlice.util.invalidateTags([
        { type: "StockOverview", id: "SUMMARY" },
        { type: "StockMatiere", id: "LIST" },
        { type: "StockEquipement", id: "LIST" },
        { type: "StockFourniture", id: "LIST" },
        { type: "StockFournisseur", id: "LIST" },
        { type: "StockMovement", id: "LIST" },
      ])
    );
    dispatch(dashboardApi.util.invalidateTags([{ type: "Dashboard", id: "PILOTAGE" }]));
  }, REFRESH_DELAY_MS);
};

export const initializeAutoRefreshOnSuccess = (dispatch: AppDispatch) => {
  if (typeof window === "undefined") {
    return;
  }

  const globalState = globalThis as typeof globalThis & {
    __autoRefreshOnSuccessInitialized?: boolean;
  };

  if (globalState.__autoRefreshOnSuccessInitialized) {
    return;
  }

  globalState.__autoRefreshOnSuccessInitialized = true;

  const originalSuccess = message.success.bind(message);

  message.success = ((args: unknown, ...rest: unknown[]) => {
    const result = originalSuccess(args as never, ...(rest as never[]));
    const content = extractContent(args);

    if (!shouldSkipAutoRefresh(content)) {
      refreshApplicationData(dispatch);
    }

    return result;
  }) as typeof message.success;
};
