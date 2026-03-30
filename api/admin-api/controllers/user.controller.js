import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import { body, validationResult } from "express-validator";
import jwt from "jsonwebtoken";
import { UniqueConstraintError } from "sequelize";

const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/;

const sanitizeUser = (user) => {
  if (!user) return null;
  const raw = typeof user.toJSON === "function" ? user.toJSON() : user;
  const { password, ...rest } = raw;
  return rest;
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

const userValidation = [
  body("username")
    .trim()
    .isLength({ min: 3 })
    .withMessage("Le nom d'utilisateur doit comporter au moins 3 caractères"),
  body("email").trim().isEmail().withMessage("Adresse email invalide"),
  body("role").optional().isIn(["admin"]).withMessage("Seul le rôle admin est autorisé"),
  body("telephone")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .matches(PHONE_REGEX)
    .withMessage("Téléphone invalide"),
];

export const createUser = [
  ...userValidation,
  body("password")
    .isLength({ min: 6 })
    .withMessage("Le mot de passe doit comporter au moins 6 caractères"),

  async (req, res) => {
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

      res.status(201).json({
        message: "Utilisateur créé avec succès",
        user: sanitizeUser(newUser),
      });
    } catch (error) {
      const duplicateMessage = getUniqueUserMessage(error);
      if (duplicateMessage) {
        return res.status(409).json({ message: duplicateMessage });
      }

      console.error("Create User Error:", error);
      res.status(500).json({ message: error.message });
    }
  },
];

export const editUser = async (req, res) => {
  const userId = req.params.id;
  const { username, email, password, role = "admin", telephone } = req.body;

  try {
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    if (role && role !== "admin") {
      return res.status(400).json({ message: "Seul le rôle admin est autorisé" });
    }

    const normalizedUsername =
      username !== undefined ? normalizeUserText(username) : user.username;
    const normalizedEmail =
      email !== undefined ? normalizeUserText(email).toLowerCase() : user.email;

    const existingUser = email !== undefined
      ? await User.findOne({ where: { email: normalizedEmail } })
      : null;

    if (existingUser && existingUser.id !== userId) {
      return res.status(409).json({ message: "Email déjà utilisé" });
    }

    const existingUsername =
      username !== undefined ? await User.findOne({ where: { username: normalizedUsername } }) : null;

    if (existingUsername && existingUsername.id !== userId) {
      return res.status(409).json({ message: "Nom d'utilisateur déjà utilisé" });
    }

    const updatePayload = {
      username: normalizedUsername,
      email: normalizedEmail,
      role: "admin",
      telephone: telephone === undefined ? user.telephone : telephone || null,
    };

    if (password) {
      updatePayload.password = bcrypt.hashSync(password, 10);
    }

    await user.update(updatePayload);

    const refreshedUser = await User.findByPk(userId);
    const safeUser = sanitizeUser(refreshedUser);
    const token = jwt.sign(
      { id: refreshedUser.id, role: refreshedUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({
      message: "Utilisateur mis à jour avec succès",
      user: safeUser,
      token,
    });
  } catch (error) {
    const duplicateMessage = getUniqueUserMessage(error);
    if (duplicateMessage) {
      return res.status(409).json({ message: duplicateMessage });
    }

    console.error("Edit User Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  const userId = req.params.id;

  try {
    const deletedUser = await User.destroy({ where: { id: userId } });

    if (!deletedUser) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    res.status(200).json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    console.error("Delete User Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getAllUsers = async (_req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ["password"] },
      order: [["createdAt", "DESC"]],
    });
    res.status(200).json(users);
  } catch (error) {
    console.error("Get All Users Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getUserDetails = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    res.status(200).json(user);
  } catch (error) {
    console.error("Get User Details Error:", error);
    res.status(500).json({ message: error.message });
  }
};
