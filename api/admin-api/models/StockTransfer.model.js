import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockTransfer = sequelize.define(
  "StockTransfer",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    reference: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 80],
      },
    },
    dateTransfert: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    quantite: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0.001,
      },
    },
    uniteMesure: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "kg",
    },
    transportCost: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    transporteur: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    validatedBy: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    statut: {
      type: DataTypes.ENUM("enregistre", "valide", "annule"),
      allowNull: false,
      defaultValue: "valide",
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    stockLotId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockLots",
        key: "id",
      },
    },
    sourceLocationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockLocations",
        key: "id",
      },
    },
    destinationLocationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockLocations",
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
    tableName: "StockTransfers",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["reference"] },
      { fields: ["dateTransfert"] },
      { fields: ["stockLotId"] },
      { fields: ["sourceLocationId"] },
      { fields: ["destinationLocationId"] },
      { fields: ["siteId"] },
      { fields: ["statut"] },
    ],
  }
);

export default StockTransfer;
