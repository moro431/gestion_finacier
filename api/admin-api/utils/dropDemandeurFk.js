import sequelize from "../db/sequelize.js";

(async () => {
  try {
    await sequelize.query(`
      ALTER TABLE "DemandeDepenses"
      DROP CONSTRAINT IF EXISTS "DemandeDepenses_demandeurId_fkey";
      ALTER TABLE "DemandeDepenses"
      ALTER COLUMN "demandeurId" DROP NOT NULL;
    `);
    console.log(
      "✅ Contrainte FK supprimée (si existante) et colonne DemandeDepenses.demandeurId rendue nullable."
    );
  } catch (err) {
    console.error("❌ Échec suppression contrainte / drop NOT NULL :", err);
  } finally {
    await sequelize.close();
  }
})();
