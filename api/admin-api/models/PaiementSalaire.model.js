import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const PaiementSalaire = sequelize.define(
  "PaiementSalaire",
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
    methodePaiement: {
      type: DataTypes.ENUM("cheque", "virement", "especes", "retrait_caisse"),
      allowNull: false,
      defaultValue: "retrait_caisse",
    },
    sourceType: {
      type: DataTypes.ENUM("caisse", "compte", "cheque"),
      allowNull: true,
    },
    datePaiement: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    observations: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    referencePaiement: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    montantAvailable: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    salaireId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Salaires",
        key: "id",
      },
    },
    demandeurId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Demandeurs",
        key: "id",
      },
    },
    caisseId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Caisses",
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
    chequeId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Cheques",
        key: "id",
      },
    },
  },
  {
    tableName: "PaiementSalaires",
    timestamps: true,
    indexes: [
      { fields: ["salaireId"] },
      { fields: ["demandeurId"] },
      { fields: ["caisseId"] },
      { fields: ["compteId"] },
      { fields: ["chequeId"] },
      { fields: ["sourceType"] },
      { fields: ["datePaiement"] },
    ],
  }
);

export default PaiementSalaire;
