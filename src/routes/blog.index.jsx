import { createFileRoute } from "@tanstack/react-router";
import { Blog } from "@/components/pages/Blog";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  head: () => toTanStackHead(buildRouteSeo("/blog")),
  component: Blog,
});
