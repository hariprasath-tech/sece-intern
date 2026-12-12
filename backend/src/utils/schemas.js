import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const idParam = z.object({ id: objectId });

export const registerBody = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email().max(254),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password too long") // bcrypt only uses the first 72 bytes
      .regex(/[a-z]/, "Add a lowercase letter")
      .regex(/[A-Z]/, "Add an uppercase letter")
      .regex(/\d/, "Add a number"),
  })
  .strict();

export const loginBody = z
  .object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) })
  .strict();

export const eventBody = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(2000).optional(),
    category: z.enum(["movie", "concert", "sports", "theatre", "other"]).optional(),
    venue: z.string().trim().min(2).max(120),
    startsAt: z.coerce.date().refine((d) => d > new Date(), "Event must be in the future"),
    price: z.coerce.number().min(0).max(1000000),
    totalSeats: z.coerce.number().int().min(1).max(100000),
  })
  .strict();

export const eventQuery = z.object({
  q: z.string().trim().max(60).optional(),
  category: z.enum(["movie", "concert", "sports", "theatre", "other"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const bookingBody = z
  .object({ eventId: objectId, seats: z.coerce.number().int().min(1).max(6) })
  .strict();
