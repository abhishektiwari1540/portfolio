import { query } from "./db.js";

const RANGE_CONDITIONS = {
  today: "visit_started_at >= DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC')",
  "7d": "visit_started_at >= NOW() - INTERVAL '7 days'",
  "30d": "visit_started_at >= NOW() - INTERVAL '30 days'",
  "90d": "visit_started_at >= NOW() - INTERVAL '90 days'",
  all: "TRUE",
};

const RANK_ORDER_CLAUSES = {
  rank: "composite_score DESC, views DESC",
  views: "views DESC, composite_score DESC",
  dwell: "median_dwell_sec DESC, avg_dwell_sec DESC",
  unique_ips: "unique_ips DESC, views DESC",
};

/** Neutralize spreadsheet formula prefixes (=, +, -, @, tab, CR) and quote CSV cells safely. */
export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r']/.test(formulaSafe) || formulaSafe.includes(",")) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/** Build CSV text from rows with explicit header order. */
export function rowsToCsv(columns, rows) {
  const headerLine = columns.map((c) => escapeCsvCell(c.label)).join(",");
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(","),
  );
  return [headerLine, ...dataLines].join("\n");
}

function buildFilterSql({ range = "7d", traffic = "humans", search = "" }) {
  const timeClause = RANGE_CONDITIONS[range] || RANGE_CONDITIONS["7d"];
  const params = [];
  const clauses = [timeClause];

  if (traffic === "humans") {
    clauses.push("is_bot = FALSE");
  } else if (traffic === "bots") {
    clauses.push("is_bot = TRUE");
  }

  const trimmedSearch = String(search || "").trim();
  if (trimmedSearch) {
    params.push(`%${trimmedSearch}%`);
    const idx = params.length;
    clauses.push(
      `(HOST(ip_address) ILIKE $${idx} OR path ILIKE $${idx} OR COALESCE(city, '') ILIKE $${idx} OR COALESCE(country_code, '') ILIKE $${idx} OR COALESCE(bot_name, '') ILIKE $${idx})`,
    );
  }

  return {
    whereSql: clauses.join(" AND "),
    rangeWhereSql: timeClause,
    params,
  };
}

function formatOverview(row = {}) {
  return {
    totalRequests: Number(row.total_requests || 0),
    humanViews: Number(row.human_views || 0),
    botHits: Number(row.bot_hits || 0),
    uniqueIps: Number(row.unique_ips || 0),
    uniqueVisitors: Number(row.unique_visitors || 0),
    avgDwellSeconds: Number(Number(row.avg_dwell_sec || 0).toFixed(1)),
    medianDwellSeconds: Number(Number(row.median_dwell_sec || 0).toFixed(1)),
    avgScrollPct: Math.round(Number(row.avg_scroll_pct || 0)),
    liveVisitors: Number(row.live_visitors || 0),
  };
}

function formatPageRanking(row) {
  return {
    rank: Number(row.rank || 0),
    path: row.path,
    views: Number(row.views || 0),
    uniqueIps: Number(row.unique_ips || 0),
    avgDwellSeconds: Number(Number(row.avg_dwell_sec || 0).toFixed(1)),
    medianDwellSeconds: Number(Number(row.median_dwell_sec || 0).toFixed(1)),
    avgScrollPct: Math.round(Number(row.avg_scroll_pct || 0)),
    bounceRatePct: Number(Number(row.bounce_rate_pct || 0).toFixed(1)),
    sharePct: Number(Number(row.share_pct || 0).toFixed(1)),
    compositeScore: Number(Number(row.composite_score || 0).toFixed(1)),
  };
}

/** Query full dashboard metrics from Supabase PostgreSQL for `/api/admin/analytics`. */
export async function fetchAnalyticsDashboard({
  range = "7d",
  traffic = "humans",
  sort = "rank",
  search = "",
  ip = "",
} = {}) {
  const { whereSql, rangeWhereSql, params } = buildFilterSql({
    range,
    traffic,
    search,
  });
  const orderClause = RANK_ORDER_CLAUSES[sort] || RANK_ORDER_CLAUSES.rank;

  // 1. High-level KPI overview across the time range (shows human/bot split + dwell)
  const overviewRes = await query(
    `SELECT
       COUNT(*)::TEXT AS total_requests,
       COUNT(*) FILTER (WHERE is_bot = FALSE)::TEXT AS human_views,
       COUNT(*) FILTER (WHERE is_bot = TRUE)::TEXT AS bot_hits,
       COUNT(DISTINCT ip_address)::TEXT AS unique_ips,
       COUNT(DISTINCT visitor_hash)::TEXT AS unique_visitors,
       COALESCE(AVG(active_dwell_ms / 1000.0) FILTER (WHERE is_bot = FALSE), 0)::TEXT AS avg_dwell_sec,
       COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY active_dwell_ms / 1000.0) FILTER (WHERE is_bot = FALSE), 0)::TEXT AS median_dwell_sec,
       COALESCE(AVG(max_scroll_pct) FILTER (WHERE is_bot = FALSE), 0)::TEXT AS avg_scroll_pct,
       COUNT(DISTINCT session_id) FILTER (
         WHERE is_bot = FALSE AND last_heartbeat_at >= NOW() - INTERVAL '90 seconds'
       )::TEXT AS live_visitors
     FROM site_visits
     WHERE ${rangeWhereSql}`,
    [],
  );

  // 2. Daily requests series ("each day how much request was coming")
  const dailyRes = await query(
    `SELECT
       TO_CHAR(DATE_TRUNC('day', visit_started_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
       COUNT(*)::TEXT AS total_requests,
       COUNT(*) FILTER (WHERE is_bot = FALSE)::TEXT AS human_views,
       COUNT(*) FILTER (WHERE is_bot = TRUE)::TEXT AS bot_hits,
       COUNT(DISTINCT ip_address)::TEXT AS unique_ips,
       COALESCE(AVG(active_dwell_ms / 1000.0), 0)::TEXT AS avg_dwell_sec
     FROM site_visits
     WHERE ${whereSql}
     GROUP BY DATE_TRUNC('day', visit_started_at AT TIME ZONE 'UTC')
     ORDER BY day ASC`,
    params,
  );

  // 3. Per-page rankings ("pages according how much coming" + "most rank vs less rank")
  const rankingRes = await query(
    `WITH session_counts AS (
       SELECT session_id, COUNT(*) AS pages_in_session
       FROM site_visits
       WHERE ${rangeWhereSql}
       GROUP BY session_id
     ),
     page_stats AS (
       SELECT
         v.path,
         COUNT(*) AS views,
         COUNT(DISTINCT v.ip_address) AS unique_ips,
         COALESCE(AVG(v.active_dwell_ms / 1000.0), 0) AS avg_dwell_sec,
         COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.active_dwell_ms / 1000.0), 0) AS median_dwell_sec,
         COALESCE(AVG(v.max_scroll_pct), 0) AS avg_scroll_pct,
         COALESCE(
           100.0 * COUNT(*) FILTER (WHERE COALESCE(sc.pages_in_session, 1) = 1 AND v.active_dwell_ms < 10000) / NULLIF(COUNT(*), 0),
           0
         ) AS bounce_rate_pct
       FROM site_visits v
       LEFT JOIN session_counts sc ON sc.session_id = v.session_id
       WHERE ${whereSql}
       GROUP BY v.path
     ),
     scored AS (
       SELECT
         *,
         COALESCE(100.0 * views / NULLIF(SUM(views) OVER (), 0), 0) AS share_pct,
         (
           COALESCE(35.0 * views / NULLIF(MAX(views) OVER (), 0), 0) +
           COALESCE(25.0 * unique_ips / NULLIF(MAX(unique_ips) OVER (), 0), 0) +
           COALESCE(25.0 * median_dwell_sec / NULLIF(MAX(median_dwell_sec) OVER (), 0), 0) +
           COALESCE(15.0 * avg_scroll_pct / 100.0, 0)
         ) AS composite_score
       FROM page_stats
     )
     SELECT
       DENSE_RANK() OVER (ORDER BY ${orderClause})::TEXT AS rank,
       path,
       views::TEXT,
       unique_ips::TEXT,
       avg_dwell_sec::TEXT,
       median_dwell_sec::TEXT,
       avg_scroll_pct::TEXT,
       bounce_rate_pct::TEXT,
       share_pct::TEXT,
       composite_score::TEXT
     FROM scored
     ORDER BY ${orderClause}`,
    params,
  );

  // 4. Geo origins ("where from coming that request")
  const geoRes = await query(
    `SELECT
       COALESCE(country_code, 'Unknown') AS country_code,
       COALESCE(city, 'Unknown') AS city,
       COUNT(*)::TEXT AS visits,
       COUNT(DISTINCT ip_address)::TEXT AS unique_ips
     FROM site_visits
     WHERE ${whereSql}
     GROUP BY COALESCE(country_code, 'Unknown'), COALESCE(city, 'Unknown')
     ORDER BY COUNT(*) DESC
     LIMIT 12`,
    params,
  );

  // 5. Traffic origin channels
  const channelsRes = await query(
    `SELECT
       traffic_channel AS channel,
       COUNT(*)::TEXT AS visits
     FROM site_visits
     WHERE ${whereSql}
     GROUP BY traffic_channel
     ORDER BY COUNT(*) DESC`,
    params,
  );

  // 6. AI & Search Bot crawler activity across range
  const botsRes = await query(
    `SELECT
       COALESCE(bot_name, 'AutomatedBot') AS bot_name,
       bot_category,
       COUNT(*)::TEXT AS hits
     FROM site_visits
     WHERE ${rangeWhereSql} AND is_bot = TRUE
     GROUP BY COALESCE(bot_name, 'AutomatedBot'), bot_category
     ORDER BY COUNT(*) DESC
     LIMIT 12`,
    [],
  );

  // 7. Device & browser split
  const devicesRes = await query(
    `SELECT
       device_type,
       browser,
       COUNT(*)::TEXT AS visits
     FROM site_visits
     WHERE ${whereSql}
     GROUP BY device_type, browser
     ORDER BY COUNT(*) DESC
     LIMIT 10`,
    params,
  );

  // 8. Recent IP stream
  const recentRes = await query(
    `SELECT
       id,
       HOST(ip_address) AS ip_address,
       COALESCE(country_code, '??') AS country_code,
       COALESCE(city, 'Unknown') AS city,
       path,
       active_dwell_ms,
       max_scroll_pct,
       traffic_channel,
       device_type,
       browser,
       os,
       is_bot,
       bot_name,
       visit_started_at
     FROM site_visits
     WHERE ${whereSql}
     ORDER BY visit_started_at DESC
     LIMIT 60`,
    params,
  );

  // 9. High-intent interaction & search events
  const eventsRes = await query(
    `SELECT
       event_name,
       COALESCE(event_target, '') AS event_target,
       COUNT(*)::TEXT AS total
     FROM page_events
     WHERE created_at >= NOW() - INTERVAL '30 days'
     GROUP BY event_name, COALESCE(event_target, '')
     ORDER BY COUNT(*) DESC
     LIMIT 12`,
    [],
  );

  // 10. Optional single-IP timeline journey inspection
  let ipJourney = [];
  if (ip && typeof ip === "string" && ip.trim().length <= 64) {
    const journeyRes = await query(
      `SELECT
         id,
         path,
         active_dwell_ms,
         max_scroll_pct,
         traffic_channel,
         referrer_domain,
         device_type,
         browser,
         os,
         visit_started_at
       FROM site_visits
       WHERE HOST(ip_address) = $1
       ORDER BY visit_started_at DESC
       LIMIT 40`,
      [ip.trim()],
    );
    ipJourney = journeyRes.rows.map((r) => ({
      id: r.id,
      path: r.path,
      activeDwellMs: Number(r.active_dwell_ms || 0),
      maxScrollPct: Number(r.max_scroll_pct || 0),
      trafficChannel: r.traffic_channel,
      referrerDomain: r.referrer_domain || "",
      deviceType: r.device_type,
      browser: r.browser,
      os: r.os,
      visitStartedAt: r.visit_started_at,
    }));
  }

  const pageRankings = rankingRes.rows.map(formatPageRanking);
  const byComposite = [...pageRankings].sort(
    (a, b) => b.compositeScore - a.compositeScore || b.views - a.views,
  );

  return {
    range,
    traffic,
    sort,
    overview: formatOverview(overviewRes.rows[0]),
    mostRankedPage: byComposite[0] || null,
    leastRankedPage:
      byComposite.length > 0 ? byComposite[byComposite.length - 1] : null,
    dailySeries: dailyRes.rows.map((r) => ({
      day: r.day,
      totalRequests: Number(r.total_requests || 0),
      humanViews: Number(r.human_views || 0),
      botHits: Number(r.bot_hits || 0),
      uniqueIps: Number(r.unique_ips || 0),
      avgDwellSeconds: Number(Number(r.avg_dwell_sec || 0).toFixed(1)),
    })),
    pageRankings,
    geoBreakdown: geoRes.rows.map((r) => ({
      countryCode: r.country_code,
      city: r.city,
      visits: Number(r.visits || 0),
      uniqueIps: Number(r.unique_ips || 0),
    })),
    trafficChannels: channelsRes.rows.map((r) => ({
      channel: r.channel,
      visits: Number(r.visits || 0),
    })),
    botBreakdown: botsRes.rows.map((r) => ({
      botName: r.bot_name,
      botCategory: r.bot_category,
      hits: Number(r.hits || 0),
    })),
    deviceBreakdown: devicesRes.rows.map((r) => ({
      deviceType: r.device_type,
      browser: r.browser,
      visits: Number(r.visits || 0),
    })),
    recentVisits: recentRes.rows.map((r) => ({
      id: r.id,
      ipAddress: r.ip_address || "Unknown",
      countryCode: r.country_code,
      city: r.city,
      path: r.path,
      activeDwellMs: Number(r.active_dwell_ms || 0),
      maxScrollPct: Number(r.max_scroll_pct || 0),
      trafficChannel: r.traffic_channel,
      deviceType: r.device_type,
      browser: r.browser,
      os: r.os,
      isBot: Boolean(r.is_bot),
      botName: r.bot_name || null,
      visitStartedAt: r.visit_started_at,
    })),
    topEvents: eventsRes.rows.map((r) => ({
      eventName: r.event_name,
      eventTarget: r.event_target,
      total: Number(r.total || 0),
    })),
    ipJourney,
  };
}

/** Query raw filtered visit rows for formula-safe CSV export. */
export async function fetchExportCsv({
  range = "30d",
  traffic = "humans",
  search = "",
} = {}) {
  const { whereSql, params } = buildFilterSql({ range, traffic, search });
  const { rows } = await query(
    `SELECT
       visit_started_at,
       HOST(ip_address) AS ip_address,
       COALESCE(country_code, '') AS country_code,
       COALESCE(city, '') AS city,
       path,
       active_dwell_ms,
       max_scroll_pct,
       traffic_channel,
       device_type,
       browser,
       is_bot,
       COALESCE(bot_name, '') AS bot_name
     FROM site_visits
     WHERE ${whereSql}
     ORDER BY visit_started_at DESC
     LIMIT 2500`,
    params,
  );

  return rowsToCsv(
    [
      { key: "visit_started_at", label: "Timestamp UTC" },
      { key: "ip_address", label: "IP Address" },
      { key: "country_code", label: "Country" },
      { key: "city", label: "City" },
      { key: "path", label: "Page Path" },
      { key: "active_dwell_ms", label: "Active Dwell (ms)" },
      { key: "max_scroll_pct", label: "Max Scroll (%)" },
      { key: "traffic_channel", label: "Channel" },
      { key: "device_type", label: "Device" },
      { key: "browser", label: "Browser" },
      { key: "is_bot", label: "Is Bot" },
      { key: "bot_name", label: "Bot Name" },
    ],
    rows,
  );
}
