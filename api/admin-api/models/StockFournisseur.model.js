import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockFournisseur = sequelize.define(
  "StockFournisseur",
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
        len: [2, 120],
      },
    },
    contact: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    specialite: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    termesPaiement: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "StockFournisseurs",
    timestamps: true,
    indexes: [
      { fields: ["nom"] },
      { fields: ["specialite"] },
    ],
  }
);

export default StockFournisseur;
