import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();

describe("Public Portfolio & Search API Endpoints (Unit & Integration)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /api/profile returns canonical 3+ years profile, verified projects, and discovery URLs", async () => {
    const apiMod = await import("../../api/profile.js");
    const res = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/profile"),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("content-type")).toContain("application/json");

    const data = await res.json();
    expect(data.profile.name).toBe("Abhishek Tiwari");
    expect(data.profile.experienceYears).toBe("3+");
    expect(data.projects).toHaveLength(5);
    expect(data.discovery.llmsTxt).toBe(
      "https://www.abhishektiwari.online/llms.txt",
    );
    expect(data.discovery.openApi).toBe(
      "https://www.abhishektiwari.online/openapi.json",
    );
  });

  it("returns 405 on POST and 204 on OPTIONS for read-only public endpoints", async () => {
    const apiMod = await import("../../api/profile.js");

    const optionsRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/profile", {
        method: "OPTIONS",
      }),
    );
    expect(optionsRes.status).toBe(204);

    const postRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/profile", {
        method: "POST",
      }),
    );
    expect(postRes.status).toBe(405);
    expect(postRes.headers.get("allow")).toContain("GET");
  });

  it("GET /api/projects filters by tag/query and supports single project lookup by id", async () => {
    const apiMod = await import("../../api/projects.js");

    const allRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/projects"),
    );
    const allData = await allRes.json();
    expect(allData.count).toBe(5);

    const singleRes = await apiMod.default.fetch(
      new Request(
        "https://www.abhishektiwari.online/api/projects?id=tenniskhelo",
      ),
    );
    expect(singleRes.status).toBe(200);
    const singleData = await singleRes.json();
    expect(singleData.project.name).toBe("TennisKhelo");

    const missingRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/projects?id=unknown"),
    );
    expect(missingRes.status).toBe(404);

    const laravelRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/projects?tag=laravel"),
    );
    const laravelData = await laravelRes.json();
    expect(laravelData.projects.map((p) => p.id)).toEqual(
      expect.arrayContaining(["tenniskhelo", "idmitra", "ghpjaipur"]),
    );
  });

  it("GET /api/blogs syncs from career-digest.vercel.app and falls back cleanly on network failure", async () => {
    const apiMod = await import("../../api/blogs.js");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        champion: {
          slug: "live-api-post",
          title: "Live API Post",
          tldrSummary: "Live summary from API.",
        },
        blogs: [
          {
            slug: "live-api-post",
            title: "Live API Post",
            tldrSummary: "Live summary from API.",
          },
        ],
      }),
    });

    const liveRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/blogs"),
    );
    expect(liveRes.status).toBe(200);
    const liveData = await liveRes.json();
    expect(liveData.source).toBe("career-digest");
    expect(liveData.blogs[0].slug).toBe("live-api-post");

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("offline"));
    const fallbackRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/blogs"),
    );
    expect(fallbackRes.status).toBe(200);
    const fallbackData = await fallbackRes.json();
    expect(fallbackData.source).toBe("fallback");
    expect(fallbackData.blogs.length).toBeGreaterThanOrEqual(3);
  });

  it("GET /api/search returns ranked matches, AI summary, and suggestions across projects, services, skills, and synced blogs", async () => {
    const apiMod = await import("../../api/search.js");

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        blogs: [
          {
            slug: "websocket-match-scoring",
            title: "Real-Time WebSocket Match Scoring",
            targetKeyword: "WebSockets Node.js",
            tldrSummary: "Scaling low-latency sports telemetry.",
            hashtags: ["#WebSockets", "#NodeJS"],
          },
        ],
      }),
    });

    const res = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/search?q=websocket"),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.query).toBe("websocket");
    expect(data.results.length).toBeGreaterThan(0);
    expect(
      data.results.some((r) => r.url.includes("/blog/websocket-match-scoring")),
    ).toBe(true);
    expect(data.summary).toBeTruthy();
    expect(Array.isArray(data.suggestions)).toBe(true);
    expect(data.suggestions.length).toBeGreaterThan(0);

    const emptyRes = await apiMod.default.fetch(
      new Request("https://www.abhishektiwari.online/api/search"),
    );
    const emptyData = await emptyRes.json();
    expect(emptyData.suggestions.length).toBeGreaterThan(0);
    expect(emptyData.results.length).toBeGreaterThan(0);
  });

  it("excludes /api/*, /llms-full.txt, /openapi.json, and /.well-known/* in vercel.json rewrites", () => {
    const vercelConfig = JSON.parse(
      readFileSync(path.resolve(ROOT_DIR, "vercel.json"), "utf-8"),
    );
    const spaRewrite = vercelConfig.rewrites.find(
      (r) => r.destination === "/index.html",
    );
    const matcher = new RegExp(`^${spaRewrite.source}$`);

    for (const apiPath of [
      "/api/profile",
      "/api/projects",
      "/api/blogs",
      "/api/search",
      "/llms-full.txt",
      "/openapi.json",
      "/.well-known/ai-plugin.json",
    ]) {
      expect(matcher.test(apiPath)).toBe(false);
    }
  });
});
