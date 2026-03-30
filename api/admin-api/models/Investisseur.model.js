import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Investisseur = sequelize.define(
  "Investisseur",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    nom: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { len: [2, 150] },
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: { isEmail: true },
    },
    numero: {
      // Numéro de contact ou identifiant interne fourni par l'investisseur
      type: DataTypes.STRING,
      allowNull: false,
      validate: { len: [3, 60] },
    },
    pourcentageBeneficiaire: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100,
      },
    },
    statut: {
      type: DataTypes.ENUM("actif", "inactif"),
      allowNull: false,
      defaultValue: "actif",
    },
  },
  {
    tableName: "Investisseurs",
    timestamps: true,
    indexes: [
      { fields: ["email"] },
      { fields: ["numero"] },
      { fields: ["pourcentageBeneficiaire"] },
      { fields: ["statut"] },
    ],
  }
);

export default Investisseur;
