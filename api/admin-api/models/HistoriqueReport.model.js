import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const HistoriqueReport = sequelize.define(
  "HistoriqueReport",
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
    dateOperation: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
    },
    salaireSourceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Salaires",
        key: "id",
      },
    },
    salaireCibleId: {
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
    statut: {
      type: DataTypes.ENUM("brouillon", "valide", "annule"),
      defaultValue: "brouillon",
    },
  },
  {
    tableName: "HistoriqueReports",
    timestamps: true,
    indexes: [
      {
        fields: ["salaireSourceId"],
      },
      {
        fields: ["salaireCibleId"],
      },
      {
        fields: ["dateOperation"],
      },
    ],
  }
);

export default HistoriqueReport;