import { query, isDatabaseConfigured } from "../../src/lib/db.js";
import {
  authenticateAdminRequest,
  hashPassword,
  validateNewPassword,
  verifyPassword,
} from "../../src/lib/adminAuth.js";
import {
  adminJsonResponse,
  isAllowedMutationOrigin,
  readJsonBody,
} from "../../src/lib/adminHttp.js";

/** Rotate admin password and clear the mandatory first-login change gate. */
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
    if (!isDatabaseConfigured()) {
      return adminJsonResponse({ error: "Database not configured." }, 500);
    }

    const auth = await authenticateAdminRequest(request, {
      allowPasswordChangeRequired: true,
      includePasswordHash: true,
    });
    if (!auth.ok) {
      return adminJsonResponse(
        { error: auth.message, code: auth.code },
        auth.status,
      );
    }

    const body = await readJsonBody(request);
    const currentPassword = String(body?.currentPassword || "");
    const newPassword = String(body?.newPassword || "");

    if (!verifyPassword(currentPassword, auth.user.passwordHash)) {
      return adminJsonResponse(
        { error: "Current password is incorrect." },
        401,
      );
    }

    const validation = validateNewPassword(newPassword, currentPassword);
    if (!validation.valid) {
      return adminJsonResponse({ error: validation.reason }, 400);
    }

    const newHash = hashPassword(newPassword);
    await query(
      `UPDATE admin_users
       SET password_hash = $1,
           must_change_password = FALSE,
           password_updated_at = NOW(),
           updated_at = NOW()
       WHERE id = $2`,
      [newHash, auth.user.id],
    );

    return adminJsonResponse({ ok: true, mustChangePassword: false }, 200);
  },
};
