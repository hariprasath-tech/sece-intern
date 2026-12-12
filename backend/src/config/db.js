import mongoose from "mongoose";
import logger from "./logger.js";

export const connectDb = async (uri) => {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  logger.info("MongoDB connected");
};

export const disconnectDb = () => mongoose.disconnect();
