import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const TransformationBatch = sequelize.define(
  "TransformationBatch",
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
    typeTransformation: {
      type: DataTypes.ENUM("brut_vers_raffine", "tri", "fusion", "autre"),
      allowNull: false,
      defaultValue: "brut_vers_raffine",
    },
    dateTransformation: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    inputQuantite: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0.001,
      },
    },
    outputQuantite: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    perteQuantite: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    pertePct: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    coutTransformation: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    statut: {
      type: DataTypes.ENUM("brouillon", "valide"),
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
    locationDestinationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockLocations",
        key: "id",
      },
    },
  },
  {
    tableName: "TransformationBatches",
    timestamps: true,
    indexes: [
      { fields: ["reference"] },
      { fields: ["dateTransformation"] },
      { fields: ["siteId"] },
      { fields: ["locationId"] },
      { fields: ["locationDestinationId"] },
    ],
  }
);

export default TransformationBatch;
