import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Salaire = sequelize.define(
  "Salaire",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    mois: {
      // Format YYYY-MM
      type: DataTypes.STRING(7),
      allowNull: false,
      validate: {
        is: /^\d{4}-\d{2}$/,
      },
    },
    montantBrut: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    deductions: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    montantNet: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    montantPaye: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    montantRestant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    montantAjouteDepuisAncien: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    statut: {
      type: DataTypes.ENUM("brouillon", "en_attente", "approuve", "paye"),
      defaultValue: "brouillon",
    },
    demandeurId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Demandeurs",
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
    tableName: "Salaires",
    timestamps: true,
    indexes: [
      { fields: ["mois"] },
      { fields: ["demandeurId"] },
      { fields: ["siteId"] },
    ],
  }
);

export default Salaire;
