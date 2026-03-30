import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockLocation = sequelize.define(
  "StockLocation",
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
        len: [2, 50],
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
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    statut: {
      type: DataTypes.ENUM("actif", "ferme", "suspendu"),
      allowNull: false,
      defaultValue: "actif",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    tableName: "StockLocations",
    timestamps: true,
    indexes: [
      { fields: ["code"] },
      { fields: ["nom"] },
      { fields: ["type"] },
      { fields: ["responsable"] },
      { fields: ["statut"] },
      { fields: ["siteId"] },
    ],
  }
);

export default StockLocation;
