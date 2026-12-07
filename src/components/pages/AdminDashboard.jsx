import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import "@/styles/admin-glass.css";
import { AdminAuthVault } from "@/components/admin/AdminAuthVault";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { AdminKpiBento } from "@/components/admin/AdminKpiBento";
import { DailyTrafficChart } from "@/components/admin/DailyTrafficChart";
import { PageRankingTable } from "@/components/admin/PageRankingTable";
import { GeoAndOriginPanel } from "@/components/admin/GeoAndOriginPanel";
import { IpTrafficStream } from "@/components/admin/IpTrafficStream";
import { GLASS_THEMES } from "@/components/admin/themes";

const THEME_STORAGE_KEY = "at_admin_glass_theme";

function loadSavedTheme() {
  if (typeof window === "undefined") return "obsidian";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return GLASS_THEMES.some((t) => t.id === saved) ? saved : "obsidian";
  } catch {
    return "obsidian";
  }
}

export function AdminDashboard() {
  const [themeId, setThemeId] = useState(loadSavedTheme);
  const [sessionState, setSessionState] = useState({
    checking: true,
    authenticated: false,
    username: "abhishek",
    mustChangePassword: false,
  });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [showManualRotation, setShowManualRotation] = useState(false);

  const [range, setRange] = useState("7d");
  const [traffic, setTraffic] = useState("humans");
  const [sort, setSort] = useState("rank");
  const [search, setSearch] = useState("");
  const [selectedIp, setSelectedIp] = useState("");

  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  const handleThemeChange = (nextTheme) => {
    setThemeId(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage error
    }
  };

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", {
        credentials: "same-origin",
      });
      if (!res.ok) {
        setSessionState({
          checking: false,
          authenticated: false,
          username: "abhishek",
          mustChangePassword: false,
        });
        return;
      }
      const data = await res.json();
      setSessionState({
        checking: false,
        authenticated: Boolean(data?.authenticated),
        username: data?.user?.username || "abhishek",
        mustChangePassword: Boolean(data?.user?.mustChangePassword),
      });
    } catch {
      setSessionState({
        checking: false,
        authenticated: false,
        username: "abhishek",
        mustChangePassword: false,
      });
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const loadAnalytics = useCallback(async () => {
    if (!sessionState.authenticated || sessionState.mustChangePassword) {
      return;
    }
    setLoadingAnalytics(true);
    setAnalyticsError("");
    try {
      const qs = new URLSearchParams({
        range,
        traffic,
        sort,
        search,
        ip: selectedIp,
      });
      const res = await fetch(`/api/admin/analytics?${qs.toString()}`, {
        credentials: "same-origin",
      });
      const data = await res.json();
      if (res.status === 401) {
        setSessionState((prev) => ({ ...prev, authenticated: false }));
        return;
      }
      if (res.status === 403 && data?.code === "PASSWORD_CHANGE_REQUIRED") {
        setSessionState((prev) => ({ ...prev, mustChangePassword: true }));
        return;
      }
      if (!res.ok) {
        setAnalyticsError(data?.error || "Failed to load telemetry analytics.");
        return;
      }
      setAnalytics(data);
    } catch {
      setAnalyticsError("Network error while fetching analytics.");
    } finally {
      setLoadingAnalytics(false);
    }
  }, [
    sessionState.authenticated,
    sessionState.mustChangePassword,
    range,
    traffic,
    sort,
    search,
    selectedIp,
  ]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    if (!sessionState.authenticated || sessionState.mustChangePassword) {
      return undefined;
    }
    const timer = window.setInterval(loadAnalytics, 30_000);
    return () => window.clearInterval(timer);
  }, [
    sessionState.authenticated,
    sessionState.mustChangePassword,
    loadAnalytics,
  ]);

  const handleLogin = async ({ username, password }) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || "Authentication failed.");
        return;
      }
      setSessionState({
        checking: false,
        authenticated: true,
        username: data?.user?.username || username,
        mustChangePassword: Boolean(data?.user?.mustChangePassword),
      });
    } catch {
      setAuthError("Unable to reach authentication service.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || "Password update failed.");
        return;
      }
      setSessionState((prev) => ({ ...prev, mustChangePassword: false }));
      setShowManualRotation(false);
    } catch {
      setAuthError("Unable to update password right now.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setAnalytics(null);
      setSessionState({
        checking: false,
        authenticated: false,
        username: "abhishek",
        mustChangePassword: false,
      });
    }
  };

  const exportUrl = `/api/admin/export?${new URLSearchParams({
    range,
    traffic,
    search,
  }).toString()}`;

  return (
    <div
      data-admin-glass="true"
      data-testid="admin-glass-shell"
      data-glass-theme={themeId}
      className="min-h-screen font-sans"
    >
      <div className="admin-aurora-backdrop" aria-hidden="true">
        <div className="admin-aurora-orb admin-aurora-orb-1" />
        <div className="admin-aurora-orb admin-aurora-orb-2" />
        <div className="admin-aurora-orb admin-aurora-orb-3" />
      </div>
      <div className="admin-grid-overlay" aria-hidden="true" />

      {sessionState.checking ? (
        <div className="relative z-10 flex min-h-screen items-center justify-center">
          <div className="glass-panel rounded-3xl px-8 py-6 text-center">
            <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-cyan-300 border-t-transparent" />
            <p className="font-mono-alt text-xs uppercase tracking-[0.24em] text-slate-300">
              Verifying Vault Session...
            </p>
          </div>
        </div>
      ) : !sessionState.authenticated ? (
        <AdminAuthVault
          mode="login"
          usernameDefault={sessionState.username}
          onLogin={handleLogin}
          error={authError}
          busy={authBusy}
        />
      ) : sessionState.mustChangePassword ? (
        <AdminAuthVault
          mode="force-change"
          usernameDefault={sessionState.username}
          onChangePassword={handleChangePassword}
          error={authError}
          busy={authBusy}
        />
      ) : (
        <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6 lg:px-8">
          <AdminTopBar
            username={sessionState.username}
            liveVisitors={analytics?.overview?.liveVisitors || 0}
            range={range}
            onRangeChange={setRange}
            traffic={traffic}
            onTrafficChange={setTraffic}
            themeId={themeId}
            onThemeChange={handleThemeChange}
            loading={loadingAnalytics}
            onRefresh={loadAnalytics}
            onOpenPasswordModal={() => {
              setAuthError("");
              setShowManualRotation(true);
            }}
            onLogout={handleLogout}
            exportUrl={exportUrl}
          />

          {analyticsError && (
            <div
              role="alert"
              className="mb-6 rounded-2xl border border-rose-400/30 bg-rose-500/12 px-5 py-3 text-xs text-rose-100 backdrop-blur-md"
            >
              {analyticsError}
            </div>
          )}

          <AdminKpiBento
            overview={analytics?.overview}
            mostRankedPage={analytics?.mostRankedPage}
            leastRankedPage={analytics?.leastRankedPage}
          />

          <section className="mb-6 grid grid-cols-1 gap-6">
            <DailyTrafficChart
              dailySeries={analytics?.dailySeries || []}
              themeId={themeId}
            />
            <PageRankingTable
              pageRankings={analytics?.pageRankings || []}
              sort={sort}
              onSortChange={setSort}
            />
          </section>

          <GeoAndOriginPanel
            geoBreakdown={analytics?.geoBreakdown || []}
            trafficChannels={analytics?.trafficChannels || []}
            botBreakdown={analytics?.botBreakdown || []}
            deviceBreakdown={analytics?.deviceBreakdown || []}
            topEvents={analytics?.topEvents || []}
          />

          <IpTrafficStream
            recentVisits={analytics?.recentVisits || []}
            search={search}
            onSearchChange={setSearch}
            selectedIp={selectedIp}
            ipJourney={analytics?.ipJourney || []}
            onSelectIp={setSelectedIp}
          />

          {showManualRotation && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
              <div className="relative w-full max-w-md">
                <button
                  type="button"
                  onClick={() => setShowManualRotation(false)}
                  aria-label="Close password rotation modal"
                  className="glass-input absolute right-5 top-5 z-20 rounded-xl p-2 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
                <AdminAuthVault
                  mode="force-change"
                  usernameDefault={sessionState.username}
                  onChangePassword={handleChangePassword}
                  error={authError}
                  busy={authBusy}
                />
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
