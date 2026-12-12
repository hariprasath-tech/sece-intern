import crypto from "node:crypto";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import { AppError } from "../utils/appError.js";

const newReference = () => `TKT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

/**
 * Reserve seats ATOMICALLY. The conditional update only succeeds while enough
 * seats remain, so two people can never buy the last seat (no overbooking).
 * The price always comes from the database, never from the client.
 */
export const createBooking = async ({ userId, eventId, seats }) => {
  const event = await Event.findOneAndUpdate(
    { _id: eventId, status: "published", startsAt: { $gt: new Date() }, availableSeats: { $gte: seats } },
    { $inc: { availableSeats: -seats } },
    { new: true }
  );

  if (!event) {
    const exists = await Event.findById(eventId).lean();
    if (!exists) throw new AppError(404, "Event not found.");
    if (exists.status !== "published" || exists.startsAt <= new Date()) {
      throw new AppError(409, "This event is no longer open for booking.");
    }
    throw new AppError(409, `Only ${exists.availableSeats} seat(s) left.`);
  }

  try {
    const booking = await Booking.create({
      reference: newReference(),
      user: userId,
      event: event._id,
      seats,
      unitPrice: event.price,
      totalPrice: Number((event.price * seats).toFixed(2)),
    });
    return { booking, event };
  } catch (error) {
    // Compensate: give the seats back if the booking could not be saved
    await Event.updateOne({ _id: event._id }, { $inc: { availableSeats: seats } });
    throw error;
  }
};

/** Cancel once. The status guard makes double-cancel (and double refund of seats) impossible. */
export const cancelBooking = async ({ bookingId, userId, isAdmin = false }) => {
  const filter = { _id: bookingId, status: "confirmed" };
  if (!isAdmin) filter.user = userId;

  const booking = await Booking.findOneAndUpdate(
    filter,
    { status: "cancelled", cancelledAt: new Date() },
    { new: true }
  );
  if (!booking) throw new AppError(404, "Active booking not found.");

  const event = await Event.findOneAndUpdate(
    { _id: booking.event },
    { $inc: { availableSeats: booking.seats } },
    { new: true }
  );
  return { booking, event };
};
