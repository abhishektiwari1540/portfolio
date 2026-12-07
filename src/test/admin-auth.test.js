import { describe, it, expect } from "vitest";

describe("Admin Auth, Scrypt Hashing, Cookie Signing & Rate Limit (TDD Unit)", () => {
  it("hashes passwords with scrypt and unique salts, verifying with timingSafeEqual", async () => {
    const { hashPassword, verifyPassword } = await import("@/lib/adminAuth");

    const h1 = hashPassword("ForcedInitPass#2026!");
    const h2 = hashPassword("ForcedInitPass#2026!");

    expect(h1).not.toBe(h2);
    expect(h1.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("ForcedInitPass#2026!", h1)).toBe(true);
    expect(verifyPassword("WrongPass123", h1)).toBe(false);
    expect(verifyPassword("ForcedInitPass#2026!", "corrupted")).toBe(false);
  });

  it("enforces strong password rules for first-login password change", async () => {
    const { validateNewPassword } = await import("@/lib/adminAuth");

    expect(validateNewPassword("short", "oldpass").valid).toBe(false);
    expect(validateNewPassword("alllowercase123", "oldpass").valid).toBe(false);
    expect(
      validateNewPassword("SamePassword#2026!", "SamePassword#2026!").valid,
    ).toBe(false);
    expect(
      validateNewPassword("UltraSecure#Admin99", "ForcedInitPass#2026!").valid,
    ).toBe(true);
  });

  it("signs and verifies HMAC-SHA256 session tokens and rejects tampering or expiry", async () => {
    const {
      signSessionToken,
      verifySessionToken,
      buildSessionCookieHeader,
      parseCookies,
      ADMIN_COOKIE_NAME,
    } = await import("@/lib/adminAuth");

    const secret = "test-super-secret-hmac-key-32-chars-min";
    const token = signSessionToken(
      {
        sid: "session-uuid-1",
        uid: "user-uuid-1",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      secret,
    );

    const validPayload = verifySessionToken(token, secret);
    expect(validPayload).toMatchObject({
      sid: "session-uuid-1",
      uid: "user-uuid-1",
    });

    expect(verifySessionToken(`${token}tampered`, secret)).toBeNull();
    expect(verifySessionToken(token, "wrong-secret")).toBeNull();

    const expiredToken = signSessionToken(
      {
        sid: "s2",
        uid: "u2",
        exp: Math.floor(Date.now() / 1000) - 10,
      },
      secret,
    );
    expect(verifySessionToken(expiredToken, secret)).toBeNull();

    const header = buildSessionCookieHeader(token, {
      isProd: true,
      maxAgeSec: 3600,
    });
    expect(header).toContain(`${ADMIN_COOKIE_NAME}=`);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Secure");

    const parsed = parseCookies(
      `foo=bar; ${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; theme=obsidian`,
    );
    expect(parsed[ADMIN_COOKIE_NAME]).toBe(token);
  });

  it("sanitizes CSV formula injection payloads cleanly", async () => {
    const { escapeCsvCell } = await import("@/lib/analyticsQueries");

    expect(escapeCsvCell("=CMD('calc')")).toBe("\"'=CMD('calc')\"");
    expect(escapeCsvCell("+1+1")).toBe('"\'+1+1"');
    expect(escapeCsvCell("@SUM(A1)")).toBe('"\'@SUM(A1)"');
    expect(escapeCsvCell("Jaipur, Rajasthan")).toBe('"Jaipur, Rajasthan"');
    expect(escapeCsvCell("safe")).toBe("safe");
  });
});
