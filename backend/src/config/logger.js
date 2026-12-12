import winston from "winston";

const SENSITIVE = /pass(word)?|secret|token|authorization|cookie|api[_-]?key|mongo_uri/i;

// Recursively masks sensitive keys so credentials never reach log files.
const redact = (value, depth = 0) => {
  if (depth > 5 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, SENSITIVE.test(k) ? "[REDACTED]" : redact(v, depth + 1)])
  );
};

const redactFormat = winston.format((info) => {
  const { level, message, timestamp, ...meta } = info;
  return Object.assign(info, redact(meta));
});

const isTest = process.env.NODE_ENV === "test";

const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "http",
  silent: isTest,
  format: winston.format.combine(winston.format.timestamp(), redactFormat(), winston.format.json()),
  transports: [
    new winston.transports.Console(),
    // logs/ is git-ignored and docker-ignored
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

export default logger;
