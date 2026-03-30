import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const AlimentationCaisse = sequelize.define(
  "AlimentationCaisse",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    montant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        isDecimal: true,
        min: 0.01,
      },
    },
    dateAlimentation: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    typeAlimentation: {
      type: DataTypes.ENUM("cheque", "depot_direct", "retrait_bank", "retrait_caisse", "autre"),
      defaultValue: "cheque",
    },
    statut: {
      type: DataTypes.ENUM("valide", "en_attente", "rejete"),
      defaultValue: "valide",
    },
    referenceTransaction: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    observations: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    compteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "CompteBancaires",
        key: "id",
      },
    },
    chequeId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Cheques",
        key: "id",
      },
    },
    caisseId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Caisses",
        key: "id",
      },
    },
  },
  {
    tableName: "AlimentationCaisses",
    timestamps: true,
    indexes: [
      {
        fields: ["caisseId"],
      },
      {
        fields: ["compteId"],
      },
      {
        fields: ["chequeId"],
      },
      {
        fields: ["statut"],
      },
    ],
  }
);

export default AlimentationCaisse;
