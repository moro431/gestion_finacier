import express from "express";
import { signin, signout, signup, forgotPassword, resetPassword } from "../controllers/auth.controller.js";

const router = express.Router();

// ➤ Route pour l'inscription d'un utilisateur
router.post("/signup", signup);

// ➤ Route pour la connexion d'un utilisateur
router.post("/signin", signin);

// ➤ Route pour la déconnexion d'un utilisateur
router.post("/signout", signout);

// ➤ Route pour demander la réinitialisation du mot de passe
router.post("/forgot-password", forgotPassword);

// ➤ Route pour réinitialiser le mot de passe avec un token
router.put("/password/reset/:token", resetPassword);

export default router;