import { isDatabaseConfigured } from "../../src/lib/db.js";
import { authenticateAdminRequest } from "../../src/lib/adminAuth.js";
import { adminJsonResponse } from "../../src/lib/adminHttp.js";

/** Return current admin session state and mandatory password rotation status. */
export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return adminJsonResponse({ error: "Method Not Allowed" }, 405, {
        Allow: "GET",
      });
    }
    if (!isDatabaseConfigured()) {
      return adminJsonResponse(
        { authenticated: false, error: "Database not configured." },
        503,
      );
    }

    const auth = await authenticateAdminRequest(request, {
      allowPasswordChangeRequired: true,
    });
    if (!auth.ok) {
      return adminJsonResponse(
        { authenticated: false, error: auth.message },
        auth.status,
      );
    }

    return adminJsonResponse(
      {
        authenticated: true,
        user: {
          username: auth.user.username,
          mustChangePassword: auth.user.mustChangePassword,
        },
      },
      200,
    );
  },
};
