import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const Demandeur = sequelize.define("Demandeur", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  nom: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: "Le nom est requis" },
    },
  },
  prenom: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: "Le prénom est requis" },
    },
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isEmail: true,
    },
  },
  telephone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  departement: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  poste: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  salaire: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0,
    validate: {
      isIntValue(value) {
        if (value === null || value === undefined || value === "") return;
        if (!Number.isInteger(Number(value))) {
          throw new Error("Le salaire doit être un nombre entier");
        }
      },
    },
  },
  methodePaiementSalaire: {
    type: DataTypes.ENUM("cheque", "virement", "especes", "retrait_caisse"),
    allowNull: false,
    defaultValue: "virement",
  },
  typeEmploye: {
    type: DataTypes.ENUM("demandeur", "employe"),
    defaultValue: "demandeur",
    allowNull: false,
  },
  statut: {
    type: DataTypes.ENUM("actif", "inactif"),
    allowNull: false,
    defaultValue: "actif",
  },
}, {
  tableName: "Demandeurs",
  timestamps: true,
});

export default Demandeur;
