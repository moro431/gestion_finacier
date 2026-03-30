/**
 * Script de réinitialisation + insertion de données de démo pour le module finance.
 * Exécution (depuis la racine du projet) :
 *   node api/admin-api/utils/seedFinance.js
 *
 * ⚠️ Cela supprime les données existantes des tables financières (banques/caisses/chèques/alimentations).
 */
import sequelize from "../db/sequelize.js";
import {
  associateModels,
  Banque,
  Caisse,
  Cheque,
  AlimentationCaisse,
} from "../models/index.model.new.js";

const banquesSeed = [
  {
    nom: "Banque Centrale",
    numeroCompte: "BQ-2026-001",
    email: "contact@banquecentrale.dz",
    telephone: "+21370000001",
    adresse: "1, Avenue de la République, Alger",
    responsable: "Nadia Kadi",
    statut: "actif",
  },
  {
    nom: "Banque Sahara",
    numeroCompte: "BQ-2026-002",
    email: "service@sahara-bank.dz",
    telephone: "+21370000002",
    adresse: "45, Boulevard du Sahel, Oran",
    responsable: "Yacine Aït",
    statut: "actif",
  },
];

const caissesSeed = [
  {
    nom: "Caisse Principale",
    soldeInitial: 500000,
    soldeActuel: 500000,
    montantTotal: 500000,
    montantDeclasse: 0,
    statut: "ouverte",
    responsable: "Trésorerie",
  },
  {
    nom: "Caisse Projets",
    soldeInitial: 150000,
    soldeActuel: 150000,
    montantTotal: 150000,
    montantDeclasse: 0,
    statut: "ouverte",
    responsable: "PMO",
  },
];

const chequesSeed = [
  {
    numeroCheque: "CHQ-001",
    montant: 120000,
    dateEmission: new Date("2026-03-01"),
    dateEncaissement: new Date("2026-03-05"),
    statut: "encaisse",
    typeSource: "externe",
    description: "Financement opérationnel",
    banqueIndex: 0,
  },
  {
    numeroCheque: "CHQ-002",
    montant: 80000,
    dateEmission: new Date("2026-03-02"),
    dateEncaissement: new Date("2026-03-06"),
    statut: "encaisse",
    typeSource: "externe",
    description: "Provision projets",
    banqueIndex: 1,
  },
];

const alimentationsSeed = [
  {
    caisseIndex: 0,
    chequeIndex: 0,
    montant: 70000,
    typeAlimentation: "cheque",
    statut: "valide",
    observations: "Alimentation principale",
  },
  {
    caisseIndex: 1,
    chequeIndex: 1,
    montant: 50000,
    typeAlimentation: "cheque",
    statut: "valide",
    observations: "Budget initial projets",
  },
];

async function seed() {
  await associateModels();
  const t = await sequelize.transaction();

  try {
    // Nettoyage (ordre pour respecter les clés étrangères)
    await AlimentationCaisse.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true, transaction: t });
    await Cheque.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true, transaction: t });
    await Caisse.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true, transaction: t });
    await Banque.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true, transaction: t });

    // Banques
    const banques = await Banque.bulkCreate(banquesSeed, { transaction: t });

    // Caisses
    const caisses = await Caisse.bulkCreate(caissesSeed, { transaction: t });

    // Chèques (associer banque par index)
    const chequesData = chequesSeed.map((c) => ({
      ...c,
      banqueId: banques[c.banqueIndex].id,
    }));
    const cheques = await Cheque.bulkCreate(chequesData, { transaction: t });

    // Alimentations (associer caisse/cheque par index)
    const alimentationsData = alimentationsSeed.map((a) => ({
      ...a,
      caisseId: caisses[a.caisseIndex].id,
      chequeId: cheques[a.chequeIndex].id,
      dateAlimentation: new Date(),
    }));
    await AlimentationCaisse.bulkCreate(alimentationsData, { transaction: t });

    // Mettre à jour les soldes des caisses après alimentation
    for (const a of alimentationsData) {
      const caisse = caisses[a.caisseIndex];
      const newSolde = parseFloat(caisse.soldeActuel) + parseFloat(a.montant);
      await caisse.update(
        {
          soldeActuel: newSolde,
          montantTotal: parseFloat(caisse.montantTotal) + parseFloat(a.montant),
        },
        { transaction: t }
      );
    }

    await t.commit();
    console.log("✅ Données financières réinitialisées et recréées avec succès.");
    process.exit(0);
  } catch (err) {
    await t.rollback();
    console.error("❌ Échec du seed :", err);
    process.exit(1);
  }
}

seed();
