import jwt from "jsonwebtoken";
import { getConfig } from "../config/env.js";

export const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Login required" });
  }
  try {
    // Pin the algorithm so "alg: none"/downgrade tokens are rejected
    req.user = jwt.verify(header.split(" ")[1], getConfig().JWT_SECRET, { algorithms: ["HS256"] });
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: "You do not have permission to do this." });
