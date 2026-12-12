import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { getConfig } from "../config/env.js";
import { validate } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimit.js";
import { loginBody, registerBody } from "../utils/schemas.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// Real bcrypt hash used to equalise timing when the email does not exist (prevents user enumeration)
let dummyHash;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("not-a-real-password", getConfig().BCRYPT_ROUNDS));

router.post("/register", authLimiter, validate({ body: registerBody }), asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, getConfig().BCRYPT_ROUNDS);
  // role is NEVER taken from the request body -> no privilege escalation
  const user = await User.create({ name, email, passwordHash, role: "user" });
  res.status(201).json({ message: "Account created", user: publicUser(user) });
}));

router.post("/login", authLimiter, validate({ body: loginBody }), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());
  if (!user || !ok) return res.status(401).json({ message: "Invalid email or password." });

  const { JWT_SECRET, JWT_EXPIRES_IN } = getConfig();
  const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: JWT_EXPIRES_IN,
  });
  res.json({ token, user: publicUser(user) });
}));

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) return res.status(401).json({ message: "Account no longer exists." });
  res.json({ user: publicUser(user) });
}));

export default router;
