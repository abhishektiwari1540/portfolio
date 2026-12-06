import { createFileRoute } from "@tanstack/react-router";
import { Work } from "@/components/pages/Work";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/work")({
  head: () => toTanStackHead(buildRouteSeo("/work")),
  component: Work,
});
