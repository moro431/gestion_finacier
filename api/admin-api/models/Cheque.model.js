import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Cheque = sequelize.define(
  "Cheque",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroCheque: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    montant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        isDecimal: true,
        min: 0.01,
      },
    },
    dateEmission: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    dateEncaissement: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    statut: {
      type: DataTypes.ENUM("en_attente", "encaisse", "rejete", "expire"),
      defaultValue: "en_attente",
    },
    typeSource: {
      type: DataTypes.ENUM("externe", "interne"),
      defaultValue: "externe",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    montantUtilise: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        isDecimal: true,
        min: 0,
      },
    },
    banqueId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Banques",
        key: "id",
      },
    },
    compteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "CompteBancaires",
        key: "id",
      },
    },
  },
  {
    tableName: "Cheques",
    timestamps: true,
    indexes: [
      {
        fields: ["numeroCheque"],
      },
      {
        fields: ["banqueId"],
      },
      {
        fields: ["compteId"],
      },
      {
        fields: ["statut"],
      },
    ],
  }
);

export default Cheque;
