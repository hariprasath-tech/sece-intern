import { describe, expect, test } from "@jest/globals";
import { loadConfig } from "../config/env.js";

const good = { MONGO_URI: "mongodb://localhost/x", JWT_SECRET: "a".repeat(40) };

describe("environment validation", () => {
  test("accepts a valid configuration and applies defaults", () => {
    const cfg = loadConfig(good);
    expect(cfg.PORT).toBe(3000);
    expect(cfg.corsOrigins).toEqual(["http://localhost:5173"]);
  });
  test("rejects a short JWT secret", () => {
    expect(() => loadConfig({ ...good, JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
  });
  test("rejects a missing database URI", () => {
    expect(() => loadConfig({ JWT_SECRET: good.JWT_SECRET })).toThrow(/MONGO_URI/);
  });
  test("error message never contains the secret value", () => {
    try { loadConfig({ ...good, JWT_SECRET: "tooshort-secret-value" }); } catch (e) {
      expect(e.message).not.toContain("tooshort-secret-value");
    }
  });
});
