import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Caisse = sequelize.define(
  "Caisse",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    nom: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "Caisse Principale",
    },
    soldeActuel: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        isDecimal: true,
      },
    },
    soldeInitial: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    montantTotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: "Total alimenté en caisse",
    },
    montantDeclasse: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: "Montant classé/retiré",
    },
    statut: {
      type: DataTypes.ENUM("ouverte", "fermee", "suspendue"),
      defaultValue: "ouverte",
    },
    dateLimite: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    observations: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "Caisses",
    timestamps: true,
    indexes: [
      {
        fields: ["statut"],
      },
    ],
  }
);

export default Caisse;
