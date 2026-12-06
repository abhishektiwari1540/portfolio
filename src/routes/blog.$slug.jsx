import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fetchBlogBySlug } from "@/lib/blogSync";
import { FALLBACK_BLOGS } from "@/data/portfolio";
import { buildBlogArticleSeo, toTanStackHead } from "@/lib/seo";
import { applySeoToDocument } from "@/components/site/RouteSeoSync";
import { BlogArticleView } from "@/components/site/BlogArticleView";
import { Footer } from "@/components/site/Footer";

function findFallbackBySlug(slug) {
  return FALLBACK_BLOGS.find((b) => b.slug === slug) || null;
}

export function BlogSlugPage() {
  const { slug } = Route.useParams();
  const initialArticle = findFallbackBySlug(slug);
  const [article, setArticle] = useState(initialArticle);
  const [loading, setLoading] = useState(!initialArticle);

  useEffect(() => {
    window.scrollTo?.({ top: 0, behavior: "smooth" });
    let cancelled = false;
    setLoading(true);

    fetchBlogBySlug(slug)
      .then(({ blog }) => {
        if (cancelled) return;
        const resolved = blog || findFallbackBySlug(slug);
        setArticle(resolved);
        if (resolved) {
          applySeoToDocument(buildBlogArticleSeo(resolved));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (article) {
      applySeoToDocument(buildBlogArticleSeo(article));
    }
  }, [article]);

  return (
    <main className="grain min-h-screen text-foreground pt-28 pb-16 px-6 md:px-10">
      <div className="max-w-4xl mx-auto">
        {loading && !article ? (
          <div className="h-96 rounded-3xl border border-border/50 bg-card/30 animate-pulse flex items-center justify-center">
            <span className="font-mono text-xs text-muted-foreground">
              Loading article...
            </span>
          </div>
        ) : article ? (
          <BlogArticleView article={article} isStandalonePage />
        ) : (
          <div className="rounded-3xl border border-border/60 bg-card/40 p-10 text-center space-y-4">
            <h1 className="display text-3xl text-foreground">
              Article Not Found
            </h1>
            <p className="text-sm text-muted-foreground">
              The requested technical article could not be located.
            </p>
            <Link
              to="/blog"
              className="inline-flex rounded-full bg-accent px-6 py-3 font-mono-alt text-xs uppercase tracking-wider text-accent-foreground font-bold"
            >
              Browse Blog Archive →
            </Link>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}

export const Route = createFileRoute("/blog/$slug")({
  head: ({ params }) =>
    toTanStackHead(
      buildBlogArticleSeo(
        findFallbackBySlug(params.slug) || {
          slug: params.slug,
          title: params.slug.replace(/-/g, " "),
        },
      ),
    ),
  component: BlogSlugPage,
});
