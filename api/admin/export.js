import { isDatabaseConfigured } from "../../src/lib/db.js";
import { authenticateAdminRequest } from "../../src/lib/adminAuth.js";
import { adminJsonResponse } from "../../src/lib/adminHttp.js";
import { fetchExportCsv } from "../../src/lib/analyticsQueries.js";

/** Stream formula-safe CSV export of filtered visitor telemetry for admins. */
export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return adminJsonResponse({ error: "Method Not Allowed" }, 405, {
        Allow: "GET",
      });
    }
    if (!isDatabaseConfigured()) {
      return adminJsonResponse({ error: "Database not configured." }, 503);
    }

    const auth = await authenticateAdminRequest(request);
    if (!auth.ok) {
      return adminJsonResponse(
        { error: auth.message, code: auth.code },
        auth.status,
      );
    }

    const url = new URL(request.url);
    const range = url.searchParams.get("range") || "30d";
    const traffic = url.searchParams.get("traffic") || "humans";
    const search = url.searchParams.get("search") || "";

    const csv = await fetchExportCsv({ range, traffic, search });
    const filename = `portfolio-analytics-${range}-${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    });
  },
};
