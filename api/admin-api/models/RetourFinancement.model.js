import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const RetourFinancement = sequelize.define(
  "RetourFinancement",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    dateRetour: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    montantPrincipal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    montantMarge: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    montantTotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    contratFinancementId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "ContratFinancements",
        key: "id",
      },
    },
    mouvementCompteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "MouvementComptes",
        key: "id",
      },
    },
  },
  {
    tableName: "RetourFinancements",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["dateRetour"] },
      { fields: ["contratFinancementId"] },
      { fields: ["mouvementCompteId"] },
    ],
  }
);

export default RetourFinancement;
