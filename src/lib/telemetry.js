import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";

const MAX_DWELL_MS = 1_800_000; // Cap single-visit dwell heartbeat at 30 minutes
const BLOCKED_PATH_PREFIXES = ["/admin", "/api", "/_vercel"];
const BLOCKED_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".svg",
  ".ico",
  ".xml",
  ".txt",
  ".json",
  ".css",
  ".js",
  ".map",
];

const BOT_PATTERNS = [
  { regex: /OAI-SearchBot/i, name: "OAI-SearchBot", category: "ai_crawler" },
  { regex: /ChatGPT-User/i, name: "ChatGPT-User", category: "ai_crawler" },
  { regex: /GPTBot/i, name: "GPTBot", category: "ai_crawler" },
  { regex: /PerplexityBot/i, name: "PerplexityBot", category: "ai_crawler" },
  { regex: /ClaudeBot/i, name: "ClaudeBot", category: "ai_crawler" },
  { regex: /Claude-Web/i, name: "Claude-Web", category: "ai_crawler" },
  { regex: /anthropic-ai/i, name: "Anthropic-AI", category: "ai_crawler" },
  {
    regex: /Google-Extended/i,
    name: "Google-Extended",
    category: "ai_crawler",
  },
  {
    regex: /Applebot-Extended/i,
    name: "Applebot-Extended",
    category: "ai_crawler",
  },
  { regex: /Bytespider/i, name: "Bytespider", category: "ai_crawler" },
  { regex: /CCBot/i, name: "CCBot", category: "ai_crawler" },
  { regex: /Googlebot/i, name: "Googlebot", category: "search_engine" },
  { regex: /Bingbot/i, name: "Bingbot", category: "search_engine" },
  { regex: /Applebot/i, name: "Applebot", category: "search_engine" },
  { regex: /DuckDuckBot/i, name: "DuckDuckBot", category: "search_engine" },
  { regex: /YandexBot/i, name: "YandexBot", category: "search_engine" },
  { regex: /Baiduspider/i, name: "Baiduspider", category: "search_engine" },
  { regex: /Twitterbot/i, name: "Twitterbot", category: "social_preview" },
  { regex: /LinkedInBot/i, name: "LinkedInBot", category: "social_preview" },
  {
    regex: /facebookexternalhit/i,
    name: "FacebookPreview",
    category: "social_preview",
  },
  { regex: /Slackbot/i, name: "Slackbot", category: "social_preview" },
  { regex: /Discordbot/i, name: "Discordbot", category: "social_preview" },
  { regex: /WhatsApp/i, name: "WhatsApp", category: "social_preview" },
  {
    regex:
      /bot|crawler|spider|headless|phantom|slurp|curl\/|wget|python-requests/i,
    name: "AutomatedBot",
    category: "search_engine",
  },
];

/** Normalize URL or pathname into a canonical lowercase/trimmed path without query/hash. */
export function normalizeTrackedPath(rawPath) {
  if (!rawPath || typeof rawPath !== "string") return "/";
  let trimmed = rawPath.trim();
  if (!trimmed) return "/";

  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      trimmed = new URL(trimmed).pathname;
    }
  } catch {
    // Keep partial string normalization below
  }

  const clean = trimmed.split(/[?#]/)[0] || "/";
  const prefixed = clean.startsWith("/") ? clean : `/${clean}`;
  const withoutTrailing =
    prefixed.length > 1 ? prefixed.replace(/\/+$/, "") : prefixed;
  return (withoutTrailing || "/").slice(0, 300);
}

/** Determine whether a route should be tracked (excludes /admin, /api, and static assets). */
export function isTrackablePath(pathname) {
  const clean = normalizeTrackedPath(pathname).toLowerCase();
  if (
    BLOCKED_PATH_PREFIXES.some(
      (prefix) => clean === prefix || clean.startsWith(`${prefix}/`),
    )
  ) {
    return false;
  }
  if (BLOCKED_EXTENSIONS.some((ext) => clean.endsWith(ext))) {
    return false;
  }
  return true;
}

/** Group normalized pathname for high-level dashboard filtering. */
export function inferRouteGroup(pathname) {
  const clean = normalizeTrackedPath(pathname);
  if (clean === "/") return "home";
  if (clean === "/blog") return "blog_index";
  if (clean.startsWith("/blog/")) return "blog_article";
  return clean.slice(1).split("/")[0] || "other";
}

function sanitizeIpCandidate(raw) {
  if (!raw || typeof raw !== "string") return null;
  let candidate = raw.split(",")[0].trim();
  if (candidate.startsWith("::ffff:")) {
    candidate = candidate.slice(7);
  }
  if (candidate.startsWith("[") && candidate.includes("]")) {
    candidate = candidate.slice(1, candidate.indexOf("]"));
  }
  return isIP(candidate) ? candidate : null;
}

/** Extract sanitized client IPv4/IPv6 address from Vercel or standard proxy headers. */
export function extractClientIp(headers) {
  if (!headers) return null;
  const headerNames = [
    "x-vercel-forwarded-for",
    "cf-connecting-ip",
    "x-real-ip",
    "x-forwarded-for",
  ];
  for (const name of headerNames) {
    const val = headers.get(name);
    if (!val) continue;
    const valid = sanitizeIpCandidate(val);
    if (valid) return valid;
  }
  return null;
}

function decodeGeoHeader(value) {
  if (!value || typeof value !== "string") return null;
  try {
    return decodeURIComponent(value).trim().slice(0, 120) || null;
  } catch {
    return value.trim().slice(0, 120) || null;
  }
}

function parseCoord(value) {
  if (!value) return null;
  const num = Number.parseFloat(value);
  return Number.isFinite(num) ? num : null;
}

/** Extract Vercel Edge geolocation headers cleanly. */
export function extractGeoFromHeaders(headers) {
  if (!headers) {
    return {
      countryCode: null,
      countryRegion: null,
      city: null,
      timezone: null,
      latitude: null,
      longitude: null,
    };
  }
  const countryRaw =
    headers.get("x-vercel-ip-country") || headers.get("cf-ipcountry") || "";
  return {
    countryCode: countryRaw
      ? countryRaw.trim().toUpperCase().slice(0, 8)
      : null,
    countryRegion: decodeGeoHeader(headers.get("x-vercel-ip-country-region")),
    city: decodeGeoHeader(headers.get("x-vercel-ip-city")),
    timezone: decodeGeoHeader(headers.get("x-vercel-ip-timezone")),
    latitude: parseCoord(headers.get("x-vercel-ip-latitude")),
    longitude: parseCoord(headers.get("x-vercel-ip-longitude")),
  };
}

/** Classify User-Agent into bot/human, crawler identity, device type, OS, and browser. */
export function classifyUserAgent(uaRaw = "") {
  const ua = String(uaRaw || "");

  for (const rule of BOT_PATTERNS) {
    if (rule.regex.test(ua)) {
      return {
        isBot: true,
        botName: rule.name,
        botCategory: rule.category,
        deviceType: "bot",
        os: "Bot",
        browser: rule.name,
      };
    }
  }

  let deviceType = "desktop";
  if (
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua))
  ) {
    deviceType = "tablet";
  } else if (/Mobile|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) {
    deviceType = "mobile";
  }

  let os = "Unknown";
  if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/CrOS/i.test(ua)) os = "ChromeOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Unknown";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\/|CriOS\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\/|FxiOS\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";

  return {
    isBot: false,
    botName: null,
    botCategory: "human",
    deviceType,
    os,
    browser,
  };
}

/** Parse domain cleanly from referrer URL. */
export function extractReferrerDomain(referrerUrl) {
  if (!referrerUrl || typeof referrerUrl !== "string") return null;
  try {
    const host = new URL(referrerUrl).hostname.toLowerCase();
    return host.replace(/^www\./, "").slice(0, 180) || null;
  } catch {
    return null;
  }
}

/** Classify incoming request origin channel from referrer URL and UTM tags. */
export function classifyTrafficChannel(referrerUrl = "", utmMedium = "") {
  const med = String(utmMedium || "").toLowerCase();
  const domain = extractReferrerDomain(referrerUrl);

  if (!domain || domain === "abhishektiwari.online" || domain === "localhost") {
    return "Direct";
  }
  if (
    /chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|phind\.com|you\.com/i.test(
      domain,
    )
  ) {
    return "AI Search";
  }
  if (
    /google\.|bing\.com|duckduckgo\.com|yahoo\.|yandex\.|baidu\.com|kagi\.com/i.test(
      domain,
    )
  ) {
    return "Organic Search";
  }
  if (
    med === "social" ||
    /linkedin\.com|lnkd\.in|github\.com|twitter\.com|x\.com|t\.co|instagram\.com|reddit\.com|youtube\.com|ycombinator\.com/i.test(
      domain,
    )
  ) {
    if (domain.includes("ycombinator.com")) return "Referral";
    return "Social";
  }
  return "Referral";
}

/** Create daily scoped privacy-preserving visitor hash for unique visitor metrics. */
export function hashVisitor(ip, userAgent = "", salt = "") {
  const resolvedSalt =
    salt || process.env.IP_HASH_SALT || "abhishek-portfolio-salt";
  const dayBucket = new Date().toISOString().slice(0, 10);
  return createHash("sha256")
    .update(
      `${ip || "unknown"}|${userAgent.slice(0, 120)}|${dayBucket}|${resolvedSalt}`,
    )
    .digest("hex")
    .slice(0, 32);
}

const VisitStartSchema = z.object({
  kind: z.literal("visit_start"),
  sessionId: z.string().uuid(),
  path: z.string().min(1).max(500),
  pageTitle: z.string().max(240).optional().default(""),
  referrer: z.string().max(1000).optional().default(""),
  utmSource: z.string().max(120).optional().default(""),
  utmMedium: z.string().max(120).optional().default(""),
  utmCampaign: z.string().max(120).optional().default(""),
  viewportWidth: z.number().int().min(100).max(10000).optional(),
  viewportHeight: z.number().int().min(100).max(10000).optional(),
  language: z.string().max(32).optional().default(""),
  themePreference: z.enum(["dark", "light", ""]).optional().default(""),
  isEntry: z.boolean().optional().default(false),
});

const VisitHeartbeatSchema = z.object({
  kind: z.literal("visit_heartbeat"),
  visitId: z.string().uuid(),
  activeDwellMs: z.number().finite(),
  totalDwellMs: z.number().finite().optional().default(0),
  maxScrollPct: z.number().finite().optional().default(0),
  isExit: z.boolean().optional().default(false),
});

const PageEventSchema = z.object({
  kind: z.literal("event"),
  visitId: z.string().uuid().optional(),
  sessionId: z.string().uuid(),
  path: z.string().min(1).max(500),
  eventName: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9_.:-]+$/),
  eventTarget: z.string().max(160).optional().default(""),
  metadata: z.record(z.unknown()).optional().default({}),
});

function clampInt(value, min, max) {
  const num = Math.round(Number(value) || 0);
  return Math.min(max, Math.max(min, num));
}

/** Parse and validate incoming telemetry payload with strict normalization & dwell clamping. */
export function parseTrackPayload(rawBody) {
  if (!rawBody || typeof rawBody !== "object") {
    return { ok: false, error: "Invalid telemetry payload" };
  }

  const kind = rawBody.kind;
  if (kind === "visit_start") {
    const parsed = VisitStartSchema.safeParse(rawBody);
    if (!parsed.success) {
      return { ok: false, error: "Invalid visit_start payload" };
    }
    const cleanPath = normalizeTrackedPath(parsed.data.path);
    if (!isTrackablePath(cleanPath)) {
      return { ok: false, error: "Non-trackable route path" };
    }
    return {
      ok: true,
      data: {
        ...parsed.data,
        path: cleanPath,
        routeGroup: inferRouteGroup(cleanPath),
      },
    };
  }

  if (kind === "visit_heartbeat") {
    const parsed = VisitHeartbeatSchema.safeParse(rawBody);
    if (!parsed.success) {
      return { ok: false, error: "Invalid visit_heartbeat payload" };
    }
    const activeDwellMs = clampInt(parsed.data.activeDwellMs, 0, MAX_DWELL_MS);
    const totalDwellMs = clampInt(parsed.data.totalDwellMs, 0, MAX_DWELL_MS);
    const maxScrollPct = clampInt(parsed.data.maxScrollPct, 0, 100);
    return {
      ok: true,
      data: {
        ...parsed.data,
        activeDwellMs,
        totalDwellMs,
        maxScrollPct,
      },
    };
  }

  if (kind === "event") {
    const parsed = PageEventSchema.safeParse(rawBody);
    if (!parsed.success) {
      return { ok: false, error: "Invalid event payload" };
    }
    const cleanPath = normalizeTrackedPath(parsed.data.path);
    if (!isTrackablePath(cleanPath)) {
      return { ok: false, error: "Non-trackable route path" };
    }
    return {
      ok: true,
      data: {
        ...parsed.data,
        path: cleanPath,
      },
    };
  }

  return { ok: false, error: "Unsupported telemetry kind" };
}
