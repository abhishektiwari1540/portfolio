import { Download, KeyRound, LogOut, RefreshCw } from "lucide-react";
import { GLASS_THEMES } from "./themes";

const RANGE_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "all", label: "All" },
];

const TRAFFIC_OPTIONS = [
  { id: "humans", label: "Humans" },
  { id: "all", label: "All Traffic" },
  { id: "bots", label: "Bots Only" },
];

export function AdminTopBar({
  username,
  liveVisitors = 0,
  range,
  onRangeChange,
  traffic,
  onTrafficChange,
  themeId,
  onThemeChange,
  loading,
  onRefresh,
  onOpenPasswordModal,
  onLogout,
  exportUrl,
}) {
  return (
    <header className="glass-panel sticky top-4 z-30 mb-6 rounded-3xl px-5 py-4 md:px-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
              <span className="font-mono-alt text-[10px] uppercase tracking-[0.26em] text-slate-300">
                Telemetry Command Center • @{username}
              </span>
            </div>
            <h1 className="display mt-1 text-xl font-semibold tracking-tight text-white md:text-2xl">
              Portfolio Intelligence
            </h1>
          </div>

          <div className="ml-1 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="font-mono-alt tabular-nums">{liveVisitors}</span>
            <span>live now</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-white/10 bg-black/25 p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onRangeChange(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  range === opt.id
                    ? "bg-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-white/10 bg-black/25 p-1">
            {TRAFFIC_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTrafficChange(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  traffic === opt.id
                    ? "bg-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1"
            role="group"
            aria-label="Glassmorphism theme switcher"
          >
            {GLASS_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => onThemeChange(theme.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  themeId === theme.id
                    ? "bg-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full bg-gradient-to-tr ${theme.swatch}`}
                />
                <span>{theme.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh analytics"
              className="glass-input inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 hover:text-white"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <a
              href={exportUrl}
              download
              aria-label="Export CSV"
              className="glass-input inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-slate-200 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </a>
            <button
              type="button"
              onClick={onOpenPasswordModal}
              aria-label="Rotate password"
              className="glass-input inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 hover:text-white"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Log out"
              className="glass-input inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-rose-200 hover:border-rose-400/40 hover:text-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
