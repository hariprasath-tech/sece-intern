import { Router } from "express";
import Booking from "../models/Booking.js";
import { validate } from "../middlewares/validate.js";
import { bookingLimiter } from "../middlewares/rateLimit.js";
import { bookingBody, idParam } from "../utils/schemas.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { cancelBooking, createBooking } from "../services/bookingService.js";

const router = Router(); // mounted behind requireAuth

const broadcastSeats = (req, event) =>
  req.app.get("io")?.to(`event:${event._id}`).emit("event:seats-updated", {
    eventId: String(event._id),
    availableSeats: event.availableSeats,
  });

router.post("/", bookingLimiter, validate({ body: bookingBody }), asyncHandler(async (req, res) => {
  const { booking, event } = await createBooking({
    userId: req.user.userId,
    eventId: req.body.eventId,
    seats: req.body.seats,
  });
  broadcastSeats(req, event);
  res.status(201).json(booking);
}));

// IDOR-safe: users only ever see their own bookings
router.get("/mine", asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user.userId })
    .populate("event", "title venue startsAt status")
    .sort({ createdAt: -1 })
    .lean();
  res.json(bookings);
}));

router.get("/:id", validate({ params: idParam }), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== "admin") filter.user = req.user.userId;
  const booking = await Booking.findOne(filter).populate("event", "title venue startsAt").lean();
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
}));

router.patch("/:id/cancel", bookingLimiter, validate({ params: idParam }), asyncHandler(async (req, res) => {
  const { booking, event } = await cancelBooking({
    bookingId: req.params.id,
    userId: req.user.userId,
    isAdmin: req.user.role === "admin",
  });
  broadcastSeats(req, event);
  res.json(booking);
}));

export default router;
