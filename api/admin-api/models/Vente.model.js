import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Vente = sequelize.define(
  "Vente",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroVente: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 80],
      },
    },
    dateVente: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    clientNom: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [2, 180],
      },
    },
    destination: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    statut: {
      type: DataTypes.ENUM("brouillon", "confirmee", "encaissee", "annulee"),
      allowNull: false,
      defaultValue: "confirmee",
    },
    devise: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "UM",
    },
    montantBrut: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    frais: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    montantNet: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    montantEncaisse: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    resteAEncaisser: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    coutRevient: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    margeBrute: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    distributionInvestisseur: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Sites",
        key: "id",
      },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockLocations",
        key: "id",
      },
    },
    contratFinancementId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "ContratFinancements",
        key: "id",
      },
    },
  },
  {
    tableName: "Ventes",
    timestamps: true,
    indexes: [
      { fields: ["numeroVente"] },
      { fields: ["dateVente"] },
      { fields: ["statut"] },
      { fields: ["siteId"] },
      { fields: ["locationId"] },
    ],
  }
);

export default Vente;
