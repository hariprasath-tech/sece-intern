import jwt from "jsonwebtoken";
import { getConfig } from "../config/env.js";

const socketAuth = (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Not authenticated"));
  try {
    socket.user = jwt.verify(token, getConfig().JWT_SECRET, { algorithms: ["HS256"] });
    next();
  } catch {
    next(new Error("Invalid or expired token"));
  }
};

export default socketAuth;
