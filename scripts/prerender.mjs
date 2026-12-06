import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build as viteBuild } from "vite";
import { buildBlogArticleSeo, buildRouteSeo } from "../src/lib/seo.js";
import { writeSeoArtifacts } from "./generate-seo-assets.mjs";

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildHeadMarkup(seo) {
  const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/</g, "\\u003c");
  const getMeta = (key, attr = "property") =>
    seo.meta.find((m) => m[attr] === key)?.content || "";

  return `<!--seo-head-start-->
    <title>${escapeHtmlAttr(seo.title)}</title>
    <meta name="description" content="${escapeHtmlAttr(seo.description)}" />
    <link rel="canonical" href="${escapeHtmlAttr(seo.canonical)}" />
    <meta property="og:type" content="${escapeHtmlAttr(getMeta("og:type") || "website")}" />
    <meta property="og:url" content="${escapeHtmlAttr(seo.canonical)}" />
    <meta property="og:title" content="${escapeHtmlAttr(getMeta("og:title") || seo.title)}" />
    <meta property="og:description" content="${escapeHtmlAttr(getMeta("og:description") || seo.description)}" />
    <meta property="og:image" content="${escapeHtmlAttr(getMeta("og:image"))}" />
    <meta name="twitter:card" content="${escapeHtmlAttr(getMeta("twitter:card", "name") || "summary_large_image")}" />
    <meta name="twitter:title" content="${escapeHtmlAttr(getMeta("twitter:title", "name") || seo.title)}" />
    <meta name="twitter:description" content="${escapeHtmlAttr(getMeta("twitter:description", "name") || seo.description)}" />
    <meta name="twitter:image" content="${escapeHtmlAttr(getMeta("twitter:image", "name"))}" />
    <script id="route-jsonld" type="application/ld+json">${safeJsonLd}</script>
    <!--seo-head-end-->`;
}

/** Inject route-specific SEO head tags and rendered HTML body into the built template. */
export function injectRouteHtml(templateHtml, seo, renderedBodyHtml) {
  const withHead = templateHtml.replace(
    /<!--seo-head-start-->[\s\S]*?<!--seo-head-end-->/,
    buildHeadMarkup(seo),
  );
  return withHead.replace(
    /<!--app-html-start-->[\s\S]*?<!--app-html-end-->/,
    `<!--app-html-start-->${renderedBodyHtml}<!--app-html-end-->`,
  );
}

/** Pre-render static routes, blog slug pages, and SEO artifacts into dist/. */
export async function prerenderDist({
  rootDir = process.cwd(),
  fetchRemoteBlogs = true,
} = {}) {
  const distDir = path.resolve(rootDir, "dist");
  const ssrDir = path.resolve(rootDir, ".ssr-dist");
  const templateHtml = readFileSync(path.join(distDir, "index.html"), "utf-8");

  const artifacts = await writeSeoArtifacts({
    outDirs: ["public", "dist"],
    fetchRemoteBlogs,
  });

  await viteBuild({
    root: rootDir,
    logLevel: "silent",
    build: {
      ssr: path.resolve(rootDir, "src/entry-server.jsx"),
      outDir: ssrDir,
      emptyOutDir: true,
    },
  });

  try {
    const ssrEntryUrl = pathToFileURL(
      path.join(ssrDir, "entry-server.js"),
    ).href;
    const { renderRoute } = await import(ssrEntryUrl);

    const standardRoutes = [
      "/",
      "/about",
      "/work",
      "/services",
      "/contact",
      "/blog",
    ];

    for (const routePath of standardRoutes) {
      const htmlBody = await renderRoute(routePath);
      const seo = buildRouteSeo(routePath);
      const outHtml = injectRouteHtml(templateHtml, seo, htmlBody);

      const targetFile =
        routePath === "/"
          ? path.join(distDir, "index.html")
          : path.join(distDir, routePath.slice(1), "index.html");
      mkdirSync(path.dirname(targetFile), { recursive: true });
      writeFileSync(targetFile, outHtml, "utf-8");
    }

    for (const article of artifacts.blogs) {
      if (!article?.slug) continue;
      const routePath = `/blog/${article.slug}`;
      const htmlBody = await renderRoute(routePath);
      const seo = buildBlogArticleSeo(article);
      const outHtml = injectRouteHtml(templateHtml, seo, htmlBody);

      const targetFile = path.join(distDir, "blog", article.slug, "index.html");
      mkdirSync(path.dirname(targetFile), { recursive: true });
      writeFileSync(targetFile, outHtml, "utf-8");
    }
  } finally {
    rmSync(ssrDir, { recursive: true, force: true });
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  await prerenderDist();
}
