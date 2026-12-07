import { query, isDatabaseConfigured } from "../../src/lib/db.js";
import {
  authenticateAdminRequest,
  buildClearCookieHeader,
} from "../../src/lib/adminAuth.js";
import {
  adminJsonResponse,
  isAllowedMutationOrigin,
} from "../../src/lib/adminHttp.js";

/** Revoke current admin DB session and clear the HttpOnly session cookie. */
export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return adminJsonResponse({ error: "Method Not Allowed" }, 405, {
        Allow: "POST",
      });
    }
    if (!isAllowedMutationOrigin(request)) {
      return adminJsonResponse({ error: "Origin not allowed" }, 403);
    }

    if (isDatabaseConfigured()) {
      try {
        const auth = await authenticateAdminRequest(request, {
          allowPasswordChangeRequired: true,
        });
        if (auth.ok) {
          await query(
            "UPDATE admin_sessions SET revoked_at = NOW() WHERE id = $1",
            [auth.user.sessionId],
          );
        }
      } catch {
        // Proceed to clear cookie cleanly regardless
      }
    }

    return adminJsonResponse({ ok: true }, 200, {
      "Set-Cookie": buildClearCookieHeader(),
    });
  },
};
