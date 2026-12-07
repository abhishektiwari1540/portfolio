import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { registerGsap } from "@/lib/gsap";
import { fetchSyncedBlogs } from "@/lib/blogSync";
import { searchPortfolio } from "@/lib/search";
import { FALLBACK_BLOGS } from "@/data/portfolio";
import { Footer } from "@/components/site/Footer";
import { trackPortfolioEvent } from "@/lib/trackEvent";

const DEFAULT_FILTER_TAGS = [
  "All",
  "#TypeScript",
  "#NodeJS",
  "#Microservices",
  "#AI",
  "#Architecture",
];

export function Blog() {
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState(FALLBACK_BLOGS);
  const [champion, setChampion] = useState(FALLBACK_BLOGS[0]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });
  const [selectedTag, setSelectedTag] = useState("All");
  const [apiSearch, setApiSearch] = useState(null);

  useEffect(() => {
    registerGsap();
    window.scrollTo?.({ top: 0, behavior: "smooth" });

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const slugParam = params.get("slug");
      if (slugParam) {
        navigate({
          to: "/blog/$slug",
          params: { slug: slugParam },
          replace: true,
        });
        return;
      }
    }

    let cancelled = false;
    setLoading(true);
    fetchSyncedBlogs()
      .then(({ champion: nextChamp, blogs: list }) => {
        if (cancelled) return;
        setBlogs(list?.length ? list : FALLBACK_BLOGS);
        setChampion(nextChamp || list?.[0] || FALLBACK_BLOGS[0]);
      })
      .catch(() => {
        if (cancelled) return;
        setBlogs(FALLBACK_BLOGS);
        setChampion(FALLBACK_BLOGS[0]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setApiSearch(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=6`,
        );
        if (res && res.ok) {
          const data = await res.json();
          if (!cancelled && data && Array.isArray(data.results)) {
            setApiSearch(data);
            if (trimmed.length >= 2) {
              trackPortfolioEvent("api_search_query", trimmed.slice(0, 80), {
                resultCount: data.results.length,
              });
            }
            return;
          }
        }
      } catch {
        /* fallback to local search below */
      }

      if (!cancelled) {
        setApiSearch(searchPortfolio({ query: trimmed, limit: 6, blogs }));
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, blogs]);

  const allTags = useMemo(() => {
    const tagSet = new Set(DEFAULT_FILTER_TAGS);
    blogs.forEach((b) => {
      (b.hashtags || []).forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet);
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    return blogs.filter((b) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.title?.toLowerCase().includes(q) ||
        b.targetKeyword?.toLowerCase().includes(q) ||
        b.tldrSummary?.toLowerCase().includes(q) ||
        b.summary?.toLowerCase().includes(q);

      const normalizedTag = selectedTag.replace("#", "").toLowerCase();
      const matchesTag =
        selectedTag === "All" ||
        (b.hashtags &&
          b.hashtags.some(
            (t) =>
              t.toLowerCase() === selectedTag.toLowerCase() ||
              t.toLowerCase().replace("#", "") === normalizedTag,
          ));

      return matchesSearch && matchesTag;
    });
  }, [blogs, searchQuery, selectedTag]);

  const activeChampion = champion || blogs[0] || FALLBACK_BLOGS[0];
  const champScore = activeChampion.seoScore || activeChampion.seo_score || 96;
  const champCover =
    activeChampion.coverUrl ||
    activeChampion.cover_url ||
    FALLBACK_BLOGS[0].coverUrl;

  return (
    <main className="grain min-h-screen text-foreground pt-28 pb-16 px-6 md:px-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-10 pb-4 border-b border-border/50">
          <Link
            to="/"
            data-cursor="link"
            className="font-mono-alt text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground flex items-center gap-2 transition-colors"
          >
            ← Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
            <span className="font-mono-alt text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-accent font-semibold">
              Daily Auto-Sync Engine Active
            </span>
          </div>
        </div>

        <div className="max-w-4xl mb-12">
          <span className="font-mono-alt inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            Daily AI Champion Blog Archive
          </span>
          <h1 className="display mt-4 text-[clamp(2.2rem,5.5vw,4.5rem)] text-foreground leading-[0.95] tracking-tight">
            Architectural Deep Dives &amp; Technical Articles
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed font-sans max-w-2xl">
            Each day, an automated 12-blog competition executes across
            distributed systems, Node.js, and AI. Only the highest-scoring
            winner is selected and indexed here alongside live portfolio search.
          </p>
        </div>

        <div className="space-y-6 mb-12 pb-8 border-b border-border/50">
          <div className="relative max-w-2xl">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              aria-label="Search articles, projects, services, and skills"
              placeholder="Search articles, projects, services, or skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-border/70 bg-card/40 pl-11 pr-10 py-3 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground/80 focus:outline-none focus:ring-1 focus:ring-foreground/50 transition-all backdrop-blur-md"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-xs font-mono text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            )}
          </div>

          {apiSearch && (
            <div className="rounded-2xl border border-accent/30 bg-accent/[0.05] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-alt text-[10px] uppercase tracking-[0.2em] text-accent font-bold">
                  AI Search Summary ({apiSearch.results.length} matches)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(apiSearch.suggestions || []).map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setSearchQuery(sug)}
                      className="rounded-full border border-border/60 bg-card/60 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:border-accent hover:text-foreground transition-colors"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                {apiSearch.summary}
              </p>
              {apiSearch.results.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {apiSearch.results.slice(0, 4).map((item, idx) => (
                    <a
                      key={item.id || `${item.type}-${idx}`}
                      href={item.path || item.url}
                      className="rounded-xl border border-border/60 bg-card/60 p-3 hover:border-accent transition-colors"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase text-accent mb-1">
                        <span>{item.type}</span>
                        <span>{item.subtitle}</span>
                      </div>
                      <div className="font-semibold text-sm text-foreground">
                        {item.title}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {item.summary}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {allTags.map((tag) => {
              const active = selectedTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  data-cursor="link"
                  aria-pressed={active}
                  className={`font-mono-alt rounded-full border px-4 py-2 text-[10px] md:text-[11px] uppercase tracking-[0.18em] transition-all duration-300 ${
                    active
                      ? "border-foreground bg-foreground text-background font-semibold shadow-sm"
                      : "border-border/70 bg-card/40 text-muted-foreground hover:border-foreground/50 hover:text-foreground"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {!searchQuery && selectedTag === "All" && activeChampion && (
          <div className="mb-16">
            <div className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card/50 backdrop-blur-xl p-6 md:p-10 shadow-2xl transition-all duration-500 hover:border-accent/60 hover:bg-card/70">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 relative aspect-[16/10] overflow-hidden rounded-2xl border border-border/50 bg-background/50 shadow-lg">
                  <img
                    src={champCover}
                    alt={activeChampion.title}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 rounded-full bg-background/90 backdrop-blur-md px-3.5 py-1 text-[10px] font-mono-alt font-bold uppercase tracking-wider text-accent border border-accent/40 shadow-sm">
                    🏆 TODAY&apos;S #1 CHAMPION (SEO: {champScore}/100)
                  </div>
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground mb-3">
                      <span>
                        📅{" "}
                        {activeChampion.publishedAt ||
                          activeChampion.published_at ||
                          "Today"}
                      </span>
                      <span>•</span>
                      <span className="text-accent font-medium">
                        Focus:{" "}
                        {activeChampion.targetKeyword ||
                          activeChampion.target_keyword}
                      </span>
                    </div>

                    <h2 className="display text-2xl sm:text-3xl md:text-4xl font-bold leading-[1.0] text-foreground group-hover:text-accent transition-colors">
                      {activeChampion.title}
                    </h2>

                    <div className="mt-5 p-5 rounded-2xl bg-accent/[0.06] border border-accent/30 border-l-4 border-l-accent shadow-sm">
                      <strong className="text-accent uppercase tracking-wider font-mono-alt block text-[11px] font-bold mb-1.5 flex items-center gap-2">
                        <span>⚡</span> Direct Answer &amp; Key Takeaway
                        (TL;DR):
                      </strong>
                      <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed font-sans">
                        {activeChampion.tldrSummary ||
                          activeChampion.tldr_summary ||
                          activeChampion.metaDescription}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      to="/blog/$slug"
                      params={{ slug: activeChampion.slug }}
                      data-cursor="link"
                      className="font-mono-alt inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-xs uppercase tracking-widest text-accent-foreground font-bold hover:opacity-90 transition-opacity shadow-lg shadow-accent/20"
                    >
                      Read Full Article Details →
                    </Link>
                    <span className="font-mono text-xs text-muted-foreground">
                      Full Markdown • Production Code • Canonical URL
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="display text-2xl sm:text-3xl font-bold text-foreground">
              {searchQuery
                ? `Search Results for "${searchQuery}"`
                : "All Saved Winner Articles"}
            </h2>
            <p className="font-mono text-xs text-muted-foreground mt-1">
              Showing {filteredBlogs.length} archived winner{" "}
              {filteredBlogs.length === 1 ? "article" : "articles"}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-3xl border border-border/40 bg-card/30 animate-pulse"
              />
            ))}
          </div>
        ) : filteredBlogs.length === 0 ? (
          <div className="text-center py-20 border border-border/40 rounded-3xl bg-card/20 backdrop-blur-sm">
            <span className="text-3xl">🔍</span>
            <h3 className="display text-xl font-bold text-foreground mt-4">
              No matching articles found
            </h3>
            <p className="text-xs font-mono text-muted-foreground mt-2">
              Try adjusting your search query or selecting a different topic
              tag.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedTag("All");
              }}
              className="mt-5 font-mono-alt text-xs uppercase tracking-widest text-accent hover:underline"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBlogs.map((post, idx) => (
              <Link
                key={post.slug || idx}
                to="/blog/$slug"
                params={{ slug: post.slug }}
                data-cursor="link"
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/60 bg-card/40 backdrop-blur-md p-6 transition-all duration-300 hover:border-accent hover:bg-card/75 hover:shadow-2xl cursor-pointer"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border/40 mb-4 bg-background/60 shadow-md">
                    <img
                      src={
                        post.coverUrl ||
                        post.cover_url ||
                        FALLBACK_BLOGS[idx % FALLBACK_BLOGS.length].coverUrl
                      }
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                      <span className="rounded-full bg-background/90 backdrop-blur-md px-2.5 py-0.5 text-[9px] font-mono-alt font-bold text-accent border border-accent/40 shadow-sm">
                        🏆 Winner
                      </span>
                      <span className="rounded-full bg-background/90 backdrop-blur-md px-2.5 py-0.5 text-[9px] font-mono text-muted-foreground border border-border/40">
                        SEO: {post.seoScore || post.seo_score || 92}/100
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground mb-2">
                    <span>
                      📅 {post.publishedAt || post.published_at || "Recent"}
                    </span>
                    <span>•</span>
                    <span className="text-accent font-medium">
                      {post.targetKeyword || "Technical Deep Dive"}
                    </span>
                  </div>

                  <h3 className="display text-lg font-bold leading-[1.1] text-foreground group-hover:text-accent transition-colors line-clamp-2">
                    {post.title}
                  </h3>

                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground line-clamp-3">
                    {post.tldrSummary ||
                      post.tldr_summary ||
                      post.metaDescription ||
                      (post.contentMarkdown || "")
                        .slice(0, 160)
                        .replace(/[#*`]/g, "") + "..."}
                  </p>
                </div>

                <div className="mt-6 border-t border-border/40 pt-4 flex items-center justify-between">
                  <div className="flex gap-1.5 flex-wrap">
                    {(post.hashtags || []).slice(0, 2).map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-border/60 bg-secondary/40 px-2.5 py-0.5 font-mono-alt text-[9px] uppercase tracking-wider text-muted-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono-alt text-[10px] uppercase tracking-wider text-accent font-semibold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    Details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
