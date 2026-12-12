import { rateLimit } from "express-rate-limit";

const base = {
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ message: "Too many requests, please try again later." }),
};

// Whole API: 300 requests / 15 min / IP
export const apiLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 300 });

// Login & register: 10 attempts / 15 min / IP  (slows brute force)
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 10 });

// Booking actions: 20 / 10 min / user (runs after requireAuth)
export const bookingLimiter = rateLimit({
  ...base,
  windowMs: 10 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.user?.userId ?? req.ip),
  validate: { keyGeneratorIpFallback: false },
});
