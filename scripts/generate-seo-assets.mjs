import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FAQS,
  FALLBACK_BLOGS,
  KEY_DELIVERABLES,
  PROFILE,
  PROJECT_CATALOG,
  SERVICES,
  SITE_URL,
  TECH_CATEGORIES,
  WORK_EXPERIENCE,
} from "../src/data/portfolio.js";
import { fetchSyncedBlogs } from "../src/lib/blogSync.js";

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Generate llms.txt, llms-full.txt, openapi.json, robots.txt, and sitemap.xml from canonical data. */
export async function buildSeoArtifacts({
  fetchRemoteBlogs = true,
  lastmod = new Date().toISOString().slice(0, 10),
} = {}) {
  const { blogs } = fetchRemoteBlogs
    ? await fetchSyncedBlogs()
    : { blogs: FALLBACK_BLOGS };

  const uniqueBlogs = Array.from(
    new Map(blogs.map((b) => [b.slug, b])).values(),
  );

  const llmsTxt = [
    `# ${PROFILE.name} — ${PROFILE.jobTitle}`,
    "",
    `> ${PROFILE.summary}`,
    "",
    "## Profile",
    `- **Name**: ${PROFILE.name}`,
    `- **Role**: ${PROFILE.jobTitle} (${PROFILE.experienceYears} years production experience, ${PROFILE.careerStart}–Present)`,
    `- **Location**: ${PROFILE.location} (Remote Worldwide)`,
    `- **Availability**: ${PROFILE.availability}`,
    `- **Website**: ${SITE_URL}/`,
    `- **Email**: ${PROFILE.email}`,
    `- **LinkedIn**: ${PROFILE.linkedin}`,
    `- **GitHub**: ${PROFILE.github}`,
    "",
    "## Canonical Pages",
    `- [Home](${SITE_URL}/): Overview, stats, stack, and featured systems`,
    `- [Work](${SITE_URL}/work): Production case studies (TennisKhelo, RichestLife, IDMitra, SafeGent, GHP Jaipur)`,
    `- [Services](${SITE_URL}/services): Full stack engineering services, work experience, and skill matrix`,
    `- [About](${SITE_URL}/about): Biography, engineering approach, experience timeline, and education`,
    `- [Blog & Search](${SITE_URL}/blog): Daily AI Champion technical articles and API-powered search`,
    `- [Contact](${SITE_URL}/contact): Direct email and social profiles`,
    "",
    "## Verified Technical Stack",
    ...TECH_CATEGORIES.map(
      (cat) => `- **${cat.title}**: ${cat.skills.join(", ")}`,
    ),
    "",
    "## Featured Production Projects",
    ...PROJECT_CATALOG.map(
      (p, i) =>
        `${i + 1}. **${p.name}** (${p.year}, ${p.role}): ${p.blurb} [Case Study](${SITE_URL}/work#${p.id}) | [Live](${p.link})`,
    ),
    "",
    "## Public Search & Discovery APIs",
    `- [Full AI Context](${SITE_URL}/llms-full.txt): Complete markdown profile, project details, services, FAQs, and articles`,
    `- [OpenAPI Schema](${SITE_URL}/openapi.json): OpenAPI 3.1 specification for public portfolio endpoints`,
    `- [Search & Suggestions API](${SITE_URL}/api/search?q=): Public search endpoint returning ranked matches, summaries, and query suggestions`,
    `- [Profile JSON API](${SITE_URL}/api/profile): Canonical JSON profile and services`,
    `- [Projects JSON API](${SITE_URL}/api/projects): Filterable project catalog`,
    `- [Blogs JSON API](${SITE_URL}/api/blogs): Synced Career Digest articles`,
    "",
  ].join("\n");

  const llmsFullTxt = [
    `# ${PROFILE.name} — Complete Portfolio & Technical Knowledge Base`,
    "",
    `> ${PROFILE.summary}`,
    "",
    "## Work Experience",
    ...WORK_EXPERIENCE.flatMap((exp) => [
      `### ${exp.role} @ ${exp.company} (${exp.period})`,
      `- Location: ${exp.location}`,
      `- Stack: ${exp.stack}`,
      ...exp.bullets.map((b) => `- ${b}`),
      "",
    ]),
    "## Engineering Services",
    ...SERVICES.map(
      (s) => `- **${s.title}** [${s.track}]: ${s.body} (${s.tech.join(", ")})`,
    ),
    "",
    "## Key Deliverables",
    ...KEY_DELIVERABLES.map((d) => `- ${d}`),
    "",
    "## Production Case Studies (Detailed)",
    ...PROJECT_CATALOG.flatMap((p) => [
      `### ${p.name} — ${p.role} (${p.year})`,
      `- Company: ${p.company} (${p.location})`,
      `- Stack: ${p.tags.join(", ")}`,
      `- URL: ${SITE_URL}/work#${p.id} | Live: ${p.link}`,
      `- Overview: ${p.blurb}`,
      ...p.details.map((d) => `  - **${d.title}**: ${d.desc}`),
      "",
    ]),
    "## Frequently Asked Questions",
    ...FAQS.flatMap((f) => [`### ${f.question}`, f.answer, ""]),
    "## Technical Blog Archive",
    ...uniqueBlogs.map(
      (b) =>
        `- **${b.title}** (${b.publishedAt}): ${b.tldrSummary || b.metaDescription} — ${SITE_URL}/blog/${encodeURIComponent(b.slug)}`,
    ),
    "",
  ].join("\n");

  const openApiJson = JSON.stringify(
    {
      openapi: "3.1.0",
      info: {
        title: `${PROFILE.name} Portfolio & Search API`,
        version: "1.0.0",
        description:
          "Public read-only API exposing verified profile facts, production case studies, services, synced technical articles, and ranked search suggestions for AI search engines and visitors.",
      },
      servers: [{ url: SITE_URL }],
      paths: {
        "/api/profile": {
          get: {
            summary:
              "Get canonical developer profile, experience, skills, and discovery URLs",
            responses: {
              200: { description: "Canonical profile JSON payload" },
            },
          },
        },
        "/api/projects": {
          get: {
            summary: "List or filter verified production projects",
            parameters: [
              { name: "id", in: "query", schema: { type: "string" } },
              { name: "tag", in: "query", schema: { type: "string" } },
              { name: "q", in: "query", schema: { type: "string" } },
            ],
            responses: {
              200: { description: "Matching projects list or single project" },
              404: { description: "Project id not found" },
            },
          },
        },
        "/api/blogs": {
          get: {
            summary:
              "List synced Career Digest technical articles or fetch by slug",
            parameters: [
              { name: "slug", in: "query", schema: { type: "string" } },
              { name: "champion", in: "query", schema: { type: "string" } },
            ],
            responses: {
              200: { description: "Synced blog list or single article" },
              404: { description: "Article slug not found" },
            },
          },
        },
        "/api/search": {
          get: {
            summary:
              "Search across projects, services, skills, experience, FAQs, and blogs with AI summary and suggested follow-up queries",
            parameters: [
              { name: "q", in: "query", schema: { type: "string" } },
              {
                name: "type",
                in: "query",
                schema: {
                  type: "string",
                  enum: [
                    "all",
                    "project",
                    "service",
                    "experience",
                    "skill",
                    "faq",
                    "blog",
                  ],
                },
              },
              { name: "limit", in: "query", schema: { type: "integer" } },
            ],
            responses: {
              200: {
                description:
                  "Ranked results, factual summary, and query suggestions",
              },
            },
          },
        },
      },
    },
    null,
    2,
  );

  const robotsTxt = [
    "User-agent: Googlebot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: Bingbot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: GPTBot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: ChatGPT-User",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: ClaudeBot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: Applebot-Extended",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin/",
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    `# LLMs: ${SITE_URL}/llms.txt`,
    `# Full LLMs Context: ${SITE_URL}/llms-full.txt`,
    "",
  ].join("\n");

  const staticRoutes = [
    { loc: `${SITE_URL}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE_URL}/work`, changefreq: "weekly", priority: "0.9" },
    { loc: `${SITE_URL}/services`, changefreq: "monthly", priority: "0.8" },
    { loc: `${SITE_URL}/about`, changefreq: "monthly", priority: "0.8" },
    { loc: `${SITE_URL}/blog`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_URL}/contact`, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_URL}/llms.txt`, changefreq: "weekly", priority: "0.6" },
    { loc: `${SITE_URL}/llms-full.txt`, changefreq: "weekly", priority: "0.6" },
    { loc: `${SITE_URL}/openapi.json`, changefreq: "monthly", priority: "0.5" },
  ];

  const blogUrls = uniqueBlogs.map((post) => ({
    loc: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
    lastmod: post.publishedAt || lastmod,
    changefreq: "weekly",
    priority: "0.8",
  }));

  const sitemapEntries = [...staticRoutes, ...blogUrls]
    .map(
      (entry) => `  <url>
    <loc>${xmlEscape(entry.loc)}</loc>
    <lastmod>${xmlEscape(entry.lastmod || lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join("\n");

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`;

  return {
    llmsTxt,
    llmsFullTxt,
    openApiJson,
    robotsTxt,
    sitemapXml,
    blogs: uniqueBlogs,
  };
}

/** Write generated AI discovery and sitemap files into target directories. */
export async function writeSeoArtifacts({
  outDirs = ["public"],
  fetchRemoteBlogs = true,
} = {}) {
  const artifacts = await buildSeoArtifacts({ fetchRemoteBlogs });
  for (const dir of outDirs) {
    const absDir = path.resolve(process.cwd(), dir);
    mkdirSync(absDir, { recursive: true });
    writeFileSync(path.join(absDir, "llms.txt"), artifacts.llmsTxt, "utf-8");
    writeFileSync(
      path.join(absDir, "llms-full.txt"),
      artifacts.llmsFullTxt,
      "utf-8",
    );
    writeFileSync(
      path.join(absDir, "openapi.json"),
      artifacts.openApiJson,
      "utf-8",
    );
    writeFileSync(
      path.join(absDir, "robots.txt"),
      artifacts.robotsTxt,
      "utf-8",
    );
    writeFileSync(
      path.join(absDir, "sitemap.xml"),
      artifacts.sitemapXml,
      "utf-8",
    );
  }
  return artifacts;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  await writeSeoArtifacts({ outDirs: ["public"], fetchRemoteBlogs: true });
}
