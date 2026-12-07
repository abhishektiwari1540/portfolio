import { randomUUID } from "node:crypto";
import { query, isDatabaseConfigured } from "../../src/lib/db.js";
import {
  ADMIN_SESSION_TTL_SEC,
  LOGIN_MAX_FAILS,
  LOGIN_WINDOW_MINUTES,
  buildSessionCookieHeader,
  getSessionSecret,
  hashSessionToken,
  signSessionToken,
  verifyPassword,
} from "../../src/lib/adminAuth.js";
import {
  adminJsonResponse,
  isAllowedMutationOrigin,
  readJsonBody,
} from "../../src/lib/adminHttp.js";
import { extractClientIp } from "../../src/lib/telemetry.js";

/** Authenticate admin login with brute-force IP lockout and signed HttpOnly sessions. */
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
    if (!isDatabaseConfigured() || !getSessionSecret()) {
      return adminJsonResponse(
        { error: "Server database or session secret is not configured." },
        500,
      );
    }

    const body = await readJsonBody(request);
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    if (!username || !password) {
      return adminJsonResponse(
        { error: "Username and password are required." },
        400,
      );
    }

    const ip = extractClientIp(request.headers) || "0.0.0.0";

    try {
      const rateRes = await query(
        `SELECT COUNT(*)::TEXT AS failed_count
         FROM admin_login_attempts
         WHERE ip_address = $1
           AND succeeded = FALSE
           AND created_at >= NOW() - ($2 || ' minutes')::INTERVAL`,
        [ip, String(LOGIN_WINDOW_MINUTES)],
      );

      const failedCount = Number(rateRes.rows[0]?.failed_count || 0);
      if (failedCount >= LOGIN_MAX_FAILS) {
        return adminJsonResponse(
          {
            error: `Too many failed login attempts. Try again in ${LOGIN_WINDOW_MINUTES} minutes.`,
          },
          429,
        );
      }

      const userRes = await query(
        `SELECT id, username, password_hash, must_change_password
         FROM admin_users
         WHERE username = $1
         LIMIT 1`,
        [username],
      );
      const user = userRes.rows[0];
      const passwordOk = user && verifyPassword(password, user.password_hash);

      await query(
        `INSERT INTO admin_login_attempts (ip_address, username_tried, succeeded)
         VALUES ($1, $2, $3)`,
        [ip, username.slice(0, 80), Boolean(passwordOk)],
      );

      if (!passwordOk) {
        return adminJsonResponse({ error: "Invalid credentials." }, 401);
      }

      const sessionId = randomUUID();
      const exp = Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SEC;
      const token = signSessionToken(
        { sid: sessionId, uid: user.id, exp },
        getSessionSecret(),
      );
      const tokenHash = hashSessionToken(token);
      const userAgent = (request.headers.get("user-agent") || "").slice(0, 300);

      await query(
        `INSERT INTO admin_sessions (id, user_id, token_hash, ip_address, user_agent, expires_at)
         VALUES ($1, $2, $3, $4, $5, TO_TIMESTAMP($6))`,
        [sessionId, user.id, tokenHash, ip, userAgent, exp],
      );

      return adminJsonResponse(
        {
          ok: true,
          user: {
            id: user.id,
            username: user.username,
            mustChangePassword: Boolean(user.must_change_password),
          },
        },
        200,
        {
          "Set-Cookie": buildSessionCookieHeader(token),
        },
      );
    } catch (error) {
      return adminJsonResponse(
        { error: "Login processing failed", detail: error.message },
        500,
      );
    }
  },
};
