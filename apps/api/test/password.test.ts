import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/auth/password";

describe("password hashing", () => {
  it("produces the pbkdf2$100000$ format", async () => {
    const h = await hashPassword("correct horse");
    expect(h.startsWith("pbkdf2$100000$")).toBe(true);
    expect(h.split("$")).toHaveLength(4);
  });

  it("uses a fresh salt each time", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("verifies the correct password", async () => {
    const h = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", h)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const h = await hashPassword("correct horse");
    expect(await verifyPassword("wrong horse", h)).toBe(false);
  });

  it("returns false for malformed stored values without throwing", async () => {
    for (const bad of ["", "garbage", "pbkdf2$100000$only", "md5$100000$AAAA$BBBB", "pbkdf2$abc$AAAA$BBBB", "pbkdf2$100000$!!$!!", "pbkdf2$100000$AAAA$BBBB$extra"]) {
      expect(await verifyPassword("x", bad)).toBe(false);
    }
  });
});
