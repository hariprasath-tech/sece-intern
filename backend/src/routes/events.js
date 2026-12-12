import { Router } from "express";
import Event from "../models/Event.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { eventBody, eventQuery, idParam } from "../utils/schemas.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Public: browse upcoming published events
router.get("/", validate({ query: eventQuery }), asyncHandler(async (req, res) => {
  const { q, category, page, limit } = req.query;
  const filter = { status: "published", startsAt: { $gt: new Date() } };
  if (category) filter.category = category;
  if (q) filter.title = { $regex: escapeRegex(q), $options: "i" }; // escaped -> no ReDoS/regex injection

  const [items, total] = await Promise.all([
    Event.find(filter).sort({ startsAt: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Event.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}));

router.get("/:id", validate({ params: idParam }), asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id).lean();
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(event);
}));

// Admin only
router.post("/", requireAuth, requireRole("admin"), validate({ body: eventBody }), asyncHandler(async (req, res) => {
  const event = await Event.create({ ...req.body, availableSeats: req.body.totalSeats, createdBy: req.user.userId });
  res.status(201).json(event);
}));

router.patch("/:id/cancel", requireAuth, requireRole("admin"), validate({ params: idParam }), asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, { status: "cancelled" }, { new: true });
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(event);
}));

export default router;
