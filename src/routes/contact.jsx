import { createFileRoute } from "@tanstack/react-router";
import { Contact } from "@/components/pages/Contact";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => toTanStackHead(buildRouteSeo("/contact")),
  component: Contact,
});
