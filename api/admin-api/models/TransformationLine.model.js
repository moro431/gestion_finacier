import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const TransformationLine = sequelize.define(
  "TransformationLine",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sens: {
      type: DataTypes.ENUM("input", "output", "perte", "rejet"),
      allowNull: false,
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
    quantite: {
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
    purete: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    transformationBatchId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "TransformationBatches",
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
    tableName: "TransformationLines",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["transformationBatchId"] },
      { fields: ["stockLotId"] },
      { fields: ["sens"] },
    ],
  }
);

export default TransformationLine;
