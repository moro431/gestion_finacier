import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockMatiere = sequelize.define(
  "StockMatiere",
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
    type: {
      type: DataTypes.ENUM("mineral", "minerai", "gemme", "autre"),
      allowNull: false,
      defaultValue: "minerai",
    },
    uniteMesure: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "tonnes",
    },
    qualite: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    siteExtraction: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    stockActuel: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    stockMinimum: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    prixUnitaireEstime: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
  },
  {
    tableName: "StockMatieres",
    timestamps: true,
    indexes: [
      { fields: ["nom"] },
      { fields: ["type"] },
      { fields: ["siteExtraction"] },
    ],
  }
);

export default StockMatiere;
