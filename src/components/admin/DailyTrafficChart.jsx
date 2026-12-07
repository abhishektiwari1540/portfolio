import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GLASS_THEMES, formatDwell, updateCardSpotlight } from "./themes";

function GlassChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="glass-panel rounded-2xl px-4 py-3 text-xs shadow-2xl">
      <p className="font-mono-alt mb-1.5 text-[11px] font-semibold text-white">
        {label}
      </p>
      <div className="space-y-1 font-mono-alt text-[11px] tabular-nums">
        <p className="text-cyan-300">Human Views: {row?.humanViews ?? 0}</p>
        <p className="text-violet-300">Bot Crawls: {row?.botHits ?? 0}</p>
        <p className="text-slate-300">Unique IPs: {row?.uniqueIps ?? 0}</p>
        <p className="text-emerald-300">
          Avg Dwell: {formatDwell(row?.avgDwellSeconds ?? 0)}
        </p>
      </div>
    </div>
  );
}

export function DailyTrafficChart({ dailySeries = [], themeId = "obsidian" }) {
  const palette = GLASS_THEMES.find((t) => t.id === themeId) || GLASS_THEMES[0];

  return (
    <div
      onMouseMove={updateCardSpotlight}
      className="glass-panel glass-spotlight rounded-3xl p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-alt text-[10px] uppercase tracking-[0.24em] text-slate-400">
            Daily Request Volume
          </p>
          <h2 className="display mt-1 text-lg font-semibold text-white">
            Daily Traffic, Unique IPs & Crawler Activity
          </h2>
        </div>

        <div className="flex items-center gap-4 font-mono-alt text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: palette.primary }}
            />
            Humans
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: palette.secondary }}
            />
            Bots
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: palette.tertiary }}
            />
            Unique IPs
          </span>
        </div>
      </div>

      {dailySeries.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-white/10 text-xs text-slate-400">
          No visits recorded yet for this time range.
        </div>
      ) : (
        <div className="h-72 w-full min-w-[260px]">
          <ResponsiveContainer width="100%" height={288} minWidth={240}>
            <AreaChart
              data={dailySeries}
              margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="glassHumanGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={palette.primary}
                    stopOpacity={0.45}
                  />
                  <stop
                    offset="95%"
                    stopColor={palette.primary}
                    stopOpacity={0.0}
                  />
                </linearGradient>
                <linearGradient id="glassBotGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={palette.secondary}
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="95%"
                    stopColor={palette.secondary}
                    stopOpacity={0.0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="day"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<GlassChartTooltip />} />
              <Area
                type="monotone"
                dataKey="humanViews"
                stroke={palette.primary}
                strokeWidth={2.2}
                fillOpacity={1}
                fill="url(#glassHumanGrad)"
              />
              <Area
                type="monotone"
                dataKey="botHits"
                stroke={palette.secondary}
                strokeWidth={1.8}
                fillOpacity={1}
                fill="url(#glassBotGrad)"
              />
              <Area
                type="monotone"
                dataKey="uniqueIps"
                stroke={palette.tertiary}
                strokeWidth={1.5}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
