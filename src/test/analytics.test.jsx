import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { render, waitFor, act } from "@testing-library/react";
import { createMemoryHistory } from "@tanstack/react-router";

const ROOT_DIR = process.cwd();

function readJson(relativePath) {
  const fullPath = path.resolve(ROOT_DIR, relativePath);
  return JSON.parse(readFileSync(fullPath, "utf-8"));
}

function compileVercelRewriteRegex(sourcePattern) {
  // Vercel `source` uses path-to-regexp / regex capture groups like `/((?!...).*)`
  return new RegExp(`^${sourcePattern}$`);
}

describe("Vercel Analytics Integration (Unit)", () => {
  it("declares @vercel/analytics in package.json dependencies", () => {
    const pkg = readJson("package.json");
    expect(pkg.dependencies).toBeDefined();
    expect(pkg.dependencies["@vercel/analytics"]).toBeTruthy();
  });

  it("resolves and exports the Analytics React component from @vercel/analytics/react", async () => {
    const specifier = "@vercel/analytics/react";
    const mod = await import(/* @vite-ignore */ specifier);
    expect(mod.Analytics).toBeDefined();
    expect(typeof mod.Analytics).toBe("function");
  });

  it("configures vercel.json rewrites so SPA routes hit /index.html while /_vercel/* and static assets are excluded", () => {
    const vercelConfig = readJson("vercel.json");
    expect(Array.isArray(vercelConfig.rewrites)).toBe(true);
    expect(vercelConfig.rewrites.length).toBeGreaterThan(0);

    const spaRewrite = vercelConfig.rewrites.find(
      (r) => r.destination === "/index.html",
    );
    expect(spaRewrite).toBeDefined();

    const matcher = compileVercelRewriteRegex(spaRewrite.source);

    // SPA routes should rewrite to /index.html
    for (const spaPath of [
      "/",
      "/about",
      "/work",
      "/services",
      "/contact",
      "/blog",
    ]) {
      expect(matcher.test(spaPath)).toBe(true);
    }

    // Vercel Analytics and internal Vercel system routes MUST NOT be rewritten to /index.html
    for (const vercelPath of [
      "/_vercel/insights/script.js",
      "/_vercel/insights/view",
      "/_vercel/insights/event",
      "/_vercel/speed-insights/script.js",
    ]) {
      expect(matcher.test(vercelPath)).toBe(false);
    }

    // Existing static asset exclusions must stay excluded
    for (const staticPath of [
      "/assets/index.js",
      "/sitemap.xml",
      "/robots.txt",
      "/llms.txt",
      "/favicon.svg",
      "/og.png",
      "/og-image.png",
      "/apple-touch-icon.png",
    ]) {
      expect(matcher.test(staticPath)).toBe(false);
    }
  });
});

describe("Vercel Analytics Integration (App Entry & Router Integration)", () => {
  beforeEach(() => {
    sessionStorage.setItem("at-intro", "done");
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    });
  });

  it("preserves missing #root guard and mounts App via mountApp()", async () => {
    const { mountApp } = await import("@/main");
    expect(typeof mountApp).toBe("function");
    expect(() => mountApp(null)).toThrow(
      "Root element #root not found in index.html",
    );

    const rootEl = document.createElement("div");
    rootEl.id = "root";
    document.body.appendChild(rootEl);

    const root = mountApp(rootEl);
    try {
      await waitFor(() => {
        const script = document.head.querySelector(
          'script[data-sdkn="@vercel/analytics/react"]',
        );
        expect(script).not.toBeNull();
        expect(script.getAttribute("src")).toBe(
          "https://va.vercel-scripts.com/v1/script.debug.js",
        );
        expect(script.getAttribute("data-sdkv")).toBe("2.0.1");
        expect(typeof window.va).toBe("function");
      });
    } finally {
      await act(async () => {
        root.unmount();
      });
      rootEl.remove();
    }
  });

  it("renders <Analytics /> inside App and injects the Vercel Analytics script and beforeSend hook", async () => {
    const { App, createAppRouter, createAppQueryClient } =
      await import("@/main");
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const router = createAppRouter({ history });
    const queryClient = createAppQueryClient();
    const beforeSend = vi.fn((event) => event);

    const { getByText } = render(
      <App
        router={router}
        queryClient={queryClient}
        analyticsProps={{ mode: "production", beforeSend }}
      />,
    );

    await waitFor(() => {
      expect(getByText("Full Stack")).toBeTruthy();
      const script = document.head.querySelector(
        'script[src*="/_vercel/insights/script.js"]',
      );
      expect(script).not.toBeNull();
      expect(script.getAttribute("data-sdkn")).toBe("@vercel/analytics/react");
      expect(script.defer).toBe(true);
      expect(window.vaq).toContainEqual(["beforeSend", beforeSend]);
    });
  });

  it("keeps Vercel Analytics mounted without duplicating script tags across TanStack Router transitions and 404 route", async () => {
    const { App, createAppRouter } = await import("@/main");
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const router = createAppRouter({ history });

    const { getByText } = render(
      <App router={router} analyticsProps={{ mode: "production" }} />,
    );

    await waitFor(() => {
      expect(getByText("Full Stack")).toBeTruthy();
      expect(
        document.head.querySelectorAll(
          'script[src*="/_vercel/insights/script.js"]',
        ).length,
      ).toBe(1);
    });

    await act(async () => {
      await router.navigate({ to: "/about" });
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/about");
    });

    await act(async () => {
      await router.navigate({ to: "/blog" });
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/blog");
      expect(getByText("Daily AI Champion Blog Archive")).toBeTruthy();
    });

    await act(async () => {
      await router.navigate({ to: "/nonexistent-route-check" });
    });

    await waitFor(() => {
      expect(getByText("Page not found")).toBeTruthy();
    });

    // Script should remain mounted once (not duplicated on route changes)
    expect(
      document.head.querySelectorAll(
        'script[src*="/_vercel/insights/script.js"]',
      ).length,
    ).toBe(1);
    expect(typeof window.va).toBe("function");
  });
});
