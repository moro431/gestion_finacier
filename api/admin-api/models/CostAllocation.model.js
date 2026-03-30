import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const CostAllocation = sequelize.define(
  "CostAllocation",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sourceType: {
      type: DataTypes.ENUM(
        "demande",
        "salaire",
        "paiement_salaire",
        "stock_movement",
        "maintenance",
        "autre"
      ),
      allowNull: false,
    },
    sourceId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    categorieCout: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    montant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    dateAffectation: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Sites",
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
    tableName: "CostAllocations",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["sourceType", "sourceId"] },
      { fields: ["siteId"] },
      { fields: ["productionBatchId"] },
      { fields: ["dateAffectation"] },
    ],
  }
);

export default CostAllocation;
