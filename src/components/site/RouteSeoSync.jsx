import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { buildRouteSeo } from "@/lib/seo";

/** Apply route-level SEO tags and JSON-LD directly into document.head on navigation. */
export function applySeoToDocument(seo) {
  if (typeof document === "undefined" || !seo) return;

  document.title = seo.title;

  const setMeta = (attrName, attrValue, content) => {
    let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };

  setMeta("name", "description", seo.description);
  setMeta("name", "robots", seo.robots || "index, follow");
  setMeta("property", "og:url", seo.canonical);
  setMeta("property", "og:title", seo.title);
  setMeta("property", "og:description", seo.description);
  setMeta("name", "twitter:title", seo.title);
  setMeta("name", "twitter:description", seo.description);

  let canonicalEl = document.head.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement("link");
    canonicalEl.setAttribute("rel", "canonical");
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute("href", seo.canonical);

  let schemaScript = document.getElementById("route-jsonld");
  if (!schemaScript) {
    schemaScript = document.createElement("script");
    schemaScript.id = "route-jsonld";
    schemaScript.type = "application/ld+json";
    document.head.appendChild(schemaScript);
  }
  schemaScript.textContent = JSON.stringify(seo.jsonLd);
}

/** Synchronizes document head metadata on standard TanStack Router routes. */
export function RouteSeoSync() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (pathname.startsWith("/blog/") && pathname.length > "/blog/".length) {
      return;
    }
    applySeoToDocument(buildRouteSeo(pathname));
  }, [pathname]);

  return null;
}
