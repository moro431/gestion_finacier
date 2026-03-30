import sequelize from '../api/admin-api/db/sequelize.js';
import { associateModels } from '../api/admin-api/models/index.model.new.js';
import AlimentationCaisse from '../api/admin-api/models/AlimentationCaisse.model.js';
import MouvementCompte from '../api/admin-api/models/MouvementCompte.model.js';

const fixAlimentationCaisseCompteId = async () => {
  try {
    associateModels();
    await sequelize.authenticate();
    console.log('✅ Connected to database');

    // Trouver tous les mouvements RETRAIT vers caisse
    const mouvements = await MouvementCompte.findAll({
      where: {
        type: 'RETRAIT',
        destinationType: 'caisse'
      },
      order: [['dateOperation', 'DESC']]
    });

    console.log(`Found ${mouvements.length} RETRAIT movements to caisse`);

    let updated = 0;

    for (const mouvement of mouvements) {
      // Chercher une AlimentationCaisse correspondante (même caisse, montant, date approximative)
      const alimentation = await AlimentationCaisse.findOne({
        where: {
          caisseId: mouvement.caisseId,
          montant: mouvement.montant,
          // Date approximative (même minute)
          [sequelize.Sequelize.Op.and]: [
            sequelize.Sequelize.where(
              sequelize.Sequelize.fn('DATE_TRUNC', 'minute', sequelize.Sequelize.col('dateAlimentation')),
              sequelize.Sequelize.fn('DATE_TRUNC', 'minute', mouvement.dateOperation)
            )
          ]
        }
      });

      if (alimentation && !alimentation.compteId) {
        await alimentation.update({ compteId: mouvement.compteId });
        console.log(`Updated AlimentationCaisse ${alimentation.id} with compteId ${mouvement.compteId}`);
        updated++;
      }
    }

    console.log(`✅ Updated ${updated} AlimentationCaisse records`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
};

fixAlimentationCaisseCompteId();