import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const CompteBancaire = sequelize.define(
  "CompteBancaire",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    numeroCompte: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { len: [5, 64] },
    },
    solde: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0,
      validate: { isDecimal: true },
    },
    statut: {
      type: DataTypes.ENUM("actif", "suspendu", "ferme"),
      defaultValue: "actif",
    },
    banqueId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Banques",
        key: "id",
      },
    },
    investisseurId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Investisseurs",
        key: "id",
      },
    },
  },
  {
    tableName: "CompteBancaires",
    timestamps: true,
    indexes: [
      { fields: ["numeroCompte"] },
      { fields: ["banqueId"] },
      { fields: ["investisseurId"] },
    ],
  }
);

export default CompteBancaire;
