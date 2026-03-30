import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const MouvementCompte = sequelize.define(
  "MouvementCompte",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    type: {
      type: DataTypes.ENUM("ENTREE", "RETRAIT"),
      allowNull: false,
    },
    montant: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      validate: { isDecimal: true, min: 0.01 },
    },
    soldeAvant: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true,
    },
    soldeApres: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true,
    },
    dateOperation: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    investisseurFluxType: {
      type: DataTypes.ENUM("apport", "retour", "neutre"),
      allowNull: true,
    },
    destinationType: {
      type: DataTypes.ENUM("personne", "caisse", "autre"),
      allowNull: true,
    },
    destinataireNom: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: { len: [0, 150] },
    },
    destinataireContact: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: { len: [0, 100] },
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
      allowNull: false,
      references: {
        model: "CompteBancaires",
        key: "id",
      },
    },
  },
  {
    tableName: "MouvementComptes",
    timestamps: true,
    indexes: [
      { fields: ["compteId"] },
      { fields: ["type"] },
      { fields: ["dateOperation"] },
      { fields: ["caisseId"] },
      { fields: ["investisseurFluxType"] },
    ],
  }
);

export default MouvementCompte;
