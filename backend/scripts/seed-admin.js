// Creates the first admin from environment variables (nothing is hard-coded in git).
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import { getConfig } from "../src/config/env.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12+ characters in .env");
  process.exit(1);
}

const config = getConfig();
await mongoose.connect(config.MONGO_URI);
const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, config.BCRYPT_ROUNDS);
await User.findOneAndUpdate(
  { email: ADMIN_EMAIL.toLowerCase() },
  { name: ADMIN_NAME || "Admin", passwordHash, role: "admin" },
  { upsert: true }
);
console.log(`Admin ready: ${ADMIN_EMAIL}`);
await mongoose.disconnect();
