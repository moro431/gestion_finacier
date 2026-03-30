import { DataTypes } from "sequelize";
import sequelize from "../db/sequelize.js";

const StockMovement = sequelize.define(
  "StockMovement",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    itemType: {
      type: DataTypes.ENUM("matiere", "equipement", "fourniture"),
      allowNull: false,
    },
    itemId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    typeMouvement: {
      type: DataTypes.ENUM("IN", "OUT"),
      allowNull: false,
    },
    quantite: {
      type: DataTypes.DECIMAL(15, 3),
      allowNull: false,
      validate: {
        min: 0.001,
      },
    },
    dateMouvement: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    motif: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    nature: {
      type: DataTypes.ENUM(
        "manuel",
        "production",
        "vente",
        "transformation",
        "ajustement",
        "reception",
        "consommation",
        "maintenance",
        "utilisation",
        "transfert"
      ),
      allowNull: false,
      defaultValue: "manuel",
    },
    site: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Sites",
        key: "id",
      },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockLocations",
        key: "id",
      },
    },
    responsable: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    stockLotId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockLots",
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
    transformationBatchId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "TransformationBatches",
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
    linkedFinancialId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    fournisseurId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "StockFournisseurs",
        key: "id",
      },
    },
    valeurUnitaire: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    valeurTotale: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    details: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    tableName: "StockMovements",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["itemType", "itemId"] },
      { fields: ["dateMouvement"] },
      { fields: ["site"] },
      { fields: ["siteId"] },
      { fields: ["locationId"] },
      { fields: ["fournisseurId"] },
      { fields: ["stockLotId"] },
      { fields: ["productionBatchId"] },
      { fields: ["transformationBatchId"] },
      { fields: ["venteId"] },
      { fields: ["nature"] },
    ],
  }
);

export default StockMovement;
