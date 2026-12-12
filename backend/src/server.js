import http from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { getConfig } from "./config/env.js";
import { connectDb, disconnectDb } from "./config/db.js";
import logger from "./config/logger.js";
import socketAuth from "./sockets/socketAuth.js";
import setupSocket from "./sockets/socket.js";

let config;
try {
  config = getConfig();
} catch (error) {
  logger.error(error.message); // names the bad variable, never prints its value
  process.exit(1);
}

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: config.corsOrigins } });
io.use(socketAuth);
setupSocket(io);
app.set("io", io);

try {
  await connectDb(config.MONGO_URI);
  server.listen(config.PORT, config.HOST, () => logger.info(`API running on ${config.HOST}:${config.PORT}`));
} catch (error) {
  logger.error("Could not start the application", { error: error.message });
  process.exit(1);
}

const shutdown = async (signal) => {
  logger.info(`${signal} received, shutting down`);
  io.close();
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
