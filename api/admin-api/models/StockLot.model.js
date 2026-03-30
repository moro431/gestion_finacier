import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockLot = sequelize.define(
  "StockLot",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 80],
      },
    },
    itemType: {
      type: DataTypes.ENUM("matiere", "equipement", "fourniture"),
      allowNull: false,
      defaultValue: "matiere",
    },
    itemId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    origineType: {
      type: DataTypes.ENUM("production", "achat", "transfert", "transformation", "ajustement"),
      allowNull: false,
      defaultValue: "production",
    },
    origineId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    quantiteInitiale: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0.001,
      },
    },
    quantiteDisponible: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    uniteMesure: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "kg",
    },
    qualite: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    purete: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    coutUnitaire: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    coutTotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    statut: {
      type: DataTypes.ENUM("ouvert", "epuise", "bloque"),
      allowNull: false,
      defaultValue: "ouvert",
    },
    dateEntree: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockLocations",
        key: "id",
      },
    },
    productionBatchId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "ProductionBatches",
        key: "id",
      },
    },
  },
  {
    tableName: "StockLots",
    timestamps: true,
    indexes: [
      { fields: ["code"] },
      { fields: ["itemType", "itemId"] },
      { fields: ["locationId"] },
      { fields: ["productionBatchId"] },
      { fields: ["statut"] },
      { fields: ["dateEntree"] },
    ],
  }
);

export default StockLot;
