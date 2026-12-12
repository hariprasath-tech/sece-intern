import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import logger from "./config/logger.js";
import { getConfig } from "./config/env.js";
import { requireAuth, requireRole } from "./middlewares/auth.js";
import { apiLimiter } from "./middlewares/rateLimit.js";
import { rejectOperatorKeys } from "./middlewares/sanitize.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import authRouter from "./routes/auth.js";
import eventRouter from "./routes/events.js";
import bookingRouter from "./routes/bookings.js";
import adminRouter from "./routes/admin.js";

export const createApp = () => {
  const { corsOrigins, isProd } = getConfig();
  const app = express();

  app.disable("x-powered-by");
  if (isProd) app.set("trust proxy", 1); // behind nginx / Render so rate limits see the real IP

  app.use(helmet());
  app.use(cors({ origin: corsOrigins, methods: ["GET", "POST", "PATCH", "DELETE"], maxAge: 600 }));
  app.use(morgan("combined", { stream: { write: (m) => logger.http(m.trim()) }, skip: () => process.env.NODE_ENV === "test" }));
  app.use(express.json({ limit: "10kb" }));
  app.use(rejectOperatorKeys);
  app.use("/api", apiLimiter);

  app.get("/api/health", (req, res) => res.json({ application: "TicketFlow", status: "running" }));

  app.use("/api/auth", authRouter);
  app.use("/api/events", eventRouter);
  app.use("/api/bookings", requireAuth, bookingRouter);
  app.use("/api/admin", requireAuth, requireRole("admin"), adminRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
