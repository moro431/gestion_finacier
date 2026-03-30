import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Banque = sequelize.define(
  "Banque",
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
        len: [2, 100],
      },
    },
    numeroCompte: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: false,
    },
    adresse: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    telephone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    statut: {
      type: DataTypes.ENUM("actif", "inactif", "suspendu"),
      defaultValue: "actif",
    },
  },
  {
    tableName: "Banques",
    timestamps: true,
    indexes: [
      {
        fields: ["nom"],
      },
      {
        fields: ["numeroCompte"],
      },
    ],
  }
);

export default Banque;
