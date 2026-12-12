// Needs a MongoDB binary download (mongodb-memory-server). Runs in CI / on your machine.
import { afterAll, beforeAll, describe, expect, test } from "@jest/globals";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import Event from "../models/Event.js";
import { cancelBooking, createBooking } from "../services/bookingService.js";

let mongod;
const userId = new mongoose.Types.ObjectId();

const makeEvent = (seats) =>
  Event.create({
    title: "Test Show", venue: "Hall", price: 100, totalSeats: seats, availableSeats: seats,
    startsAt: new Date(Date.now() + 86400000), createdBy: userId,
  });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterAll(async () => { await mongoose.disconnect(); await mongod.stop(); });

describe("booking service", () => {
  test("price is calculated on the server", async () => {
    const ev = await makeEvent(10);
    const { booking } = await createBooking({ userId, eventId: ev._id, seats: 3 });
    expect(booking.totalPrice).toBe(300);
  });

  test("never oversells under concurrent requests", async () => {
    const ev = await makeEvent(5);
    const attempts = await Promise.allSettled(
      Array.from({ length: 12 }, () => createBooking({ userId: new mongoose.Types.ObjectId(), eventId: ev._id, seats: 1 }))
    );
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(5);
    expect((await Event.findById(ev._id)).availableSeats).toBe(0);
  });

  test("cancel returns seats once and only once", async () => {
    const ev = await makeEvent(4);
    const { booking } = await createBooking({ userId, eventId: ev._id, seats: 2 });
    await cancelBooking({ bookingId: booking._id, userId });
    await expect(cancelBooking({ bookingId: booking._id, userId })).rejects.toThrow();
    expect((await Event.findById(ev._id)).availableSeats).toBe(4);
  });

  test("another user cannot cancel my booking", async () => {
    const ev = await makeEvent(4);
    const { booking } = await createBooking({ userId, eventId: ev._id, seats: 1 });
    await expect(cancelBooking({ bookingId: booking._id, userId: new mongoose.Types.ObjectId() })).rejects.toThrow();
  });
});
