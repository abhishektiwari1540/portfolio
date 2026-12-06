import { describe, it, expect, beforeEach, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, waitFor, act, fireEvent } from "@testing-library/react";
import { createMemoryHistory } from "@tanstack/react-router";

const ROOT_DIR = process.cwd();

describe("Routes, Blog Slug Indexing, Bug Fixes & Cleanup (Integration)", () => {
  beforeEach(() => {
    sessionStorage.setItem("at-intro", "done");
    vi.restoreAllMocks();
  });

  it("removes legacy unauthenticated PHP files and unused @supabase/supabase-js", () => {
    expect(existsSync(path.resolve(ROOT_DIR, "receive-blog.php"))).toBe(false);
    expect(existsSync(path.resolve(ROOT_DIR, "receive-seo.php"))).toBe(false);
    expect(existsSync(path.resolve(ROOT_DIR, "public/receive-seo.php"))).toBe(
      false,
    );

    const pkg = JSON.parse(
      readFileSync(path.resolve(ROOT_DIR, "package.json"), "utf-8"),
    );
    expect(pkg.dependencies["@supabase/supabase-js"]).toBeUndefined();
  });

  it("preserves live API champion in ChampionBlogSection without overwriting in finally", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        champion: {
          title: "Live API Champion Architecture",
          slug: "live-api-champion-architecture",
          targetKeyword: "Live API",
          seoScore: 99,
          publishedAt: "2026-12-06",
          coverUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c",
          tldrSummary: "Live champion summary must persist after fetch.",
          contentMarkdown: "## Live Content",
          hashtags: ["#API"],
        },
      }),
    });

    const { App, createAppRouter } = await import("@/main");
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const router = createAppRouter({ history });

    const { getByText } = render(<App router={router} />);

    await waitFor(() => {
      expect(getByText("Live API Champion Architecture")).toBeTruthy();
    });

    // Ensure it stays live after async microtasks settle
    await new Promise((r) => setTimeout(r, 50));
    expect(getByText("Live API Champion Architecture")).toBeTruthy();
  });

  it("renders dedicated /work, /services, and /contact routes without redirecting back to /", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    });

    const { App, createAppRouter } = await import("@/main");
    const history = createMemoryHistory({ initialEntries: ["/work"] });
    const router = createAppRouter({ history });

    const { getByText } = render(<App router={router} />);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/work");
      expect(getByText("Selected work")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate({ to: "/services" });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/services");
      expect(getByText("Work Experience")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate({ to: "/contact" });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/contact");
      expect(getByText("Copy address")).toBeTruthy();
    });
  });

  it("renders clean indexable /blog/$slug article routes and interactive API-powered search on /blog", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/api/search")) {
        return {
          ok: true,
          json: async () => ({
            query: "tenniskhelo",
            summary:
              "TennisKhelo is a real-time court booking and tournament platform.",
            results: [
              {
                type: "project",
                title: "TennisKhelo",
                summary: "Court Booking & Racket Sports Platform",
                url: "/work",
              },
            ],
            suggestions: ["TennisKhelo WebSockets", "Laravel APIs"],
          }),
        };
      }
      if (url.includes("typescript-clean-code-architecture-enterprise")) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            blog: {
              title: "TypeScript Clean Code Architecture",
              slug: "typescript-clean-code-architecture-enterprise",
              targetKeyword: "TypeScript",
              metaDescription: "Domain-driven microservices.",
              tldrSummary: "Clean Architecture TLDR.",
              seoScore: 97,
              publishedAt: "2026-12-06",
              contentMarkdown: "## Clean Architecture\n\nPure domain core.",
              hashtags: ["#TypeScript"],
            },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({ success: false }),
      };
    });

    const { App, createAppRouter } = await import("@/main");
    const history = createMemoryHistory({
      initialEntries: ["/blog/typescript-clean-code-architecture-enterprise"],
    });
    const router = createAppRouter({ history });

    const { getByText, getByPlaceholderText } = render(
      <App router={router} />,
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/blog/typescript-clean-code-architecture-enterprise",
      );
      expect(getByText("TypeScript Clean Code Architecture")).toBeTruthy();
      expect(getByText("Clean Architecture TLDR.")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate({ to: "/blog" });
    });

    const searchInput = await waitFor(() =>
      getByPlaceholderText(/Search/i),
    );
    fireEvent.change(searchInput, { target: { value: "tenniskhelo" } });

    await waitFor(() => {
      expect(
        getByText(
          "TennisKhelo is a real-time court booking and tournament platform.",
        ),
      ).toBeTruthy();
    });
  });

  it("generates accurate llms.txt, llms-full.txt, openapi.json, robots.txt, and sitemap.xml via SEO generator", async () => {
    const { buildSeoArtifacts } = await import("../../scripts/generate-seo-assets.mjs");
    const artifacts = await buildSeoArtifacts({ fetchRemoteBlogs: false });

    expect(artifacts.llmsTxt).toContain("3+ years");
    expect(artifacts.llmsTxt).toContain("TennisKhelo");
    expect(artifacts.llmsTxt).toContain("IDMitra");
    expect(artifacts.llmsTxt).toContain("GHP Jaipur");
    expect(artifacts.llmsTxt).toContain("/api/search");
    expect(artifacts.llmsTxt).not.toContain("Python");
    expect(artifacts.llmsTxt).not.toContain("Kubernetes");

    expect(artifacts.llmsFullTxt).toContain("Super Life Code");
    expect(artifacts.llmsFullTxt).toContain("Guard Rostering");

    const openapi = JSON.parse(artifacts.openApiJson);
    expect(openapi.paths["/api/profile"]).toBeDefined();
    expect(openapi.paths["/api/search"]).toBeDefined();
    expect(openapi.paths["/api/projects"]).toBeDefined();
    expect(openapi.paths["/api/blogs"]).toBeDefined();

    expect(artifacts.robotsTxt).toContain("User-agent: OAI-SearchBot");
    expect(artifacts.robotsTxt).toContain("User-agent: GPTBot");
    expect(artifacts.robotsTxt).toContain("Sitemap:");

    expect(artifacts.sitemapXml).toContain("/blog</loc>");
    expect(artifacts.sitemapXml).toContain("/work</loc>");
    expect(artifacts.sitemapXml).toContain("/services</loc>");
    expect(artifacts.sitemapXml).toContain("/contact</loc>");
    expect(artifacts.sitemapXml).toContain(
      "/blog/typescript-clean-code-architecture-enterprise</loc>",
    );
  });

  it("injects route-specific canonical, title, JSON-LD, and HTML body cleanly in prerender template", async () => {
    const { injectRouteHtml } = await import("../../scripts/prerender.mjs");
    const { buildRouteSeo } = await import("@/lib/seo");
    const templateHtml = readFileSync(
      path.resolve(ROOT_DIR, "index.html"),
      "utf-8",
    );

    const seo = buildRouteSeo("/about");
    const out = injectRouteHtml(
      templateHtml,
      seo,
      "<main><h1>About Render</h1></main>",
    );

    expect(out).toContain("<title>About — Abhishek Tiwari</title>");
    expect(out).toContain(
      '<link rel="canonical" href="https://www.abhishektiwari.online/about" />',
    );
    expect(out).toContain('"@type":"ProfilePage"');
    expect(out).toContain("<main><h1>About Render</h1></main>");
    expect(out).not.toContain('class="seo-fallback"');
  });
});
