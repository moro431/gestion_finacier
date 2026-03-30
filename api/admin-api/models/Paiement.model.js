import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Paiement = sequelize.define(
  "Paiement",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroPaiement: {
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
    typePaiement: {
      type: DataTypes.ENUM("cheque", "especes", "virement", "retrait_caisse", "autre"),
      defaultValue: "cheque",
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
    statut: {
      type: DataTypes.ENUM("a_traiter", "valide", "rejete", "remboursee"),
      defaultValue: "valide",
    },
    motifRejection: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    observations: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    referenceBancaire: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    montantAvailable: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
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
    demandeId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "DemandeDepenses",
        key: "id",
      },
    },
    venteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Ventes",
        key: "id",
      },
    },
  },
  {
    tableName: "Paiements",
    timestamps: true,
    indexes: [
      {
        fields: ["numeroPaiement"],
      },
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
        fields: ["demandeId"],
      },
      {
        fields: ["statut"],
      },
      {
        fields: ["sourceType"],
      },
    ],
  }
);

export default Paiement;
