import { z } from "zod";

// Fail fast: the server refuses to boot with missing/weak configuration.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default("0.0.0.0"),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("1h"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
});

export const loadConfig = (source = process.env) => {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment configuration -> ${problems.join("; ")}`);
  }
  const cfg = parsed.data;
  return {
    ...cfg,
    corsOrigins: cfg.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean),
    isProd: cfg.NODE_ENV === "production",
  };
};

export const getConfig = (() => {
  let cached;
  return () => (cached ??= loadConfig());
})();
