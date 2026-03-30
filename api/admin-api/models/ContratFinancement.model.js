import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const ContratFinancement = sequelize.define(
  "ContratFinancement",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroContrat: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 80],
      },
    },
    typeSource: {
      type: DataTypes.ENUM("investisseur", "fonds_propres"),
      allowNull: false,
      defaultValue: "investisseur",
    },
    typeContrat: {
      type: DataTypes.ENUM("murabaha", "avance", "capital_interne"),
      allowNull: false,
      defaultValue: "murabaha",
    },
    dateDebut: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    dateFin: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    principalAutorise: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    margeFixe: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    pourcentageProfit: {
      type: DataTypes.DECIMAL(7, 4),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    statut: {
      type: DataTypes.ENUM("actif", "termine", "suspendu"),
      allowNull: false,
      defaultValue: "actif",
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    investisseurId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Investisseurs",
        key: "id",
      },
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Sites",
        key: "id",
      },
    },
  },
  {
    tableName: "ContratFinancements",
    timestamps: true,
    indexes: [
      { fields: ["numeroContrat"] },
      { fields: ["typeSource"] },
      { fields: ["typeContrat"] },
      { fields: ["statut"] },
      { fields: ["investisseurId"] },
      { fields: ["siteId"] },
    ],
  }
);

export default ContratFinancement;
