import { sequelize } from "../models/index.model.new.js";

(async () => {
  try {
    await sequelize.query(`
      UPDATE "DemandeDepenses"
      SET "demandeurId" = NULL, "demandeurNom" = NULL
      WHERE "demandeurId" IS NOT NULL
        AND "demandeurId" NOT IN (SELECT id FROM "Demandeurs");
    `);
    console.log("✅ DemandeDepenses nettoyées : demandeurId invalides mis à NULL.");
  } catch (err) {
    console.error("❌ Échec du nettoyage :", err);
  } finally {
    await sequelize.close();
  }
})();
