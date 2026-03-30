import express from "express";
import Investisseur from "../models/Investisseur.model.js";
import { getInvestisseurFinanceStats } from "../utils/investisseurFinance.js";
import { verifyToken } from "../../middlewares/authMiddleware.js";

const router = express.Router();

router.use(verifyToken(["admin"]));

const normalizeBeneficiaryPercentage = (value, { required = false } = {}) => {
  if (value === undefined || value === null || value === "") {
    if (required) {
      return { error: "Le pourcentage bénéficiaire est obligatoire" };
    }

    return { value: undefined };
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return { error: "Le pourcentage bénéficiaire doit être un nombre valide" };
  }

  if (parsed < 0 || parsed > 100) {
    return { error: "Le pourcentage bénéficiaire doit être compris entre 0 et 100" };
  }

  return { value: Number(parsed.toFixed(2)) };
};

const sanitizeInvestisseur = (investisseurInstance) => {
  const investisseur =
    typeof investisseurInstance?.toJSON === "function"
      ? investisseurInstance.toJSON()
      : { ...investisseurInstance };

  delete investisseur.email;
  return investisseur;
};

// List
router.get("/", async (_req, res, next) => {
  try {
    const investisseurs = await Investisseur.findAll({ order: [["createdAt", "DESC"]] });
    const investisseursWithFinance = await Promise.all(
      investisseurs.map(async (investisseurInstance) => {
        const investisseur =
          sanitizeInvestisseur(investisseurInstance);

        return {
          ...investisseur,
          finance: await getInvestisseurFinanceStats(investisseur.id),
        };
      })
    );

    res.json({ investisseurs: investisseursWithFinance });
  } catch (err) {
    next(err);
  }
});

// Get by id
router.get("/:id", async (req, res, next) => {
  try {
    const investisseur = await Investisseur.findByPk(req.params.id);
    if (!investisseur) return res.status(404).json({ message: "Investisseur non trouvé" });
    res.json({
      investisseur: {
        ...sanitizeInvestisseur(investisseur),
        finance: await getInvestisseurFinanceStats(req.params.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Create
router.post("/", async (req, res, next) => {
  try {
    const { nom, numero, statut = "actif" } = req.body;
    const { value: pourcentageBeneficiaire, error: beneficiaryError } =
      normalizeBeneficiaryPercentage(req.body.pourcentageBeneficiaire, { required: true });

    if (!nom?.trim()) {
      return res.status(400).json({ message: "Nom obligatoire" });
    }
    if (!numero?.trim()) {
      return res.status(400).json({ message: "Numéro obligatoire" });
    }
    if (beneficiaryError) {
      return res.status(400).json({ message: beneficiaryError });
    }
    if (!["actif", "inactif"].includes(statut)) {
      return res.status(400).json({ message: "Statut invalide" });
    }

    const investisseur = await Investisseur.create({
      nom: nom.trim(),
      email: null,
      numero: numero.trim(),
      pourcentageBeneficiaire,
      statut,
    });
    res.status(201).json({
      investisseur: {
        ...sanitizeInvestisseur(investisseur),
        finance: await getInvestisseurFinanceStats(investisseur.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Update
router.put("/:id", async (req, res, next) => {
  try {
    const investisseur = await Investisseur.findByPk(req.params.id);
    if (!investisseur) return res.status(404).json({ message: "Investisseur non trouvé" });

    const nextData = { ...req.body };
    delete nextData.email;

    if (nextData.nom !== undefined) nextData.nom = nextData.nom.trim();
    if (nextData.numero !== undefined) nextData.numero = nextData.numero.trim();
    if (Object.prototype.hasOwnProperty.call(nextData, "pourcentageBeneficiaire")) {
      const { value, error } = normalizeBeneficiaryPercentage(nextData.pourcentageBeneficiaire, {
        required: true,
      });

      if (error) {
        return res.status(400).json({ message: error });
      }

      nextData.pourcentageBeneficiaire = value;
    }

    if (nextData.statut !== undefined) {
      if (!["actif", "inactif"].includes(nextData.statut)) {
        return res.status(400).json({ message: "Statut invalide" });
      }

      if (nextData.statut === "inactif") {
        const finance = await getInvestisseurFinanceStats(investisseur.id);
        if (Number(finance.restantARendre || 0) > 0) {
          return res.status(400).json({
            message:
              `Impossible de rendre cet investisseur inactif tant qu'il reste ${Number(
                finance.restantARendre || 0
              ).toFixed(2)} UM à lui rendre.`,
          });
        }
      }
    }

    await investisseur.update(nextData);
    res.json({
      investisseur: {
        ...sanitizeInvestisseur(investisseur),
        finance: await getInvestisseurFinanceStats(investisseur.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Delete
router.delete("/:id", async (req, res, next) => {
  try {
    const investisseur = await Investisseur.findByPk(req.params.id);
    if (!investisseur) return res.status(404).json({ message: "Investisseur non trouvé" });
    return res.status(403).json({
      message:
        "La suppression des investisseurs est désactivée pour conserver l'historique des apports et des relations financières.",
    });
  } catch (err) {
    next(err);
  }
});

export default router;
