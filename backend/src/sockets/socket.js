import mongoose from "mongoose";
import logger from "../config/logger.js";

// Clients join a room per event to receive live seat counts.
const setupSocket = (io) => {
  io.on("connection", (socket) => {
    socket.on("event:watch", (eventId, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      if (!mongoose.isValidObjectId(eventId)) return reply({ ok: false, message: "Invalid event id" });
      socket.join(`event:${eventId}`);
      reply({ ok: true });
    });
    socket.on("event:unwatch", (eventId) => socket.leave(`event:${eventId}`));
    socket.on("disconnect", (reason) => logger.info("Socket disconnected", { reason }));
  });
};

export default setupSocket;
