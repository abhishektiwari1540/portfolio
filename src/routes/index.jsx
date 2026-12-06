import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/pages/Home";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => toTanStackHead(buildRouteSeo("/")),
  component: Home,
});
