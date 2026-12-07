import { isDatabaseConfigured } from "../../src/lib/db.js";
import { authenticateAdminRequest } from "../../src/lib/adminAuth.js";
import { adminJsonResponse } from "../../src/lib/adminHttp.js";
import { fetchAnalyticsDashboard } from "../../src/lib/analyticsQueries.js";

/** Serve protected site visit metrics, daily breakdowns, page rankings, and IP feeds. */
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
    const range = url.searchParams.get("range") || "7d";
    const traffic = url.searchParams.get("traffic") || "humans";
    const sort = url.searchParams.get("sort") || "rank";
    const search = url.searchParams.get("search") || "";
    const ip = url.searchParams.get("ip") || "";

    try {
      const payload = await fetchAnalyticsDashboard({
        range,
        traffic,
        sort,
        search,
        ip,
      });
      return adminJsonResponse(payload, 200);
    } catch (error) {
      return adminJsonResponse(
        { error: "Failed to query analytics", detail: error.message },
        500,
      );
    }
  },
};
