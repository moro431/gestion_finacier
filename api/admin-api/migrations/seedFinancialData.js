import Banque from "../models/Banque.model.js";
import Cheque from "../models/Cheque.model.js";
import Caisse from "../models/Caisse.model.js";
import DemandeDepense from "../models/DemandeDepense.model.js";
import Facture from "../models/Facture.model.js";
import Paiement from "../models/Paiement.model.js";
import Salaire from "../models/Salaire.model.js";
import User from "../models/user.model.js";
import { sequelize } from "./index.model.new.js";
import bcryptjs from "bcryptjs";

const seedFinancialData = async () => {
  const transaction = await sequelize.transaction();

  try {
    console.log("🌱 Starting to seed financial data...");

    // 1️⃣ Créer une banque
    const banque = await Banque.create(
      {
        nom: "Banque Africaine de Développement",
        numeroCompte: "BAN-001-2024",
        adresse: "123 Avenue des Finances, Douala",
        telephone: "+237-123-456-789",
        email: "contact@badevelopement.cm",
        responsable: "Jean Dupont",
        statut: "actif",
      },
      { transaction }
    );
    console.log("✅ Banque créée:", banque.nom);

    // 2️⃣ Créer des chèques
    const cheque1 = await Cheque.create(
      {
        numeroCheque: "CHQ-001-BAD",
        montant: 5000000,
        dateEmission: new Date("2024-01-15"),
        dateEncaissement: new Date("2024-01-20"),
        statut: "encaisse",
        montantUtilise: 0,
        typeSource: "externe",
        banqueId: banque.id,
        description: "Chèque reçu du partenaire",
      },
      { transaction }
    );

    const cheque2 = await Cheque.create(
      {
        numeroCheque: "CHQ-002-BAD",
        montant: 3000000,
        dateEmission: new Date("2024-01-18"),
        dateEncaissement: new Date("2024-01-22"),
        statut: "encaisse",
        montantUtilise: 0,
        typeSource: "externe",
        banqueId: banque.id,
        description: "Chèque reçu du client",
      },
      { transaction }
    );

    console.log("✅ Chèques créés:", cheque1.numeroCheque, cheque2.numeroCheque);

    // 3️⃣ Créer une caisse
    const caisse = await Caisse.create(
      {
        nom: "Caisse Principale",
        soldeInitial: 2000000,
        soldeActuel: 2000000,
        montantTotal: 0,
        montantDeclasse: 0,
        responsable: "Marie Martin",
        statut: "ouverte",
      },
      { transaction }
    );
    console.log("✅ Caisse créée:", caisse.nom);

    // 4️⃣ Créer des utilisateurs (employés)
    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash("password123", salt);

    const employe1 = await User.create(
      {
        username: "paul.kengue",
        email: "paul.kengue@company.cm",
        password: hashedPassword,
        surname: "Kengue",
        name: "Paul",
        role: "employee",
        status: "actif",
      },
      { transaction }
    );

    const employe2 = await User.create(
      {
        username: "zara.ngoh",
        email: "zara.ngoh@company.cm",
        password: hashedPassword,
        surname: "Ngoh",
        name: "Zara",
        role: "employee",
        status: "actif",
      },
      { transaction }
    );

    const approbateur = await User.create(
      {
        username: "boss.finance",
        email: "boss@company.cm",
        password: hashedPassword,
        surname: "Finance",
        name: "Boss",
        role: "admin",
        status: "actif",
      },
      { transaction }
    );

    console.log("✅ Utilisateurs créés:", employe1.username, employe2.username);

    // 5️⃣ Créer des demandes de dépense
    const demande1 = await DemandeDepense.create(
      {
        numeroDemande: `DD-${Date.now()}`,
        typeDepense: "fournitures",
        montant: 500000,
        description: "Achat de fournitures de bureau",
        demandeurId: employe1.id,
        approbateurId: approbateur.id,
        priorite: "normale",
        statut: "soumise",
        dateDemande: new Date(),
      },
      { transaction }
    );

    const demande2 = await DemandeDepense.create(
      {
        numeroDemande: `DD-${Date.now() + 1}`,
        typeDepense: "carburant",
        montant: 300000,
        description: "Frais de carburant pour déplacement",
        demandeurId: employe2.id,
        approbateurId: approbateur.id,
        priorite: "urgente",
        statut: "approuvee",
        dateDemande: new Date(),
        dateValidation: new Date(),
      },
      { transaction }
    );

    console.log("✅ Demandes créées:", demande1.numeroDemande);

    // 6️⃣ Créer des factures
    const facture1 = await Facture.create(
      {
        numeroFacture: "FACT-001-2024",
        dateFacture: new Date(),
        dateEcheance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        montant: 500000,
        tva: 20,
        montantTotal: 600000,
        nomFournisseur: "Fournitures Pro SARL",
        ficheDocument: "/uploads/facture-001.pdf",
        demandeId: demande1.id,
        statut: "emise",
      },
      { transaction }
    );

    console.log("✅ Factures créées:", facture1.numeroFacture);

    // 7️⃣ Créer des salaires
    const moisActuel = new Date().toISOString().substring(0, 7);

    const salaire1 = await Salaire.create(
      {
        numeroSalaire: `SAL-${Date.now()}`,
        montantBrut: 2500000,
        deductions: 250000,
        montantNet: 2250000,
        mois: moisActuel,
        annee: new Date().getFullYear(),
        employeId: employe1.id,
        position: "Responsable RH",
        typePaiement: "cheque",
        statut: "en_attente",
      },
      { transaction }
    );

    const salaire2 = await Salaire.create(
      {
        numeroSalaire: `SAL-${Date.now() + 1}`,
        montantBrut: 1800000,
        deductions: 180000,
        montantNet: 1620000,
        mois: moisActuel,
        annee: new Date().getFullYear(),
        employeId: employe2.id,
        position: "Commis Comptable",
        typePaiement: "virement",
        statut: "approuve",
      },
      { transaction }
    );

    console.log("✅ Salaires créés:", salaire1.numeroSalaire);

    await transaction.commit();
    console.log("✅ 🌱 All financial data seeded successfully!");

    return {
      banque,
      cheques: [cheque1, cheque2],
      caisse,
      utilisateurs: [employe1, employe2, approbateur],
      demandes: [demande1, demande2],
      factures: [facture1],
      salaires: [salaire1, salaire2],
    };
  } catch (error) {
    await transaction.rollback();
    console.error("❌ Error seeding data:", error);
    throw error;
  }
};

export default seedFinancialData;
