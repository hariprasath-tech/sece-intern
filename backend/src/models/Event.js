import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    category: { type: String, enum: ["movie", "concert", "sports", "theatre", "other"], default: "other" },
    venue: { type: String, required: true, trim: true, maxlength: 120 },
    startsAt: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    totalSeats: { type: Number, required: true, min: 1, max: 100000 },
    availableSeats: { type: Number, required: true, min: 0 }, // guarded by atomic updates
    status: { type: String, enum: ["published", "cancelled"], default: "published" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

eventSchema.index({ startsAt: 1, status: 1 });
eventSchema.index({ title: "text", venue: "text" });

export default mongoose.model("Event", eventSchema, "events");
