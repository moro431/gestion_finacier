import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const VenteLigne = sequelize.define(
  "VenteLigne",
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
    purete: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    prixUnitaire: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    montantLigne: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    coutRevient: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    marge: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    venteId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Ventes",
        key: "id",
      },
    },
    stockLotId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "StockLots",
        key: "id",
      },
    },
  },
  {
    tableName: "VenteLignes",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["venteId"] },
      { fields: ["stockLotId"] },
    ],
  }
);

export default VenteLigne;
