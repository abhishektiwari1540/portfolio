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
  return new RegExp(`^${sourcePattern}$`);
}

describe("Vercel Speed Insights Integration (Unit)", () => {
  it("declares @vercel/speed-insights in package.json dependencies", () => {
    const pkg = readJson("package.json");
    expect(pkg.dependencies).toBeDefined();
    expect(pkg.dependencies["@vercel/speed-insights"]).toBeTruthy();
  });

  it("resolves and exports the SpeedInsights React component from @vercel/speed-insights/react", async () => {
    const specifier = "@vercel/speed-insights/react";
    const mod = await import(/* @vite-ignore */ specifier);
    expect(mod.SpeedInsights).toBeDefined();
    expect(typeof mod.SpeedInsights).toBe("function");
  });

  it("excludes /_vercel/speed-insights/* endpoints from vercel.json SPA rewrite", () => {
    const vercelConfig = readJson("vercel.json");
    const spaRewrite = vercelConfig.rewrites.find(
      (r) => r.destination === "/index.html",
    );
    expect(spaRewrite).toBeDefined();

    const matcher = compileVercelRewriteRegex(spaRewrite.source);
    expect(matcher.test("/_vercel/speed-insights/script.js")).toBe(false);
    expect(matcher.test("/_vercel/speed-insights/vitals")).toBe(false);
  });
});

describe("Vercel Speed Insights Integration (App Entry & Router Integration)", () => {
  beforeEach(() => {
    sessionStorage.setItem("at-intro", "done");
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    });
  });

  it("mounts <SpeedInsights /> alongside <Analytics /> via mountApp()", async () => {
    const { mountApp } = await import("@/main");
    const rootEl = document.createElement("div");
    rootEl.id = "root";
    document.body.appendChild(rootEl);

    const root = mountApp(rootEl);
    try {
      await waitFor(() => {
        const analyticsScript = document.head.querySelector(
          'script[data-sdkn="@vercel/analytics/react"]',
        );
        const speedScript = document.head.querySelector(
          'script[src*="speed-insights"]',
        );
        expect(analyticsScript).not.toBeNull();
        expect(speedScript).not.toBeNull();
        expect(speedScript.getAttribute("src")).toBe(
          "https://va.vercel-scripts.com/v1/speed-insights/script.debug.js",
        );
        expect(speedScript.getAttribute("data-sdkn")).toBe(
          "@vercel/speed-insights/react",
        );
        expect(speedScript.getAttribute("data-sdkv")).toBe("2.1.1");
        expect(speedScript.defer).toBe(true);
        expect(typeof window.si).toBe("function");
      });
    } finally {
      await act(async () => {
        root.unmount();
      });
      rootEl.remove();
    }
  });

  it("renders <SpeedInsights /> inside App and forwards beforeSend hook", async () => {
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
        speedInsightsProps={{ beforeSend }}
      />,
    );

    await waitFor(() => {
      expect(getByText("Full Stack")).toBeTruthy();
      const speedScript = document.head.querySelector(
        'script[src*="speed-insights"]',
      );
      expect(speedScript).not.toBeNull();
      expect(typeof window.si).toBe("function");
      expect(window.siq).toContainEqual(["beforeSend", beforeSend]);
    });
  });

  it("keeps SpeedInsights mounted without duplicating script tags across TanStack Router transitions", async () => {
    const { App, createAppRouter } = await import("@/main");
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const router = createAppRouter({ history });

    const { getByText } = render(<App router={router} />);

    await waitFor(() => {
      expect(getByText("Full Stack")).toBeTruthy();
      expect(
        document.head.querySelectorAll('script[src*="speed-insights"]').length,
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

    expect(
      document.head.querySelectorAll('script[src*="speed-insights"]').length,
    ).toBe(1);
    expect(typeof window.si).toBe("function");
  });
});
