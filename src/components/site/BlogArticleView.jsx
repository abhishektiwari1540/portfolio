import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { renderMarkdown } from "@/lib/markdown";
import { FALLBACK_BLOGS, PROFILE } from "@/data/portfolio";

/** Shared article body/reader view for /blog/$slug and article previews. */
export function BlogArticleView({
  article,
  onClose,
  isStandalonePage = false,
}) {
  const [copyFeedback, setCopyFeedback] = useState(false);

  if (!article) return null;

  const score = article.seoScore || article.seo_score || 96;
  const coverImage =
    article.coverUrl || article.cover_url || FALLBACK_BLOGS[0].coverUrl;
  const publishedDate =
    article.publishedAt || article.published_at || "Today";
  const tldr =
    article.tldrSummary ||
    article.tldr_summary ||
    article.metaDescription ||
    article.summary ||
    "";
  const markdown =
    article.contentMarkdown ||
    article.content_markdown ||
    article.summary ||
    tldr;

  const handleArticleBodyClick = (e) => {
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
        const orig = span.textContent;
        span.textContent = "Copied! ✓";
        copyBtn.classList.add("text-accent");
        setTimeout(() => {
          span.textContent = orig;
          copyBtn.classList.remove("text-accent");
        }, 2000);
      }
    }
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2500);
    }
  };

  return (
    <article className="relative w-full flex flex-col rounded-3xl border border-border/70 bg-card text-foreground shadow-[0_30px_90px_rgba(0,0,0,0.65)] overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 px-6 py-4 bg-card/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {isStandalonePage ? (
            <Link
              to="/blog"
              data-cursor="link"
              className="font-mono-alt text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              ← Back to Articles
            </Link>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="font-mono-alt text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              ← Back to Articles
            </button>
          )}
          <span className="hidden sm:inline text-border">|</span>
          <span className="hidden sm:inline-flex rounded-full bg-accent/15 border border-accent/40 px-3 py-0.5 font-mono text-[10px] uppercase text-accent font-bold">
            🏆 Winner Blog (Score: {score}/100)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleShare}
            data-cursor="link"
            className="font-mono-alt text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-full border border-border/60 hover:border-accent text-muted-foreground hover:text-foreground transition-all shadow-sm"
          >
            {copyFeedback ? "✓ Link Copied!" : "🔗 Share"}
          </button>
          {!isStandalonePage && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background/60 text-foreground transition-all hover:bg-foreground hover:text-background hover:scale-105 active:scale-95 cursor-pointer"
              aria-label="Close"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div
        onClick={handleArticleBodyClick}
        className="p-6 md:p-10 space-y-8"
      >
        {coverImage && (
          <div className="relative w-full max-h-96 overflow-hidden rounded-2xl border border-border/50 bg-background/60 shadow-lg">
            <img
              src={coverImage}
              alt={article.title}
              className="w-full h-full object-cover max-h-96"
            />
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground mb-3">
            <span>📅 Published: {publishedDate}</span>
            <span>•</span>
            <span>✍️ Author: {PROFILE.name}</span>
            <span>•</span>
            <span className="text-accent font-semibold">
              SEO Evaluated: {score}/100
            </span>
          </div>

          <h1 className="display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1.0] text-foreground">
            {article.title}
          </h1>

          <div className="mt-4 flex flex-wrap gap-2">
            {(article.hashtags || []).map((t) => (
              <span
                key={t}
                className="rounded-full border border-border/60 bg-secondary/50 px-3 py-1 font-mono-alt text-[10px] uppercase tracking-wider text-accent"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-accent/30 bg-accent/[0.06] p-5 md:p-6 border-l-4 border-l-accent shadow-sm">
          <strong className="text-accent font-mono-alt text-xs uppercase tracking-widest block mb-2 flex items-center gap-1.5 font-bold">
            <span>⚡</span> Key Takeaways / Direct Answer (TL;DR):
          </strong>
          <p className="text-sm md:text-base text-foreground/90 leading-relaxed font-sans">
            {tldr}
          </p>
        </div>

        <div
          className="prose prose-invert max-w-none text-muted-foreground font-sans leading-relaxed text-sm md:text-base"
          dangerouslySetInnerHTML={{
            __html: renderMarkdown(markdown),
          }}
        />

        <div className="border-t border-border/50 pt-8 mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-accent/20 border border-accent/50 flex items-center justify-center font-bold text-accent font-mono text-lg shadow-sm">
              AT
            </div>
            <div>
              <h4 className="font-bold text-sm text-foreground">
                {PROFILE.name}
              </h4>
              <p className="text-xs font-mono text-muted-foreground">
                {PROFILE.jobTitle} · {PROFILE.experienceYears} Years
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-alt text-xs uppercase text-muted-foreground hover:text-accent transition-colors"
            >
              LinkedIn ↗
            </a>
            <span className="text-border">•</span>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-alt text-xs uppercase text-muted-foreground hover:text-accent transition-colors"
            >
              GitHub ↗
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
