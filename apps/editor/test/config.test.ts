import { describe, expect, it } from "vitest";
import { assertProdConfig } from "../src/lib/config";

describe("assertProdConfig", () => {
  it("does nothing outside production", () => {
    expect(() => assertProdConfig({ PROD: false })).not.toThrow();
  });
  it("throws a clear error in production when a variable is missing", () => {
    expect(() => assertProdConfig({ PROD: true, VITE_TURNSTILE_SITE_KEY: "k" })).toThrow(/VITE_API_URL/);
    expect(() => assertProdConfig({ PROD: true, VITE_API_URL: "https://api" })).toThrow(/VITE_TURNSTILE_SITE_KEY/);
    expect(() => assertProdConfig({ PROD: true, VITE_API_URL: "", VITE_TURNSTILE_SITE_KEY: "k" })).toThrow(/VITE_API_URL/);
  });
  it("passes in production when both are set", () => {
    expect(() => assertProdConfig({ PROD: true, VITE_API_URL: "https://api", VITE_TURNSTILE_SITE_KEY: "k" })).not.toThrow();
  });
});
