import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const InventoryCount = sequelize.define(
  "InventoryCount",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    dateInventaire: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    statut: {
      type: DataTypes.ENUM("brouillon", "valide"),
      allowNull: false,
      defaultValue: "brouillon",
    },
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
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
  },
  {
    tableName: "InventoryCounts",
    timestamps: true,
    indexes: [
      { fields: ["dateInventaire"] },
      { fields: ["statut"] },
      { fields: ["locationId"] },
    ],
  }
);

export default InventoryCount;
