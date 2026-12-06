import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { registerGsap } from "@/lib/gsap";
import { renderMarkdown } from "@/lib/markdown";
import { fetchSyncedBlogs } from "@/lib/blogSync";
import { FALLBACK_BLOGS } from "@/data/portfolio";
import { useScrollLock } from "./useScrollLock";

export function ChampionBlogSection() {
  const [champion, setChampion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);

  useScrollLock(Boolean(selectedArticle));

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && selectedArticle) {
        setSelectedArticle(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedArticle]);

  useEffect(() => {
    registerGsap();
    let cancelled = false;
    setLoading(true);

    fetchSyncedBlogs()
      .then(({ champion: nextChamp }) => {
        if (!cancelled) {
          setChampion(nextChamp || FALLBACK_BLOGS[0]);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setChampion(FALLBACK_BLOGS[0]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleModalCodeClick = (e) => {
    const copyBtn = e.target.closest("[data-copy-code]");
    if (copyBtn) {
      e.preventDefault();
      e.stopPropagation();
      const codeBlock = copyBtn
        .closest(".code-block-container")
        ?.querySelector("code");
      if (codeBlock) {
        navigator.clipboard?.writeText(
          codeBlock.innerText || codeBlock.textContent || "",
        );
        const span = copyBtn.querySelector("span") || copyBtn;
        const originalText = span.textContent;
        span.textContent = "Copied! ✓";
        copyBtn.classList.add("text-accent");
        setTimeout(() => {
          span.textContent = originalText;
          copyBtn.classList.remove("text-accent");
        }, 2000);
      }
    }
  };

  const activeChampion = champion || FALLBACK_BLOGS[0];
  const score = activeChampion.seoScore || activeChampion.seo_score || 96;
  const coverImage =
    activeChampion.coverUrl ||
    activeChampion.cover_url ||
    FALLBACK_BLOGS[0].coverUrl;
  const publishedDate =
    activeChampion.publishedAt || activeChampion.published_at || "Today";
  const keyword =
    activeChampion.targetKeyword ||
    activeChampion.target_keyword ||
    "Enterprise Architecture";
  const tldr =
    activeChampion.tldrSummary ||
    activeChampion.tldr_summary ||
    activeChampion.metaDescription ||
    activeChampion.summary;

  return (
    <section
      id="blog"
      className="relative scroll-mt-24 px-6 py-24 md:px-10 border-t border-border/40 bg-card/20"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <div>
            <span className="font-mono-alt inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              Daily AI Digest &amp; Technical Blog
            </span>
            <h2 className="display mt-4 text-3xl sm:text-4xl md:text-5xl font-black text-foreground">
              Today&apos;s #1 Winner Tech Blog
            </h2>
            <p className="mt-2 text-xs sm:text-sm font-mono text-muted-foreground">
              Evaluated each day across 12 candidate architectures. Only the #1
              Champion is featured.
            </p>
          </div>

          <Link
            to="/blog"
            data-cursor="link"
            className="font-mono-alt inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/60 px-5 py-2.5 text-xs uppercase tracking-wider text-muted-foreground hover:border-foreground hover:text-foreground transition-all shadow-sm"
          >
            Browse All Winner Blogs Archive →
          </Link>
        </div>

        {loading ? (
          <div className="h-80 w-full rounded-3xl border border-border/50 bg-card/30 animate-pulse flex items-center justify-center">
            <span className="font-mono text-xs text-muted-foreground">
              Loading Today&apos;s #1 Champion Article...
            </span>
          </div>
        ) : (
          <div className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card/50 backdrop-blur-xl p-6 md:p-10 transition-all duration-500 hover:border-accent/60 hover:bg-card/70 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 relative aspect-[16/10] overflow-hidden rounded-2xl border border-border/50 bg-background/50 shadow-lg">
                <img
                  id="blog-cover"
                  src={coverImage}
                  alt={activeChampion.title}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute top-3 left-3 rounded-full bg-background/90 backdrop-blur-md px-3.5 py-1 text-[10px] font-mono-alt font-bold uppercase tracking-wider text-accent border border-accent/40 shadow-sm">
                  🏆 Today&apos;s #1 Winner (SEO: {score}/100)
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between h-full">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground mb-3">
                    <span>📅 {publishedDate}</span>
                    <span>•</span>
                    <span className="text-accent font-medium">
                      Focus: {keyword}
                    </span>
                  </div>

                  <h3
                    id="blog-title"
                    className="display text-2xl sm:text-3xl md:text-4xl font-bold leading-[1.0] text-foreground group-hover:text-accent transition-colors"
                  >
                    {activeChampion.title}
                  </h3>

                  <div className="mt-5 p-5 rounded-2xl bg-accent/[0.06] border border-accent/30 border-l-4 border-l-accent shadow-sm">
                    <strong className="text-accent uppercase tracking-wider font-mono-alt block text-[11px] font-bold mb-1.5 flex items-center gap-2">
                      <span>⚡</span> Direct Answer &amp; Key Takeaway (TL;DR):
                    </strong>
                    <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed font-sans">
                      {tldr}
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(activeChampion)}
                    data-cursor="link"
                    className="font-mono-alt inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-xs uppercase tracking-widest text-accent-foreground font-bold hover:opacity-90 transition-opacity shadow-lg shadow-accent/25"
                  >
                    Read Full Article →
                  </button>

                  {activeChampion.slug && (
                    <Link
                      to="/blog/$slug"
                      params={{ slug: activeChampion.slug }}
                      data-cursor="link"
                      className="font-mono-alt inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/60 px-6 py-3.5 text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-foreground transition-all shadow-sm"
                    >
                      Open Permanent Article Page →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedArticle && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedArticle(null);
          }}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-xl p-3 sm:p-6 md:p-8 overflow-y-auto overscroll-contain animate-in fade-in duration-300"
        >
          <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl border border-border/70 bg-card text-foreground shadow-[0_30px_90px_rgba(0,0,0,0.8)] overflow-hidden transition-all duration-300">
            <div className="flex items-center justify-between border-b border-border/60 px-6 py-4 bg-card/90 sticky top-0 z-50 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-accent/15 border border-accent/40 px-3 py-0.5 font-mono text-[10px] uppercase text-accent font-bold">
                  🏆 #1 Champion Winner
                </span>
                <span className="font-mono text-xs text-muted-foreground">
                  SEO Score: {score}/100
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  to="/blog"
                  className="font-mono-alt text-[11px] uppercase tracking-wider text-accent hover:underline hidden sm:inline"
                >
                  View Archive →
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background/60 text-foreground transition-all hover:bg-foreground hover:text-background hover:scale-105 active:scale-95 cursor-pointer"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            <div
              onClick={handleModalCodeClick}
              className="p-6 md:p-10 overflow-y-auto space-y-6"
            >
              {coverImage && (
                <div className="relative w-full max-h-80 overflow-hidden rounded-2xl border border-border/50 bg-background/60 shadow-lg">
                  <img
                    src={coverImage}
                    alt={selectedArticle.title}
                    className="w-full h-full object-cover max-h-80"
                  />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground mb-3">
                  <span>📅 Published: {publishedDate}</span>
                  <span>•</span>
                  <span>✍️ Author: Abhishek Tiwari</span>
                  <span>•</span>
                  <span className="text-accent font-semibold">
                    SEO Evaluated: {score}/100
                  </span>
                </div>

                <h1 className="display text-3xl sm:text-4xl font-extrabold leading-[1.0] text-foreground">
                  {selectedArticle.title}
                </h1>
              </div>

              <div className="p-5 rounded-2xl bg-accent/[0.06] border border-accent/30 border-l-4 border-l-accent shadow-sm">
                <strong className="text-accent uppercase tracking-wider font-mono-alt block text-[11px] font-bold mb-1.5 flex items-center gap-2">
                  <span>⚡</span> Direct Answer &amp; Key Takeaway (TL;DR):
                </strong>
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed font-sans">
                  {tldr}
                </p>
              </div>

              <div
                id="blog-content"
                className="prose prose-invert max-w-none text-muted-foreground font-sans leading-relaxed text-sm md:text-base"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(
                    selectedArticle.contentMarkdown ||
                      selectedArticle.content_markdown ||
                      selectedArticle.summary ||
                      tldr,
                  ),
                }}
              />

              <div className="border-t border-border/50 pt-6 mt-8 flex items-center justify-between">
                <span className="text-xs font-mono text-muted-foreground">
                  Written by Abhishek Tiwari — Full Stack Developer
                </span>
                <Link
                  to="/blog"
                  className="font-mono-alt text-xs uppercase tracking-wider text-accent hover:underline"
                >
                  Browse All Winner Articles →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
