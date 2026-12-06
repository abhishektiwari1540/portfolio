import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();

describe("Canonical Portfolio Knowledge Base (Unit)", () => {
  it("exports unified canonical portfolio facts with 3+ years experience and verified projects", async () => {
    const {
      PROFILE,
      FACTS,
      PROJECTS_META,
      WORK_EXPERIENCE,
      SERVICES,
      TECH_CATEGORIES,
      KEY_DELIVERABLES,
      FAQS,
      STACK,
      FALLBACK_BLOGS,
    } = await import("@/data/portfolio");

    expect(PROFILE.name).toBe("Abhishek Tiwari");
    expect(PROFILE.experienceYears).toBe("3+");
    expect(PROFILE.siteUrl).toBe("https://www.abhishektiwari.online");
    expect(FACTS.find((f) => f.value === "3+")).toBeDefined();

    expect(PROJECTS_META).toHaveLength(5);
    const byId = Object.fromEntries(PROJECTS_META.map((p) => [p.id, p]));
    expect(byId.richestlife.role).toMatch(/Energy Management/i);
    expect(byId.richestlife.blurb).toMatch(/Super Life Code/i);
    expect(byId.safegent.role).toMatch(
      /Security Operations & Guard Rostering/i,
    );
    expect(byId.idmitra.role).toMatch(/ID Card/i);
    expect(byId.tenniskhelo.name).toBe("TennisKhelo");
    expect(byId.ghpjaipur.name).toBe("GHP Jaipur");

    expect(WORK_EXPERIENCE.length).toBeGreaterThanOrEqual(3);
    expect(SERVICES.length).toBe(7);
    expect(TECH_CATEGORIES.length).toBeGreaterThanOrEqual(6);
    expect(KEY_DELIVERABLES.length).toBeGreaterThanOrEqual(6);
    expect(FAQS.length).toBeGreaterThanOrEqual(4);
    expect(STACK.length).toBeGreaterThan(10);
    expect(FALLBACK_BLOGS.length).toBeGreaterThanOrEqual(3);
  });

  it("removes stale 2.3+ years and 2022 timeline drift from pages and index.html", () => {
    const aboutSource = readFileSync(
      path.resolve(ROOT_DIR, "src/components/pages/About.jsx"),
      "utf-8",
    );
    const workSource = readFileSync(
      path.resolve(ROOT_DIR, "src/components/pages/Work.jsx"),
      "utf-8",
    );
    const indexHtml = readFileSync(
      path.resolve(ROOT_DIR, "index.html"),
      "utf-8",
    );

    expect(aboutSource).not.toContain("2.3+");
    expect(workSource).not.toContain("2022 to now");
    expect(indexHtml).not.toContain("seo-sync.js");
    expect(indexHtml).not.toContain("Fintech Asset &amp; Investment Analytics");
    expect(indexHtml).not.toContain(
      "Identity &amp; Biometric Security Verification Engine",
    );
  });
});

describe("XSS-Safe Markdown Renderer (Unit)", () => {
  it("neutralizes javascript:, data:, and quote attribute injections while keeping safe links", async () => {
    const { renderMarkdown } = await import("@/lib/markdown");

    const unsafe = [
      "[xss](javascript:alert(1))",
      "[data](data:text/html,<script>alert(1)</script>)",
      '[attr](https://example.com" onmouseover="alert(1))',
      "<script>alert(1)</script>",
      "[GitHub](https://github.com/abhishektiwari1540)",
      "[Email](mailto:abhishektiwari1540@gmail.com)",
    ].join("\n\n");

    const html = renderMarkdown(unsafe);
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("data:text/html");
    expect(html).not.toContain('onmouseover="alert');
    expect(html).not.toContain("<script>");
    expect(html).toContain('href="https://github.com/abhishektiwari1540"');
    expect(html).toContain('href="mailto:abhishektiwari1540@gmail.com"');
  });
});

describe("Dynamic Route Metadata & JSON-LD Builder (Unit)", () => {
  it("builds route-specific canonical links, meta tags, and Schema.org JSON-LD graphs", async () => {
    const { buildRouteSeo, buildBlogArticleSeo } = await import("@/lib/seo");

    const aboutSeo = buildRouteSeo("/about");
    expect(aboutSeo.canonical).toBe("https://www.abhishektiwari.online/about");
    expect(aboutSeo.links).toContainEqual({
      rel: "canonical",
      href: "https://www.abhishektiwari.online/about",
    });
    expect(aboutSeo.meta).toContainEqual({
      property: "og:url",
      content: "https://www.abhishektiwari.online/about",
    });
    expect(
      aboutSeo.jsonLd.some((node) => node["@type"] === "ProfilePage"),
    ).toBe(true);

    const homeSeo = buildRouteSeo("/");
    expect(homeSeo.jsonLd.some((node) => node["@type"] === "WebSite")).toBe(
      true,
    );
    expect(homeSeo.jsonLd.some((node) => node["@type"] === "FAQPage")).toBe(
      true,
    );

    const articleSeo = buildBlogArticleSeo({
      slug: "clean-architecture-ts",
      title: "Clean Architecture in TypeScript",
      metaDescription: "Deep dive into domain isolation.",
      publishedAt: "2026-10-13",
      coverUrl: "https://images.unsplash.com/photo-1.jpg",
    });
    expect(articleSeo.canonical).toBe(
      "https://www.abhishektiwari.online/blog/clean-architecture-ts",
    );
    expect(
      articleSeo.jsonLd.some((node) => node["@type"] === "BlogPosting"),
    ).toBe(true);
    expect(
      articleSeo.jsonLd.some((node) => node["@type"] === "BreadcrumbList"),
    ).toBe(true);
  });
});
