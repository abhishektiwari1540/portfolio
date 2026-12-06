import { createFileRoute } from "@tanstack/react-router";
import { Services } from "@/components/pages/Services";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/services")({
  head: () => toTanStackHead(buildRouteSeo("/services")),
  component: Services,
});
