import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, waitFor, fireEvent, act } from "@testing-library/react";
import { createMemoryHistory } from "@tanstack/react-router";

const SAMPLE_ANALYTICS = {
  range: "7d",
  traffic: "humans",
  overview: {
    totalRequests: 240,
    humanViews: 190,
    botHits: 50,
    uniqueIps: 84,
    uniqueVisitors: 79,
    avgDwellSeconds: 112.4,
    medianDwellSeconds: 86.0,
    avgScrollPct: 74,
    liveVisitors: 4,
  },
  mostRankedPage: {
    rank: 1,
    path: "/work",
    views: 88,
    uniqueIps: 54,
    avgDwellSeconds: 145.2,
    medianDwellSeconds: 120.0,
    avgScrollPct: 82,
    bounceRatePct: 14.0,
    sharePct: 46.3,
    compositeScore: 96.4,
  },
  leastRankedPage: {
    rank: 5,
    path: "/contact",
    views: 12,
    uniqueIps: 10,
    avgDwellSeconds: 22.0,
    medianDwellSeconds: 18.0,
    avgScrollPct: 40,
    bounceRatePct: 60.0,
    sharePct: 6.3,
    compositeScore: 24.5,
  },
  dailySeries: [
    {
      day: "2026-12-06",
      totalRequests: 105,
      humanViews: 85,
      botHits: 20,
      uniqueIps: 38,
      avgDwellSeconds: 102,
    },
    {
      day: "2026-12-07",
      totalRequests: 135,
      humanViews: 105,
      botHits: 30,
      uniqueIps: 46,
      avgDwellSeconds: 121,
    },
  ],
  pageRankings: [
    {
      rank: 1,
      path: "/work",
      views: 88,
      uniqueIps: 54,
      avgDwellSeconds: 145.2,
      medianDwellSeconds: 120.0,
      avgScrollPct: 82,
      bounceRatePct: 14.0,
      sharePct: 46.3,
      compositeScore: 96.4,
    },
    {
      rank: 5,
      path: "/contact",
      views: 12,
      uniqueIps: 10,
      avgDwellSeconds: 22.0,
      medianDwellSeconds: 18.0,
      avgScrollPct: 40,
      bounceRatePct: 60.0,
      sharePct: 6.3,
      compositeScore: 24.5,
    },
  ],
  geoBreakdown: [
    { countryCode: "IN", city: "Jaipur", visits: 110, uniqueIps: 44 },
    { countryCode: "US", city: "Austin", visits: 40, uniqueIps: 19 },
  ],
  trafficChannels: [
    { channel: "AI Search", visits: 64 },
    { channel: "Organic Search", visits: 72 },
  ],
  botBreakdown: [
    { botName: "GPTBot", botCategory: "ai_crawler", hits: 28 },
    { botName: "PerplexityBot", botCategory: "ai_crawler", hits: 22 },
  ],
  deviceBreakdown: [
    { deviceType: "desktop", browser: "Chrome", visits: 145 },
    { deviceType: "mobile", browser: "Safari", visits: 45 },
  ],
  recentVisits: [
    {
      id: "visit-1",
      ipAddress: "203.0.113.88",
      countryCode: "IN",
      city: "Jaipur",
      path: "/work",
      activeDwellMs: 120000,
      maxScrollPct: 88,
      trafficChannel: "AI Search",
      deviceType: "desktop",
      browser: "Chrome",
      os: "macOS",
      isBot: false,
      botName: null,
      visitStartedAt: "2026-12-07T18:05:00Z",
    },
  ],
  topEvents: [
    {
      eventName: "project_modal_open",
      eventTarget: "TennisKhelo",
      total: 32,
    },
  ],
  ipJourney: [],
};

describe("/admin Route, Auth Vault & Glassmorphism Dashboard (TDD UI)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("bypasses public Chrome/Preloader on /admin and renders Vault Login -> Forced Password Change -> Glass Command Center", async () => {
    let authed = false;
    let mustChangePassword = true;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/api/admin/session")) {
        if (!authed) {
          return {
            ok: false,
            status: 401,
            json: async () => ({ authenticated: false }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            authenticated: true,
            user: { username: "abhishek", mustChangePassword },
          }),
        };
      }
      if (url.includes("/api/admin/login") && init?.method === "POST") {
        authed = true;
        mustChangePassword = true;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            user: { username: "abhishek", mustChangePassword: true },
          }),
        };
      }
      if (url.includes("/api/admin/change-password")) {
        mustChangePassword = false;
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, mustChangePassword: false }),
        };
      }
      if (url.includes("/api/admin/analytics")) {
        return {
          ok: true,
          status: 200,
          json: async () => SAMPLE_ANALYTICS,
        };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    });

    const { App, createAppRouter } = await import("@/main");
    const history = createMemoryHistory({ initialEntries: ["/admin"] });
    const router = createAppRouter({ history });

    const {
      getByText,
      getAllByText,
      getByLabelText,
      queryByText,
      getByTestId,
    } = render(<App router={router} />);

    // Public portfolio Chrome "Let's talk" badge / Preloader should NOT appear on /admin
    await waitFor(() => {
      expect(getByText("Admin Vault")).toBeTruthy();
    });
    expect(queryByText("Let's talk")).toBeNull();

    // Sign in with seeded forced password
    fireEvent.change(getByLabelText(/Username/i), {
      target: { value: "abhishek" },
    });
    fireEvent.change(getByLabelText(/Password/i), {
      target: { value: "SeedForced#2026!" },
    });
    await act(async () => {
      fireEvent.click(getByText(/Unlock Command Center/i));
    });

    // Forced first-login password update screen appears
    await waitFor(() => {
      expect(getByText(/Mandatory Password Rotation/i)).toBeTruthy();
    });

    fireEvent.change(getByLabelText(/Current Seeded Password/i), {
      target: { value: "SeedForced#2026!" },
    });
    fireEvent.change(getByLabelText(/New Strong Password/i), {
      target: { value: "UltraSecure#Admin99" },
    });
    fireEvent.change(getByLabelText(/Confirm New Password/i), {
      target: { value: "UltraSecure#Admin99" },
    });
    await act(async () => {
      fireEvent.click(getByText(/Update & Enter Dashboard/i));
    });

    // Dashboard unlocks with KPI cards, rankings, IPs, and 3-theme Glassmorphism switcher
    await waitFor(() => {
      expect(getByText("203.0.113.88")).toBeTruthy();
      expect(getAllByText("/work").length).toBeGreaterThanOrEqual(2);
      expect(getByText("GPTBot")).toBeTruthy();
      expect(getByText("4")).toBeTruthy();
    });

    // Clicking an IP opens Single-IP Session Journey inspector
    await act(async () => {
      fireEvent.click(getByText("203.0.113.88"));
    });
    await waitFor(() => {
      expect(getByText(/Activity Timeline for 203\.0\.113\.88/i)).toBeTruthy();
    });

    const shell = getByTestId("admin-glass-shell");
    expect(shell.getAttribute("data-glass-theme")).toBe("obsidian");

    fireEvent.click(getByText("Emerald Prism"));
    expect(shell.getAttribute("data-glass-theme")).toBe("emerald");

    fireEvent.click(getByText("Cyber Frost"));
    expect(shell.getAttribute("data-glass-theme")).toBe("cyber");
  });
});
