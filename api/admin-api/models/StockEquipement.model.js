import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockEquipement = sequelize.define(
  "StockEquipement",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    nom: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [2, 150],
      },
    },
    type: {
      type: DataTypes.ENUM("excavatrice", "foreuse", "convoyeur", "vehicule", "outil"),
      allowNull: false,
      defaultValue: "outil",
    },
    numeroSerie: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    dateAcquisition: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    valeurAcquisition: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    valeurActuelle: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    statut: {
      type: DataTypes.ENUM("actif", "maintenance", "hors_service"),
      allowNull: false,
      defaultValue: "actif",
    },
    siteAffectation: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    heuresUtilisation: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    heuresDepuisMaintenance: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    derniereMaintenanceAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    prochaineMaintenancePrevueAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    maintenanceIntervalHeures: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 500,
      validate: {
        min: 1,
      },
    },
    maintenanceIntervalJours: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 180,
      validate: {
        min: 1,
      },
    },
    notesMaintenance: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "StockEquipements",
    timestamps: true,
    indexes: [
      { fields: ["nom"] },
      { fields: ["numeroSerie"] },
      { fields: ["type"] },
      { fields: ["statut"] },
      { fields: ["siteAffectation"] },
    ],
  }
);

export default StockEquipement;
