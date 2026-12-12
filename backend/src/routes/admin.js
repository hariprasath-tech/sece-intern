import { Router } from "express";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router(); // mounted behind requireAuth + requireRole("admin")

router.get("/stats", asyncHandler(async (req, res) => {
  const [users, events, bookings, revenue] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments(),
    Booking.countDocuments({ status: "confirmed" }),
    Booking.aggregate([
      { $match: { status: "confirmed" } },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]),
  ]);
  res.json({ users, events, bookings, revenue: revenue[0]?.total ?? 0 });
}));

router.get("/bookings", asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate("user", "name email")
    .populate("event", "title startsAt")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  res.json(bookings);
}));

export default router;
