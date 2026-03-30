import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockFourniture = sequelize.define(
  "StockFourniture",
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
        len: [2, 150],
      },
    },
    categorie: {
      type: DataTypes.ENUM("carburant", "explosifs", "pieces", "consommables"),
      allowNull: false,
      defaultValue: "consommables",
    },
    uniteMesure: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "unite",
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
    fournisseurPrincipal: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    fournisseurPrincipalId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockFournisseurs",
        key: "id",
      },
    },
    siteStockage: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    tableName: "StockFournitures",
    timestamps: true,
    indexes: [
      { fields: ["nom"] },
      { fields: ["categorie"] },
      { fields: ["siteStockage"] },
      { fields: ["fournisseurPrincipalId"] },
    ],
  }
);

export default StockFourniture;
