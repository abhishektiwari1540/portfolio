import {
  FAQS,
  PROFILE,
  PROJECT_CATALOG,
  SERVICES,
  SITE_URL,
  STACK,
  TECH_CATEGORIES,
  WORK_EXPERIENCE,
} from "../data/portfolio.js";

const DEFAULT_SUGGESTIONS = [
  "TennisKhelo WebSockets",
  "Laravel & React Services",
  "IDMitra Bulk ID Cards",
  "SafeGent Guard Rostering",
  "Clean Architecture TypeScript",
];

function buildSearchCorpus(blogs = []) {
  const docs = [];

  for (const project of PROJECT_CATALOG) {
    docs.push({
      id: `project:${project.id}`,
      type: "project",
      title: project.name,
      subtitle: project.role,
      summary: project.blurb,
      tags: project.tags,
      url: `${SITE_URL}/work#${project.id}`,
      path: `/work#${project.id}`,
      text: [
        project.name,
        project.company,
        project.location,
        project.role,
        project.blurb,
        project.tags.join(" "),
        project.details.map((d) => `${d.title} ${d.desc}`).join(" "),
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const service of SERVICES) {
    docs.push({
      id: `service:${service.id}`,
      type: "service",
      title: service.title,
      subtitle: `${service.track} Service`,
      summary: service.body,
      tags: service.tech,
      url: `${SITE_URL}/services`,
      path: "/services",
      text: [service.title, service.track, service.body, service.tech.join(" ")]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const exp of WORK_EXPERIENCE) {
    docs.push({
      id: `experience:${exp.company.toLowerCase().replace(/\s+/g, "-")}`,
      type: "experience",
      title: `${exp.role} @ ${exp.company}`,
      subtitle: `${exp.period} · ${exp.location}`,
      summary: exp.bullets[0],
      tags: exp.stack.split("·").map((s) => s.trim()),
      url: `${SITE_URL}/about`,
      path: "/about",
      text: [
        exp.company,
        exp.role,
        exp.location,
        exp.stack,
        exp.bullets.join(" "),
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const cat of TECH_CATEGORIES) {
    docs.push({
      id: `skill:${cat.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      type: "skill",
      title: cat.title,
      subtitle: "Verified Technical Stack",
      summary: cat.skills.join(", "),
      tags: cat.skills,
      url: `${SITE_URL}/about`,
      path: "/about",
      text: [cat.title, cat.skills.join(" ")].join(" ").toLowerCase(),
    });
  }

  for (const item of STACK) {
    docs.push({
      id: `stack:${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      type: "skill",
      title: item.name,
      subtitle: `Core Stack (${item.level}%)`,
      summary: `${PROFILE.name} uses ${item.name} in production full stack systems.`,
      tags: [item.name],
      url: `${SITE_URL}/about`,
      path: "/about",
      text: item.name.toLowerCase(),
    });
  }

  for (const faq of FAQS) {
    docs.push({
      id: `faq:${faq.question
        .slice(0, 24)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`,
      type: "faq",
      title: faq.question,
      subtitle: "FAQ",
      summary: faq.answer,
      tags: ["FAQ", "Hiring", "Stack"],
      url: `${SITE_URL}/`,
      path: "/",
      text: `${faq.question} ${faq.answer}`.toLowerCase(),
    });
  }

  for (const post of blogs) {
    if (!post?.slug) continue;
    docs.push({
      id: `blog:${post.slug}`,
      type: "blog",
      title: post.title,
      subtitle: post.targetKeyword || "Technical Article",
      summary: post.tldrSummary || post.metaDescription || "",
      tags: post.hashtags || [],
      url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
      path: `/blog/${encodeURIComponent(post.slug)}`,
      text: [
        post.title,
        post.slug,
        post.targetKeyword,
        post.tldrSummary,
        post.metaDescription,
        (post.hashtags || []).join(" "),
        post.contentMarkdown,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
    });
  }

  return docs;
}

function scoreDoc(doc, queryLower, tokens) {
  let score = 0;
  const titleLower = doc.title.toLowerCase();
  const tagsLower = doc.tags.map((t) => String(t).toLowerCase());

  if (titleLower === queryLower) score += 120;
  else if (titleLower.includes(queryLower)) score += 60;

  if (tagsLower.some((t) => t.includes(queryLower))) score += 35;

  for (const token of tokens) {
    if (titleLower.includes(token)) score += 20;
    if (tagsLower.some((t) => t.includes(token))) score += 15;
    if (doc.summary.toLowerCase().includes(token)) score += 10;
    if (doc.text.includes(token)) score += 5;
  }

  if (doc.type === "project") score += 2;
  if (doc.type === "blog") score += 1;
  return score;
}

/** Search across canonical portfolio data and live synced blogs with AI-ready summaries. */
export function searchPortfolio({
  query = "",
  type = "all",
  limit = 10,
  blogs = [],
} = {}) {
  const cleanQuery = String(query || "").trim();
  const normalizedType = String(type || "all").toLowerCase();
  const maxResults = Math.min(Math.max(Number(limit) || 10, 1), 25);

  const corpus = buildSearchCorpus(blogs).filter(
    (doc) => normalizedType === "all" || doc.type === normalizedType,
  );

  if (!cleanQuery) {
    const featured = corpus
      .filter((d) => d.type === "project" || d.type === "blog")
      .slice(0, maxResults)
      .map(({ text: _text, ...rest }) => ({ ...rest, score: 1 }));

    return {
      query: "",
      type: normalizedType,
      count: featured.length,
      summary: PROFILE.summary,
      results: featured,
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  const queryLower = cleanQuery.toLowerCase();
  const tokens = queryLower.split(/\s+/).filter(Boolean);

  const ranked = corpus
    .map((doc) => ({
      doc,
      score: scoreDoc(doc, queryLower, tokens),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map(({ doc: { text: _text, ...rest }, score }) => ({
      ...rest,
      score,
    }));

  const top = ranked[0];
  const summary = top
    ? `${top.title}: ${top.summary}`
    : `No exact matches for "${cleanQuery}". Explore Abhishek Tiwari's React, Laravel, Node.js projects, services, and technical blogs.`;

  const suggestionSet = new Set();
  for (const item of ranked.slice(0, 4)) {
    suggestionSet.add(item.title);
    for (const tag of item.tags.slice(0, 2)) {
      suggestionSet.add(String(tag).replace(/^#/, ""));
    }
  }
  for (const fallback of DEFAULT_SUGGESTIONS) {
    if (suggestionSet.size >= 6) break;
    suggestionSet.add(fallback);
  }

  return {
    query: cleanQuery,
    type: normalizedType,
    count: ranked.length,
    summary,
    results: ranked,
    suggestions: Array.from(suggestionSet).slice(0, 6),
  };
}
