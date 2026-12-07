import { query, isDatabaseConfigured } from "../src/lib/db.js";
import { adminJsonResponse, readJsonBody } from "../src/lib/adminHttp.js";
import {
  classifyTrafficChannel,
  classifyUserAgent,
  extractClientIp,
  extractGeoFromHeaders,
  extractReferrerDomain,
  hashVisitor,
  parseTrackPayload,
} from "../src/lib/telemetry.js";

/** Collect site visit start, active dwell heartbeat, and interaction events. */
export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }
    if (request.method !== "POST") {
      return adminJsonResponse(
        { error: "Method Not Allowed. Use POST." },
        405,
        { Allow: "POST, OPTIONS" },
      );
    }

    if (!isDatabaseConfigured()) {
      return adminJsonResponse({ ok: false, disabled: true }, 202);
    }

    const body = await readJsonBody(request);
    const parsed = parseTrackPayload(body);
    if (!parsed.ok) {
      return adminJsonResponse({ error: parsed.error }, 400);
    }

    const data = parsed.data;

    try {
      if (data.kind === "visit_start") {
        const ip = extractClientIp(request.headers);
        const geo = extractGeoFromHeaders(request.headers);
        const userAgent = request.headers.get("user-agent") || "";
        const uaInfo = classifyUserAgent(userAgent);
        const referrerDomain = extractReferrerDomain(data.referrer);
        const trafficChannel = classifyTrafficChannel(
          data.referrer,
          data.utmMedium,
        );
        const visitorHash = hashVisitor(ip, userAgent);

        const { rows } = await query(
          `INSERT INTO site_visits (
             session_id,
             visitor_hash,
             path,
             page_title,
             route_group,
             ip_address,
             country_code,
             country_region,
             city,
             timezone,
             latitude,
             longitude,
             is_entry,
             is_bot,
             bot_name,
             bot_category,
             device_type,
             browser,
             os,
             viewport_width,
             viewport_height,
             language,
             theme_preference,
             referrer_url,
             referrer_domain,
             traffic_channel,
             utm_source,
             utm_medium,
             utm_campaign,
             user_agent
           ) VALUES (
             $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
             $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
             $21, $22, $23, $24, $25, $26, $27, $28, $29, $30
           )
           RETURNING id`,
          [
            data.sessionId,
            visitorHash,
            data.path,
            data.pageTitle || null,
            data.routeGroup,
            ip,
            geo.countryCode,
            geo.countryRegion,
            geo.city,
            geo.timezone,
            geo.latitude,
            geo.longitude,
            Boolean(data.isEntry),
            uaInfo.isBot,
            uaInfo.botName,
            uaInfo.botCategory,
            uaInfo.deviceType,
            uaInfo.browser,
            uaInfo.os,
            data.viewportWidth ?? null,
            data.viewportHeight ?? null,
            data.language || null,
            data.themePreference || null,
            data.referrer ? data.referrer.slice(0, 900) : null,
            referrerDomain,
            trafficChannel,
            data.utmSource || null,
            data.utmMedium || null,
            data.utmCampaign || null,
            userAgent.slice(0, 500) || null,
          ],
        );

        return adminJsonResponse(
          { ok: true, visitId: rows[0]?.id || null },
          201,
        );
      }

      if (data.kind === "visit_heartbeat") {
        await query(
          `UPDATE site_visits
           SET
             active_dwell_ms = GREATEST(active_dwell_ms, $2),
             total_dwell_ms = GREATEST(total_dwell_ms, $3),
             max_scroll_pct = GREATEST(max_scroll_pct, $4),
             is_exit = is_exit OR $5,
             last_heartbeat_at = NOW()
           WHERE id = $1`,
          [
            data.visitId,
            data.activeDwellMs,
            data.totalDwellMs,
            data.maxScrollPct,
            Boolean(data.isExit),
          ],
        );
        return adminJsonResponse({ ok: true }, 200);
      }

      if (data.kind === "event") {
        await query(
          `INSERT INTO page_events (visit_id, session_id, path, event_name, event_target, metadata)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
          [
            data.visitId || null,
            data.sessionId,
            data.path,
            data.eventName,
            data.eventTarget || null,
            JSON.stringify(data.metadata || {}),
          ],
        );
        return adminJsonResponse({ ok: true }, 201);
      }
    } catch (error) {
      return adminJsonResponse(
        {
          ok: false,
          error: "Telemetry persistence error",
          detail: error.message,
        },
        500,
      );
    }

    return adminJsonResponse(
      { ok: false, error: "Unhandled telemetry action" },
      400,
    );
  },
};
