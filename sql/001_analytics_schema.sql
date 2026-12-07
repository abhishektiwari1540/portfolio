CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  password_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  ip_address INET,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  id BIGSERIAL PRIMARY KEY,
  ip_address INET NOT NULL,
  username_tried TEXT,
  succeeded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL,
  visitor_hash TEXT NOT NULL,
  path TEXT NOT NULL,
  page_title TEXT,
  route_group TEXT NOT NULL DEFAULT 'other',
  ip_address INET,
  country_code TEXT,
  country_region TEXT,
  city TEXT,
  timezone TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  active_dwell_ms INTEGER NOT NULL DEFAULT 0 CHECK (active_dwell_ms >= 0),
  total_dwell_ms INTEGER NOT NULL DEFAULT 0 CHECK (total_dwell_ms >= 0),
  max_scroll_pct SMALLINT NOT NULL DEFAULT 0 CHECK (max_scroll_pct >= 0 AND max_scroll_pct <= 100),
  is_entry BOOLEAN NOT NULL DEFAULT FALSE,
  is_exit BOOLEAN NOT NULL DEFAULT FALSE,
  is_bounced BOOLEAN NOT NULL DEFAULT FALSE,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  bot_name TEXT,
  bot_category TEXT NOT NULL DEFAULT 'human',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  browser TEXT NOT NULL DEFAULT 'Unknown',
  os TEXT NOT NULL DEFAULT 'Unknown',
  viewport_width INTEGER,
  viewport_height INTEGER,
  language TEXT,
  theme_preference TEXT,
  referrer_url TEXT,
  referrer_domain TEXT,
  traffic_channel TEXT NOT NULL DEFAULT 'Direct',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  user_agent TEXT,
  visit_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS page_events (
  id BIGSERIAL PRIMARY KEY,
  visit_id UUID REFERENCES site_visits(id) ON DELETE CASCADE,
  session_id UUID NOT NULL,
  path TEXT NOT NULL,
  event_name TEXT NOT NULL,
  event_target TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_visits_started_at
  ON site_visits (visit_started_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_path_started
  ON site_visits (path, visit_started_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_ip_started
  ON site_visits (ip_address, visit_started_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_bot_started
  ON site_visits (is_bot, visit_started_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_session_started
  ON site_visits (session_id, visit_started_at DESC);

CREATE INDEX IF NOT EXISTS idx_page_events_created
  ON page_events (created_at DESC, event_name);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_token_hash
  ON admin_sessions (token_hash);

CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_ip_created
  ON admin_login_attempts (ip_address, created_at DESC);
