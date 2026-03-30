import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const InventoryAdjustment = sequelize.define(
  "InventoryAdjustment",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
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
    quantiteSysteme: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    quantitePhysique: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    ecart: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      defaultValue: 0,
    },
    motif: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    inventoryCountId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "InventoryCounts",
        key: "id",
      },
    },
    stockLotId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockLots",
        key: "id",
      },
    },
  },
  {
    tableName: "InventoryAdjustments",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["inventoryCountId"] },
      { fields: ["stockLotId"] },
      { fields: ["itemType", "itemId"] },
    ],
  }
);

export default InventoryAdjustment;
