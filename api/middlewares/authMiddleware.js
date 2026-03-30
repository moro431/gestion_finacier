import jwt from "jsonwebtoken";
import User from "../admin-api/models/user.model.js";
import { runWithOwnerContext } from "../admin-api/utils/ownershipContext.js";

const getTokenFromRequest = (req) => {
  const cookieToken = req.cookies?.access_token;
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return null;
};

const attachUserFromToken = async (req, res) => {
  const token = getTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ message: "Token not found" });
    return null;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return null;
    }

    req.user = user;
    return user;
  } catch (error) {
    console.error("Token Verification Error:", error.message);
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }
};

export const authMiddleware = async (req, res, next) => {
  const user = await attachUserFromToken(req, res);
  if (!user) return;
  runWithOwnerContext(user.id, () => next());
};

export const verifyToken =
  (roles = []) =>
  async (req, res, next) => {
    const user = await attachUserFromToken(req, res);
    if (!user) return;

    if (roles.length > 0 && !roles.includes(user.role)) {
      return res
        .status(403)
        .json({ message: "You don't have permission to perform this action." });
    }

    runWithOwnerContext(user.id, () => next());
  };
