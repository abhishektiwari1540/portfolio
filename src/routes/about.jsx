import { createFileRoute } from "@tanstack/react-router";
import { About } from "@/components/pages/About";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => toTanStackHead(buildRouteSeo("/about")),
  component: About,
});
