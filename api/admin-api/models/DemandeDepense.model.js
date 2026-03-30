import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const DemandeDepense = sequelize.define(
  "DemandeDepense",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroDemande: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    montant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      validate: {
        isDecimal: true,
        min: 0.01,
      },
    },
    typeDepense: {
      type: DataTypes.ENUM(
        "fournitures",
        "transport",
        "carburant",
        "maintenance",
        "salaire",
        "autre"
      ),
      defaultValue: "autre",
    },
    statut: {
      type: DataTypes.ENUM(
        "brouillon",
        "soumise",
        "approuvee",
        "payee",
        "rejetee",
        "remboursee"
      ),
      defaultValue: "brouillon",
    },
    dateDemande: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    dateValidation: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    datePaiement: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    montantPaye: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    priorite: {
      type: DataTypes.ENUM("basse", "normale", "haute", "urgente"),
      defaultValue: "normale",
    },
    justification: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    observations: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    categorieCout: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    demandeurId: {
      type: DataTypes.UUID,
      // Autoriser NULL pour éviter les échecs de migration lorsque d'anciennes
      // lignes ne possèdent pas de demandeur valide. L'API continue d'imposer
      // la présence d'un demandeur lors de la création.
      allowNull: true,
    },
    demandeurNom: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    approbateurId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Sites",
        key: "id",
      },
    },
    productionBatchId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "ProductionBatches",
        key: "id",
      },
    },
  },
  {
    tableName: "DemandeDepenses",
    timestamps: true,
    indexes: [
      {
        fields: ["numeroDemande"],
      },
      {
        fields: ["demandeurId"],
      },
      {
        fields: ["statut"],
      },
      {
        fields: ["typeDepense"],
      },
      {
        fields: ["siteId"],
      },
      {
        fields: ["productionBatchId"],
      },
    ],
  }
);

export default DemandeDepense;
