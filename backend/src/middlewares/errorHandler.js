import logger from "../config/logger.js";

export const notFound = (req, res) => res.status(404).json({ message: "Route not found" });

// Never leak stack traces or internals to clients.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Malformed JSON body" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request body too large" });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err.code === 11000) return res.status(409).json({ message: "Duplicate value" });

  const status = err.status && err.status < 500 ? err.status : 500;
  if (status === 500) logger.error("Unhandled error", { error: err.message, path: req.path });
  res.status(status).json({ message: status === 500 ? "Something went wrong." : err.message });
};
