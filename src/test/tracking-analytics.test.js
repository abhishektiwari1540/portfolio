import { describe, it, expect } from "vitest";

describe("Telemetry Parser, IP/Geo Extractor & Bot Classifier (TDD Unit)", () => {
  it("normalizes tracked paths and blocks admin/api paths", async () => {
    const { normalizeTrackedPath, isTrackablePath } =
      await import("@/lib/telemetry");

    expect(normalizeTrackedPath("/work/?utm_source=x#top")).toBe("/work");
    expect(normalizeTrackedPath("/")).toBe("/");
    expect(normalizeTrackedPath("")).toBe("/");

    expect(isTrackablePath("/")).toBe(true);
    expect(isTrackablePath("/blog/my-post")).toBe(true);
    expect(isTrackablePath("/admin")).toBe(false);
    expect(isTrackablePath("/admin/settings")).toBe(false);
    expect(isTrackablePath("/api/profile")).toBe(false);
  });

  it("extracts valid client IPv4/IPv6 addresses from proxy headers", async () => {
    const { extractClientIp } = await import("@/lib/telemetry");

    const h1 = new Headers({
      "x-vercel-forwarded-for": "203.0.113.45, 10.0.0.1",
      "x-forwarded-for": "198.51.100.2",
    });
    expect(extractClientIp(h1)).toBe("203.0.113.45");

    const h2 = new Headers({
      "x-forwarded-for": "::ffff:198.51.100.77, 10.0.0.1",
    });
    expect(extractClientIp(h2)).toBe("198.51.100.77");

    const h3 = new Headers({
      "x-real-ip": "2001:db8::1",
    });
    expect(extractClientIp(h3)).toBe("2001:db8::1");

    const spoofed = new Headers({
      "x-forwarded-for": "not-an-ip; DROP TABLE site_visits",
    });
    expect(extractClientIp(spoofed)).toBeNull();
  });

  it("decodes Vercel geolocation headers safely", async () => {
    const { extractGeoFromHeaders } = await import("@/lib/telemetry");

    const headers = new Headers({
      "x-vercel-ip-country": "IN",
      "x-vercel-ip-country-region": "RJ",
      "x-vercel-ip-city": "New%20Delhi",
      "x-vercel-ip-timezone": "Asia/Kolkata",
      "x-vercel-ip-latitude": "28.6139",
      "x-vercel-ip-longitude": "77.2090",
    });

    const geo = extractGeoFromHeaders(headers);
    expect(geo).toEqual({
      countryCode: "IN",
      countryRegion: "RJ",
      city: "New Delhi",
      timezone: "Asia/Kolkata",
      latitude: 28.6139,
      longitude: 77.209,
    });
  });

  it("classifies AI bots, search crawlers, and human desktop/mobile browsers", async () => {
    const { classifyUserAgent } = await import("@/lib/telemetry");

    const gptBot = classifyUserAgent(
      "Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    );
    expect(gptBot.isBot).toBe(true);
    expect(gptBot.botName).toBe("GPTBot");
    expect(gptBot.botCategory).toBe("ai_crawler");

    const perplexity = classifyUserAgent("PerplexityBot/1.0");
    expect(perplexity.isBot).toBe(true);
    expect(perplexity.botName).toBe("PerplexityBot");

    const googleBot = classifyUserAgent(
      "Googlebot/2.1 (+http://www.google.com/bot.html)",
    );
    expect(googleBot.isBot).toBe(true);
    expect(googleBot.botCategory).toBe("search_engine");

    const humanMac = classifyUserAgent(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    );
    expect(humanMac.isBot).toBe(false);
    expect(humanMac.botCategory).toBe("human");
    expect(humanMac.deviceType).toBe("desktop");
    expect(humanMac.os).toBe("macOS");
    expect(humanMac.browser).toBe("Chrome");

    const humanMobile = classifyUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    );
    expect(humanMobile.isBot).toBe(false);
    expect(humanMobile.deviceType).toBe("mobile");
    expect(humanMobile.os).toBe("iOS");
    expect(humanMobile.browser).toBe("Safari");
  });

  it("classifies referrer traffic channels and validates/clamps tracking payloads", async () => {
    const { classifyTrafficChannel, parseTrackPayload } =
      await import("@/lib/telemetry");

    expect(classifyTrafficChannel("", "")).toBe("Direct");
    expect(
      classifyTrafficChannel("https://www.abhishektiwari.online/work", ""),
    ).toBe("Direct");
    expect(classifyTrafficChannel("https://chatgpt.com/", "")).toBe(
      "AI Search",
    );
    expect(classifyTrafficChannel("https://www.perplexity.ai/search", "")).toBe(
      "AI Search",
    );
    expect(classifyTrafficChannel("https://www.google.com/", "")).toBe(
      "Organic Search",
    );
    expect(
      classifyTrafficChannel("https://github.com/abhishektiwari1540", ""),
    ).toBe("Social");
    expect(classifyTrafficChannel("https://news.ycombinator.com/", "")).toBe(
      "Referral",
    );

    const hb = parseTrackPayload({
      kind: "visit_heartbeat",
      visitId: "11111111-1111-4111-8111-111111111111",
      activeDwellMs: 999999999,
      totalDwellMs: -10,
      maxScrollPct: 145,
      isExit: true,
    });
    expect(hb.ok).toBe(true);
    expect(hb.data.activeDwellMs).toBe(1_800_000);
    expect(hb.data.totalDwellMs).toBe(0);
    expect(hb.data.maxScrollPct).toBe(100);

    const blockedAdmin = parseTrackPayload({
      kind: "visit_start",
      sessionId: "22222222-2222-4222-8222-222222222222",
      path: "/admin",
    });
    expect(blockedAdmin.ok).toBe(false);
  });
});
