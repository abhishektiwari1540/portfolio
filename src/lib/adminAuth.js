import {
  createHmac,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { query } from "./db.js";

export const ADMIN_COOKIE_NAME = "abhishek_admin_session";
export const ADMIN_SESSION_TTL_SEC = 60 * 60 * 12; // 12 hours
export const LOGIN_MAX_FAILS = 5;
export const LOGIN_WINDOW_MINUTES = 15;

/** Resolve HMAC signing secret cleanly from environment without predictable prod defaults. */
export function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  if (!secret || secret.length < 16) {
    return null;
  }
  return secret;
}

/** Hash plaintext password using scrypt with a per-user 16-byte random salt. */
export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

/** Verify plaintext password against stored scrypt$salt$hash using constant-time comparison. */
export function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;

  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, "hex");
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** Validate complexity policy for admin password rotation. */
export function validateNewPassword(newPassword, currentPassword = "") {
  if (typeof newPassword !== "string" || newPassword.length < 12) {
    return {
      valid: false,
      reason: "New password must be at least 12 characters long.",
    };
  }
  if (newPassword.length > 128) {
    return {
      valid: false,
      reason: "New password cannot exceed 128 characters.",
    };
  }
  if (currentPassword && newPassword === currentPassword) {
    return {
      valid: false,
      reason: "New password must differ from your current password.",
    };
  }
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasDigitOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(
    newPassword,
  );
  if (!hasUpper || !hasLower || !hasDigitOrSymbol) {
    return {
      valid: false,
      reason:
        "Password must include uppercase, lowercase, and at least one number or symbol.",
    };
  }
  return { valid: true };
}

/** Sign compact HMAC-SHA256 session token (`base64url(payload).base64url(sig)`). */
export function signSessionToken(payload, secret) {
  if (!secret) throw new Error("Missing session signing secret");
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

/** Verify HMAC signature and expiration on incoming session token. */
export function verifySessionToken(token, secret) {
  if (typeof token !== "string" || !secret) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return null;

  try {
    const expectedSig = createHmac("sha256", secret)
      .update(encodedPayload)
      .digest("base64url");
    const a = Buffer.from(providedSig, "utf-8");
    const b = Buffer.from(expectedSig, "utf-8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf-8"),
    );
    const nowSec = Math.floor(Date.now() / 1000);
    if (!decoded || typeof decoded.exp !== "number" || decoded.exp <= nowSec) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

/** Hash session token before storing/matching against DB `admin_sessions`. */
export function hashSessionToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

/** Parse Cookie request header safely into a key-value map. */
export function parseCookies(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== "string") return {};
  const result = {};
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

/** Build HttpOnly SameSite=Lax Set-Cookie header string. */
export function buildSessionCookieHeader(
  token,
  {
    isProd = process.env.NODE_ENV === "production",
    maxAgeSec = ADMIN_SESSION_TTL_SEC,
  } = {},
) {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
  ];
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

/** Build cookie clearing header for logout. */
export function buildClearCookieHeader({
  isProd = process.env.NODE_ENV === "production",
} = {}) {
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

/** Authenticate incoming request against cookie signature AND active DB session row. */
export async function authenticateAdminRequest(
  request,
  { allowPasswordChangeRequired = false, includePasswordHash = false } = {},
) {
  const secret = getSessionSecret();
  if (!secret) {
    return {
      ok: false,
      status: 500,
      code: "SERVER_MISCONFIGURED",
      message: "ADMIN_SESSION_SECRET is not configured on the server.",
    };
  }

  const cookies = parseCookies(request.headers.get("cookie"));
  const token = cookies[ADMIN_COOKIE_NAME];
  const payload = verifySessionToken(token, secret);
  if (!payload?.sid || !payload?.uid) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication required.",
    };
  }

  const tokenHash = hashSessionToken(token);
  const selectPassword = includePasswordHash ? ", u.password_hash" : "";
  const { rows } = await query(
    `SELECT
       s.id AS session_id,
       s.user_id,
       s.expires_at,
       s.revoked_at,
       u.username,
       u.must_change_password
       ${selectPassword}
     FROM admin_sessions s
     INNER JOIN admin_users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.token_hash = $2
     LIMIT 1`,
    [payload.sid, tokenHash],
  );

  const row = rows[0];
  if (
    !row ||
    row.revoked_at ||
    new Date(row.expires_at).getTime() <= Date.now()
  ) {
    return {
      ok: false,
      status: 401,
      code: "SESSION_INVALID",
      message: "Session expired or revoked.",
    };
  }

  if (row.must_change_password && !allowPasswordChangeRequired) {
    return {
      ok: false,
      status: 403,
      code: "PASSWORD_CHANGE_REQUIRED",
      message:
        "You must update your initial seeded password before accessing analytics.",
    };
  }

  return {
    ok: true,
    token,
    user: {
      id: row.user_id,
      sessionId: row.session_id,
      username: row.username,
      mustChangePassword: Boolean(row.must_change_password),
      passwordHash: row.password_hash || undefined,
    },
  };
}
