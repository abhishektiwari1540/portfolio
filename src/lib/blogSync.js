import { CAREER_DIGEST_BASE, FALLBACK_BLOGS } from "../data/portfolio.js";

/** Normalize raw blog records from Career Digest or fallback data into one shape. */
export function normalizeBlogArticle(post) {
  if (!post || typeof post !== "object") return null;
  const title = post.title || "Technical Deep Dive";
  const slug =
    post.slug ||
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  return {
    title,
    slug,
    targetKeyword:
      post.targetKeyword || post.target_keyword || "System Architecture",
    metaDescription:
      post.metaDescription ||
      post.meta_description ||
      post.tldrSummary ||
      post.tldr_summary ||
      "",
    tldrSummary:
      post.tldrSummary ||
      post.tldr_summary ||
      post.metaDescription ||
      post.summary ||
      "",
    seoScore: post.seoScore || post.seo_score || 94,
    publishedAt: post.publishedAt || post.published_at || "2026-10-13",
    coverUrl: post.coverUrl || post.cover_url || FALLBACK_BLOGS[0].coverUrl,
    hashtags: Array.isArray(post.hashtags) ? post.hashtags : [],
    contentMarkdown:
      post.contentMarkdown ||
      post.content_markdown ||
      post.summary ||
      post.tldrSummary ||
      "",
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Fetch live blogs and champion from Career Digest with deterministic fallback. */
export async function fetchSyncedBlogs({ timeoutMs = 4500 } = {}) {
  const [allData, champData] = await Promise.all([
    fetchJsonWithTimeout(`${CAREER_DIGEST_BASE}/api/blogs`, timeoutMs),
    fetchJsonWithTimeout(`${CAREER_DIGEST_BASE}/api/blogs/champion`, timeoutMs),
  ]);

  const rawList =
    Array.isArray(allData?.blogs) && allData.blogs.length > 0
      ? allData.blogs
      : null;

  const rawChamp = champData?.champion || allData?.champion || null;

  if (rawList || rawChamp) {
    const fallbackList =
      FALLBACK_BLOGS.map(normalizeBlogArticle).filter(Boolean);
    const primary = (rawList || [rawChamp, ...fallbackList])
      .map(normalizeBlogArticle)
      .filter(Boolean);
    const champion = normalizeBlogArticle(rawChamp) || primary[0];
    const combined = champion
      ? [champion, ...primary.filter((item) => item.slug !== champion.slug)]
      : primary;

    return {
      source: "career-digest",
      champion,
      blogs: combined,
    };
  }

  const fallbackList = FALLBACK_BLOGS.map(normalizeBlogArticle).filter(Boolean);
  return {
    source: "fallback",
    champion: fallbackList[0],
    blogs: fallbackList,
  };
}

/** Fetch a single blog article by slug from Career Digest or fallback list. */
export async function fetchBlogBySlug(slug, { timeoutMs = 4500 } = {}) {
  if (!slug) return { source: "fallback", blog: null };

  const singleData = await fetchJsonWithTimeout(
    `${CAREER_DIGEST_BASE}/api/blogs/${encodeURIComponent(slug)}`,
    timeoutMs,
  );
  if (singleData?.success && singleData?.blog) {
    return {
      source: "career-digest",
      blog: normalizeBlogArticle(singleData.blog),
    };
  }

  const { source, blogs } = await fetchSyncedBlogs({ timeoutMs });
  const matched = blogs.find((b) => b.slug === slug) || null;
  if (matched) {
    return { source, blog: matched };
  }

  const fallbackMatch =
    FALLBACK_BLOGS.map(normalizeBlogArticle).find((b) => b.slug === slug) ||
    null;
  return {
    source: "fallback",
    blog: fallbackMatch,
  };
}
