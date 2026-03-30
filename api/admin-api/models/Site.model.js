import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Site = sequelize.define(
  "Site",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        len: [2, 40],
      },
    },
    nom: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [2, 150],
      },
    },
    type: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    statut: {
      type: DataTypes.ENUM("actif", "ferme", "suspendu"),
      allowNull: false,
      defaultValue: "actif",
    },
    dateOuverture: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    dateFermeture: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    region: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "Sites",
    timestamps: true,
    indexes: [
      { fields: ["code"] },
      { fields: ["nom"] },
      { fields: ["type"] },
      { fields: ["statut"] },
    ],
  }
);

export default Site;
