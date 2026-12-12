import { beforeAll, describe, expect, test } from "@jest/globals";
import request from "supertest";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.MONGO_URI = "mongodb://localhost:27017/unused";
process.env.JWT_SECRET = "t".repeat(48);

let app;
beforeAll(async () => {
  const { createApp } = await import("../app.js");
  app = createApp();
});

const token = (role) => jwt.sign({ userId: "64b000000000000000000001", role }, process.env.JWT_SECRET, { algorithm: "HS256" });

describe("HTTP hardening (no database needed)", () => {
  test("health endpoint works and hides the framework", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  test("unknown routes return 404 JSON", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
  });

  test("bookings require login", async () => {
    expect((await request(app).get("/api/bookings/mine")).status).toBe(401);
    expect((await request(app).post("/api/bookings").send({})).status).toBe(401);
  });

  test("garbage and wrong-algorithm tokens are rejected", async () => {
    const bad = jwt.sign({ userId: "x", role: "admin" }, process.env.JWT_SECRET, { algorithm: "HS512" });
    expect((await request(app).get("/api/bookings/mine").set("Authorization", "Bearer abc")).status).toBe(401);
    expect((await request(app).get("/api/bookings/mine").set("Authorization", `Bearer ${bad}`)).status).toBe(401);
  });

  test("a normal user cannot reach admin routes", async () => {
    const res = await request(app).get("/api/admin/stats").set("Authorization", `Bearer ${token("user")}`);
    expect(res.status).toBe(403);
  });

  test("NoSQL operator injection is blocked before touching the database", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: { $gt: "" }, password: "x" });
    expect(res.status).toBe(400);
  });

  test("registration cannot choose a role (strict schema)", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ name: "Eve", email: "eve@example.com", password: "Passw0rdOK", role: "admin" });
    expect(res.status).toBe(400);
  });

  test("weak passwords are rejected", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ name: "Eve", email: "eve@example.com", password: "password" });
    expect(res.status).toBe(400);
  });

  test("oversized bodies are rejected", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "a@b.co", password: "x".repeat(20000) });
    expect(res.status).toBe(413);
  });

  test("seat count above the per-booking limit is rejected", async () => {
    const res = await request(app).post("/api/bookings").set("Authorization", `Bearer ${token("user")}`)
      .send({ eventId: "64b000000000000000000002", seats: 50 });
    expect(res.status).toBe(400);
  });
});
