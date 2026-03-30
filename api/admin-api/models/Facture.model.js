import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Facture = sequelize.define(
  "Facture",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroFacture: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    dateFacture: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    dateEcheance: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    montant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        isDecimal: true,
        min: 0.01,
      },
    },
    tva: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    montantTotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        isDecimal: true,
      },
    },
    montantPaye: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        isDecimal: true,
        min: 0,
      },
    },
    statut: {
      type: DataTypes.ENUM("brouillon", "emise", "payee", "partiellement_payee", "annulee"),
      defaultValue: "brouillon",
    },
    nomFournisseur: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    adresseFournisseur: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    ficheDocument: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Chemin du fichier PDF/image",
    },
    observations: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    demandeId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "DemandeDepenses",
        key: "id",
      },
    },
  },
  {
    tableName: "Factures",
    timestamps: true,
    indexes: [
      {
        fields: ["numeroFacture"],
      },
      {
        fields: ["demandeId"],
      },
      {
        fields: ["statut"],
      },
    ],
  }
);

export default Facture;
