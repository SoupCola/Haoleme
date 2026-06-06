import { describe, expect, it } from "vitest";

import { createSessionExpiry, hashPassword, isSessionActive, verifyPassword } from "./auth";

describe("password authentication", () => {
  it("hashes passwords and verifies only the original password", async () => {
    const hash = await hashPassword("correct horse battery staple");

    expect(hash).not.toContain("correct horse battery staple");
    await expect(verifyPassword("correct horse battery staple", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong password", hash)).resolves.toBe(false);
  });
});

describe("session expiry", () => {
  it("keeps sessions active until their expiry date", () => {
    const now = new Date("2026-06-05T08:00:00.000Z");
    const expiry = createSessionExpiry(now);

    expect(expiry.toISOString()).toBe("2026-06-12T08:00:00.000Z");
    expect(isSessionActive(expiry, new Date("2026-06-12T07:59:59.000Z"))).toBe(true);
    expect(isSessionActive(expiry, new Date("2026-06-12T08:00:00.000Z"))).toBe(false);
  });
});
