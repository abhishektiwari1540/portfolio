// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";

const mockQuery = vi.fn();

vi.mock("../../src/lib/db.js", () => ({
  query: (...args) => mockQuery(...args),
  isDatabaseConfigured: () => true,
}));

describe("Admin & Tracking Serverless Endpoints (TDD Integration)", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    process.env.ADMIN_SESSION_SECRET =
      "vitest-admin-session-secret-0123456789abcdef";
    process.env.IP_HASH_SALT = "vitest-ip-hash-salt-0123456789";
  });

  it("POST /api/track rejects GET, rejects /admin paths, records visit_start and monotonic heartbeat", async () => {
    const trackMod = await import("../../api/track.js");

    const getRes = await trackMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/track", {
        method: "GET",
      }),
    );
    expect(getRes.status).toBe(405);

    const adminTrackRes = await trackMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "visit_start",
          sessionId: "11111111-1111-4111-8111-111111111111",
          path: "/admin",
        }),
      }),
    );
    expect(adminTrackRes.status).toBe(400);

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }],
    });

    const startRes = await trackMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "203.0.113.88",
          "x-vercel-ip-country": "IN",
          "x-vercel-ip-city": "Jaipur",
          "user-agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36",
        },
        body: JSON.stringify({
          kind: "visit_start",
          sessionId: "11111111-1111-4111-8111-111111111111",
          path: "/work",
          pageTitle: "Work — Abhishek Tiwari",
          referrer: "https://www.google.com/",
          viewportWidth: 1440,
          viewportHeight: 900,
        }),
      }),
    );
    expect(startRes.status).toBe(201);
    const startJson = await startRes.json();
    expect(startJson.ok).toBe(true);
    expect(startJson.visitId).toBe("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");

    expect(mockQuery).toHaveBeenCalledTimes(1);
    const [insertSql, insertParams] = mockQuery.mock.calls[0];
    expect(insertSql).toContain("INSERT INTO site_visits");
    expect(insertParams).toContain("203.0.113.88");
    expect(insertParams).toContain("/work");
    expect(insertParams).toContain("IN");
    expect(insertParams).toContain("Jaipur");

    mockQuery.mockResolvedValueOnce({ rows: [{ id: startJson.visitId }] });
    const hbRes = await trackMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "visit_heartbeat",
          visitId: startJson.visitId,
          activeDwellMs: 42000,
          totalDwellMs: 45000,
          maxScrollPct: 80,
          isExit: false,
        }),
      }),
    );
    expect(hbRes.status).toBe(200);
    const [hbSql] = mockQuery.mock.calls[1];
    expect(hbSql).toContain("GREATEST(active_dwell_ms");
  });

  it("enforces login rate limiting, HttpOnly cookie issuance, and forced password change gate", async () => {
    const { hashPassword, ADMIN_COOKIE_NAME } = await import("@/lib/adminAuth");
    const loginMod = await import("../../api/admin/login.js");
    const analyticsMod = await import("../../api/admin/analytics.js");
    const changePwMod = await import("../../api/admin/change-password.js");

    // 1. Rate-limit exceeded (>5 failed attempts) returns 429
    mockQuery.mockResolvedValueOnce({ rows: [{ failed_count: "5" }] });
    const lockedRes = await loginMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "198.51.100.12",
        },
        body: JSON.stringify({
          username: "abhishek",
          password: "wrong",
        }),
      }),
    );
    expect(lockedRes.status).toBe(429);

    // 2. Valid login with must_change_password = true returns HttpOnly cookie + mustChangePassword flag
    const initialHash = hashPassword("SeedForced#2026!");
    mockQuery
      .mockResolvedValueOnce({ rows: [{ failed_count: "0" }] }) // rate limit check
      .mockResolvedValueOnce({
        rows: [
          {
            id: "user-1",
            username: "abhishek",
            password_hash: initialHash,
            must_change_password: true,
          },
        ],
      }) // user lookup
      .mockResolvedValueOnce({ rows: [] }) // insert login attempt
      .mockResolvedValueOnce({ rows: [{ id: "session-1" }] }); // insert session

    const loginRes = await loginMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "198.51.100.12",
        },
        body: JSON.stringify({
          username: "abhishek",
          password: "SeedForced#2026!",
        }),
      }),
    );
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.ok).toBe(true);
    expect(loginData.user.mustChangePassword).toBe(true);
    const setCookie = loginRes.headers.get("set-cookie");
    expect(setCookie).toContain(`${ADMIN_COOKIE_NAME}=`);
    const cookiePair = setCookie.split(";")[0];

    // 3. Accessing analytics while must_change_password=true fails with 403 PASSWORD_CHANGE_REQUIRED
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          session_id: "session-1",
          user_id: "user-1",
          username: "abhishek",
          must_change_password: true,
          expires_at: new Date(Date.now() + 3600_000).toISOString(),
          revoked_at: null,
        },
      ],
    });
    const blockedAnalytics = await analyticsMod.default.fetch(
      new Request(
        "https://www.abhishektiwari.online/api/admin/analytics?range=7d",
        {
          headers: { cookie: cookiePair },
        },
      ),
    );
    expect(blockedAnalytics.status).toBe(403);
    const blockedJson = await blockedAnalytics.json();
    expect(blockedJson.code).toBe("PASSWORD_CHANGE_REQUIRED");

    // 4. Changing password updates hash and clears must_change_password
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            session_id: "session-1",
            user_id: "user-1",
            username: "abhishek",
            password_hash: initialHash,
            must_change_password: true,
            expires_at: new Date(Date.now() + 3600_000).toISOString(),
            revoked_at: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] });

    const changeRes = await changePwMod.default.fetch(
      new Request(
        "https://www.abhishektiwari.online/api/admin/change-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: cookiePair,
          },
          body: JSON.stringify({
            currentPassword: "SeedForced#2026!",
            newPassword: "NewStrongPortfolio#2027",
          }),
        },
      ),
    );
    expect(changeRes.status).toBe(200);
    const changeJson = await changeRes.json();
    expect(changeJson.ok).toBe(true);
    expect(changeJson.mustChangePassword).toBe(false);
  });

  it("GET /api/admin/analytics returns daily stats, page rankings, geo/IP feed, and CSV export", async () => {
    const { signSessionToken, ADMIN_COOKIE_NAME } =
      await import("@/lib/adminAuth");
    const analyticsMod = await import("../../api/admin/analytics.js");
    const exportMod = await import("../../api/admin/export.js");

    const token = signSessionToken(
      {
        sid: "session-2",
        uid: "user-1",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      process.env.ADMIN_SESSION_SECRET,
    );
    const cookie = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`;

    const unlockedSessionRow = {
      session_id: "session-2",
      user_id: "user-1",
      username: "abhishek",
      must_change_password: false,
      expires_at: new Date(Date.now() + 3600_000).toISOString(),
      revoked_at: null,
    };

    mockQuery
      .mockResolvedValueOnce({ rows: [unlockedSessionRow] }) // session lookup
      .mockResolvedValueOnce({
        rows: [
          {
            total_requests: "120",
            human_views: "95",
            bot_hits: "25",
            unique_ips: "42",
            unique_visitors: "40",
            avg_dwell_sec: "94.5",
            median_dwell_sec: "78.0",
            avg_scroll_pct: "68",
            live_visitors: "3",
          },
        ],
      }) // overview
      .mockResolvedValueOnce({
        rows: [
          {
            day: "2026-12-06",
            total_requests: "50",
            human_views: "40",
            bot_hits: "10",
            unique_ips: "21",
            avg_dwell_sec: "88.0",
          },
          {
            day: "2026-12-07",
            total_requests: "70",
            human_views: "55",
            bot_hits: "15",
            unique_ips: "25",
            avg_dwell_sec: "98.0",
          },
        ],
      }) // dailySeries
      .mockResolvedValueOnce({
        rows: [
          {
            rank: "1",
            path: "/work",
            views: "42",
            unique_ips: "28",
            avg_dwell_sec: "132.4",
            median_dwell_sec: "110.0",
            avg_scroll_pct: "79",
            bounce_rate_pct: "18.5",
            share_pct: "44.2",
            composite_score: "94.2",
          },
          {
            rank: "2",
            path: "/contact",
            views: "8",
            unique_ips: "7",
            avg_dwell_sec: "24.1",
            median_dwell_sec: "19.0",
            avg_scroll_pct: "41",
            bounce_rate_pct: "62.5",
            share_pct: "8.4",
            composite_score: "28.6",
          },
        ],
      }) // pageRankings
      .mockResolvedValueOnce({
        rows: [
          {
            country_code: "IN",
            city: "Jaipur",
            visits: "52",
            unique_ips: "24",
          },
          {
            country_code: "US",
            city: "San Francisco",
            visits: "21",
            unique_ips: "10",
          },
        ],
      }) // geo
      .mockResolvedValueOnce({
        rows: [
          { channel: "AI Search", visits: "30" },
          { channel: "Organic Search", visits: "35" },
        ],
      }) // channels
      .mockResolvedValueOnce({
        rows: [
          { bot_name: "GPTBot", bot_category: "ai_crawler", hits: "14" },
          { bot_name: "Googlebot", bot_category: "search_engine", hits: "11" },
        ],
      }) // bots
      .mockResolvedValueOnce({
        rows: [
          { device_type: "desktop", browser: "Chrome", visits: "72" },
          { device_type: "mobile", browser: "Safari", visits: "23" },
        ],
      }) // devices
      .mockResolvedValueOnce({
        rows: [
          {
            id: "v1",
            ip_address: "203.0.113.88",
            country_code: "IN",
            city: "Jaipur",
            path: "/work",
            active_dwell_ms: 132000,
            max_scroll_pct: 85,
            traffic_channel: "AI Search",
            device_type: "desktop",
            browser: "Chrome",
            os: "macOS",
            is_bot: false,
            bot_name: null,
            visit_started_at: "2026-12-07T18:00:00Z",
          },
        ],
      }) // recentVisits
      .mockResolvedValueOnce({
        rows: [
          {
            event_name: "project_modal_open",
            event_target: "TennisKhelo",
            total: "19",
          },
        ],
      }); // topEvents

    const res = await analyticsMod.default.fetch(
      new Request(
        "https://www.abhishektiwari.online/api/admin/analytics?range=30d&traffic=humans",
        { headers: { cookie } },
      ),
    );
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.overview.totalRequests).toBe(120);
    expect(data.overview.medianDwellSeconds).toBe(78);
    expect(data.dailySeries).toHaveLength(2);
    expect(data.pageRankings[0].path).toBe("/work");
    expect(data.mostRankedPage.path).toBe("/work");
    expect(data.leastRankedPage.path).toBe("/contact");
    expect(data.botBreakdown[0].botName).toBe("GPTBot");
    expect(data.recentVisits[0].ipAddress).toBe("203.0.113.88");

    // CSV export escapes dangerous formulas
    mockQuery
      .mockResolvedValueOnce({ rows: [unlockedSessionRow] })
      .mockResolvedValueOnce({
        rows: [
          {
            visit_started_at: "2026-12-07T18:00:00Z",
            ip_address: "203.0.113.88",
            country_code: "IN",
            city: "=CMD()",
            path: "/work",
            active_dwell_ms: 45000,
            max_scroll_pct: 90,
            traffic_channel: "Direct",
            device_type: "desktop",
            browser: "Chrome",
            is_bot: false,
            bot_name: "",
          },
        ],
      });

    const csvRes = await exportMod.default.fetch(
      new Request(
        "https://www.abhishektiwari.online/api/admin/export?range=7d",
        { headers: { cookie } },
      ),
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toContain("text/csv");
    const csvText = await csvRes.text();
    expect(csvText).toContain("\"'=CMD()");
  });
});
