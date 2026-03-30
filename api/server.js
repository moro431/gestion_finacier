import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";

import sequelize from "./admin-api/db/sequelize.js";
import { associateModels, ownableModels } from "./admin-api/models/index.model.new.js";
import User from "./admin-api/models/user.model.js";
import createDefaultUserIfNone from "./admin-api/utils/initDefaultUser.js";

import userRouter from "./admin-api/routes/user.route.js";
import authRouter from "./admin-api/routes/auth.route.js";
import banqueRouter from "./admin-api/routes/banque.route.js";
import chequeRouter from "./admin-api/routes/cheque.route.js";
import caisseRouter from "./admin-api/routes/caisse.route.js";
import demandeDepenseRouter from "./admin-api/routes/demandeDepense.route.js";
import factureRouter from "./admin-api/routes/facture.route.js";
import paiementRouter from "./admin-api/routes/paiement.route.js";
import salaireRouter from "./admin-api/routes/salaire.route.js";
import demandeurRouter from "./admin-api/routes/demandeur.route.js";
import investisseurRouter from "./admin-api/routes/investisseur.route.js";
import compteBancaireRouter from "./admin-api/routes/compteBancaire.route.js";
import mouvementCompteRouter from "./admin-api/routes/mouvementCompte.route.js";
import stockRouter from "./admin-api/routes/stock.route.js";
import dashboardRouter from "./admin-api/routes/dashboard.route.js";
import { backfillLegacyOwnership } from "./admin-api/utils/ownership.js";

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const corsOptions = {
  origin: [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3003",
    "http://localhost:3004",
    "http://localhost:8000",
  ],
  credentials: true,
};

(async () => {
  try {
    associateModels();
    console.log("✅ Financial models associations loaded!");

    await sequelize.authenticate();
    console.log("✅ Connected to PostgreSQL!");
  } catch (error) {
    console.error("❌ Unable to connect to PostgreSQL:", error);
  }
})();

(async () => {
  try {
    await sequelize.sync({ alter: true });
    console.log("✅ Database sync completed!");
    await backfillLegacyOwnership(User, ownableModels);
    await createDefaultUserIfNone();
  } catch (err) {
    console.error("Error during DB sync/init:", err);
  }
})();

const PORT = process.env.PORT || 5021;

app.use(express.urlencoded({ extended: false }));
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

app.use("/api/user", userRouter);
app.use("/api/auth", authRouter);

app.use("/api/banques", banqueRouter);
app.use("/api/cheques", chequeRouter);
app.use("/api/caisses", caisseRouter);
app.use("/api/demandes", demandeDepenseRouter);
app.use("/api/factures", factureRouter);
app.use("/api/paiements", paiementRouter);
app.use("/api/salaires", salaireRouter);
app.use("/api/demandeurs", demandeurRouter);
app.use("/api/investisseurs", investisseurRouter);
app.use("/api/comptes-bancaires", compteBancaireRouter);
app.use("/api/mouvements-comptes", mouvementCompteRouter);
app.use("/api/stock", stockRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
  });
});

const clientDistPath = path.join(__dirname, "../client/dist");
app.use(express.static(clientDistPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"), (err) => {
    if (err) {
      console.error("Error serving index.html:", err);
      res.status(500).send("Internal Server Error");
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port:${PORT}`);
});
