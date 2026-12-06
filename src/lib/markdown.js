const ALLOWED_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function unescapeBasicEntities(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** Validate markdown link hrefs against safe protocols and attribute breakouts. */
export function sanitizeLinkHref(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const decoded = unescapeBasicEntities(rawUrl).trim();
  if (!decoded || /[\s"'<>\\]/.test(decoded)) return null;

  if (decoded.startsWith("/") && !decoded.startsWith("//")) {
    return escapeHtml(decoded);
  }

  try {
    const parsed = new URL(decoded);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return escapeHtml(parsed.toString());
  } catch {
    return null;
  }
}

function renderCodeBlock(lang, code) {
  const displayLang = lang ? escapeHtml(lang) : "Snippet";
  return `<div class="code-block-container my-6 rounded-2xl overflow-hidden border border-border/70 bg-background/90 shadow-lg">
        <div class="flex items-center justify-between px-4 py-2.5 border-b border-border/60 bg-secondary/40">
          <span class="text-[10px] font-mono-alt text-accent uppercase tracking-wider font-semibold">${displayLang}</span>
          <button type="button" data-copy-code class="copy-code-btn inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border/60 bg-card/60 hover:bg-card text-muted-foreground hover:text-foreground text-[10px] font-mono-alt uppercase tracking-wider transition-all">
            <span>Copy</span>
          </button>
        </div>
        <pre class="p-4 overflow-x-auto font-mono text-xs text-foreground/90 leading-relaxed"><code>${code}</code></pre>
      </div>`;
}

/** Convert markdown into escaped, XSS-safe HTML for article modals and pages. */
export function renderMarkdown(md) {
  if (!md) return "";

  const html = escapeHtml(md)
    .replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_m, lang, code) =>
      renderCodeBlock(lang || "code", code),
    )
    .replace(/```([\s\S]*?)```/g, (_m, code) =>
      renderCodeBlock("", code),
    )
    .replace(
      /`([^`]+)`/g,
      '<code class="bg-accent/15 text-accent px-1.5 py-0.5 rounded font-mono text-xs font-semibold">$1</code>',
    )
    .replace(
      /^### (.*$)/gim,
      '<h3 class="display text-xl font-bold text-foreground mt-8 mb-3 leading-snug">$1</h3>',
    )
    .replace(
      /^## (.*$)/gim,
      '<h2 class="display text-2xl font-bold text-foreground mt-10 mb-4 border-b border-border/40 pb-2 leading-snug">$1</h2>',
    )
    .replace(
      /^# (.*$)/gim,
      '<h1 class="display text-3xl font-bold text-foreground mt-12 mb-6 leading-snug">$1</h1>',
    )
    .replace(
      /\*\*(.*?)\*\*/g,
      '<strong class="font-semibold text-foreground">$1</strong>',
    )
    .replace(/\*(.*?)\*/g, '<em class="italic text-foreground/90">$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, url) => {
      const safeHref = sanitizeLinkHref(url);
      if (!safeHref) return label;
      return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="text-accent underline underline-offset-4 hover:opacity-80 transition-opacity">${label}</a>`;
    })
    .replace(
      /^\s*[-*]\s+(.*$)/gim,
      '<li class="ml-4 list-disc text-muted-foreground my-1.5 font-sans">$1</li>',
    )
    .replace(
      /\n\n+/g,
      '</p><p class="my-4 leading-relaxed text-muted-foreground font-sans">',
    );

  return (
    '<p class="my-4 leading-relaxed text-muted-foreground font-sans">' +
    html +
    "</p>"
  );
}
