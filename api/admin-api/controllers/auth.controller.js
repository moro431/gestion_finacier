import User from "../models/user.model.js";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { errorHandler } from "../../utils/error.js";
import { body, validationResult } from "express-validator";
import crypto from "crypto";
import { sendEmail } from "../../utils/sendEmail.js";
import { UniqueConstraintError } from "sequelize";

dotenv.config();

const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/;

const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
};

const normalizeUserText = (value) => String(value || "").trim();

const getUniqueUserMessage = (error) => {
  if (!(error instanceof UniqueConstraintError)) {
    return null;
  }

  const duplicateField = error.errors?.[0]?.path || Object.keys(error.fields || {})[0];
  if (duplicateField === "username") {
    return "Nom d'utilisateur déjà utilisé";
  }
  if (duplicateField === "email") {
    return "Email déjà utilisé";
  }

  return "Un compte avec ces informations existe déjà";
};

const createAuthResponse = (res, user) => {
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
  const { password: _password, ...rest } = user.toJSON();

  res.cookie("access_token", token, authCookieOptions);
  return res.status(200).json({
    message: "Authentification réussie",
    token,
    user: rest,
  });
};

export const signup = [
  body("username")
    .trim()
    .isLength({ min: 3 })
    .withMessage("Le nom doit comporter au moins 3 caractères"),
  body("email").trim().isEmail().withMessage("Adresse email invalide"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Le mot de passe doit comporter au moins 6 caractères"),
  body("role").optional().isIn(["admin"]).withMessage("Rôle invalide"),
  body("telephone")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .matches(PHONE_REGEX)
    .withMessage("Téléphone invalide"),

  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, role = "admin", telephone } = req.body;

    try {
      const normalizedUsername = normalizeUserText(username);
      const normalizedEmail = normalizeUserText(email).toLowerCase();

      const existingEmail = await User.findOne({ where: { email: normalizedEmail } });
      if (existingEmail) {
        return res.status(409).json({ message: "Email déjà utilisé" });
      }

      const existingUsername = await User.findOne({ where: { username: normalizedUsername } });
      if (existingUsername) {
        return res.status(409).json({ message: "Nom d'utilisateur déjà utilisé" });
      }

      const hashedPassword = bcrypt.hashSync(password, 10);
      const newUser = await User.create({
        username: normalizedUsername,
        email: normalizedEmail,
        password: hashedPassword,
        role,
        telephone: telephone || null,
      });

      return createAuthResponse(res, newUser);
    } catch (error) {
      const duplicateMessage = getUniqueUserMessage(error);
      if (duplicateMessage) {
        return res.status(409).json({ message: duplicateMessage });
      }

      console.error("Erreur d'inscription:", error);
      next(error);
    }
  },
];

export const signin = [
  body("email").isEmail().withMessage("Adresse email invalide"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Le mot de passe doit comporter au moins 6 caractères"),

  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const validUser = await User.findOne({ where: { email } });
      if (!validUser) {
        return next(errorHandler(404, "Utilisateur non trouvé"));
      }

      const validPassword = bcrypt.compareSync(password, validUser.password);
      if (!validPassword) {
        return next(errorHandler(401, "Identifiants invalides"));
      }

      return createAuthResponse(res, validUser);
    } catch (error) {
      console.error("Erreur de connexion:", error);
      next(error);
    }
  },
];

export const signout = async (req, res, next) => {
  try {
    res
      .clearCookie("access_token", authCookieOptions)
      .status(200)
      .json({ message: "Utilisateur déconnecté..." });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  let user;

  try {
    user = await User.findOne({ where: { email: req.body.email } });
    if (!user) {
      return next(errorHandler(404, "Utilisateur non trouvé"));
    }

    const resetToken = crypto.randomBytes(20).toString("hex");
    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.resetPasswordToken = resetPasswordToken;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;

    await user.save({ validateBeforeSave: false });

    const resetPasswordUrl = `${process.env.DASHBOARD_URL}/password/reset/${resetToken}`;
    const message = `Votre token de réinitialisation est :\n\n${resetPasswordUrl}\n\nSi vous n'avez pas demandé cette réinitialisation, veuillez ignorer ce message.`;

    await sendEmail({
      email: user.email,
      subject: "Récupération de mot de passe",
      message,
    });

    res.status(200).json({
      success: true,
      message: `Email envoyé à ${user.email} avec succès`,
    });
  } catch (error) {
    console.error("Erreur mot de passe oublié:", error);

    if (user) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
    }

    next(errorHandler(500, "Email non envoyé"));
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      where: {
        resetPasswordToken,
      },
    });

    if (!user) {
      return next(
        errorHandler(
          400,
          "Le token de réinitialisation du mot de passe est invalide ou expiré"
        )
      );
    }

    if (req.body.password !== req.body.confirmPassword) {
      return next(
        errorHandler(400, "Le mot de passe et la confirmation ne correspondent pas")
      );
    }

    user.password = bcrypt.hashSync(req.body.password, 12);
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Réinitialisation du mot de passe réussie",
    });
  } catch (error) {
    console.error("Erreur réinitialisation du mot de passe:", error);
    next(
      errorHandler(500, "Une erreur est survenue lors de la réinitialisation du mot de passe")
    );
  }
};
