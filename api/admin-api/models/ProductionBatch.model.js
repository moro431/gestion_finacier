import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const ProductionBatch = sequelize.define(
  "ProductionBatch",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    referenceLot: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [3, 80],
      },
    },
    dateProduction: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    quantiteBrute: {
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
    teneurEstimee: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    qualite: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    coutTotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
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
    statut: {
      type: DataTypes.ENUM("brouillon", "valide", "transforme", "vendu_partiel", "vendu"),
      allowNull: false,
      defaultValue: "valide",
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
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockLocations",
        key: "id",
      },
    },
    matiereId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockMatieres",
        key: "id",
      },
    },
  },
  {
    tableName: "ProductionBatches",
    timestamps: true,
    indexes: [
      { fields: ["referenceLot"] },
      { fields: ["dateProduction"] },
      { fields: ["siteId"] },
      { fields: ["locationId"] },
      { fields: ["matiereId"] },
      { fields: ["statut"] },
    ],
  }
);

export default ProductionBatch;
