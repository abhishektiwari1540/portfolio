import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/pages/AdminDashboard";
import { buildRouteSeo, toTanStackHead } from "@/lib/seo";

export const Route = createFileRoute("/admin")({
  head: () => toTanStackHead(buildRouteSeo("/admin")),
  component: AdminDashboard,
});
