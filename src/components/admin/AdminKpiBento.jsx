import { Award, Clock, Globe2, TrendingUp } from "lucide-react";
import { formatDwell, updateCardSpotlight } from "./themes";

export function AdminKpiBento({
  overview = {},
  mostRankedPage = null,
  leastRankedPage = null,
}) {
  const cards = [
    {
      label: "Total Requests",
      value: Number(overview.totalRequests || 0).toLocaleString(),
      sub: `${Number(overview.humanViews || 0).toLocaleString()} human • ${Number(overview.botHits || 0).toLocaleString()} bots`,
      icon: TrendingUp,
      accent: "var(--glass-primary)",
    },
    {
      label: "Unique IPs & Visitors",
      value: Number(overview.uniqueIps || 0).toLocaleString(),
      sub: `${Number(overview.uniqueVisitors || 0).toLocaleString()} daily sessions`,
      icon: Globe2,
      accent: "var(--glass-secondary)",
    },
    {
      label: "Usual Time Spent",
      value: formatDwell(overview.medianDwellSeconds || 0),
      sub: `Mean ${formatDwell(overview.avgDwellSeconds || 0)} • Scroll ${overview.avgScrollPct || 0}%`,
      icon: Clock,
      accent: "var(--glass-tertiary)",
    },
  ];

  return (
    <section className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            onMouseMove={updateCardSpotlight}
            className="glass-panel glass-spotlight rounded-3xl p-5"
          >
            <div className="flex items-start justify-between">
              <span className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-slate-300">
                {card.label}
              </span>
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15"
                style={{
                  background: `color-mix(in srgb, ${card.accent} 18%, transparent)`,
                  color: card.accent,
                }}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="display mt-3 text-3xl font-semibold tabular-nums text-white">
              {card.value}
            </p>
            <p className="mt-1.5 font-mono-alt text-[11px] text-slate-400">
              {card.sub}
            </p>
          </div>
        );
      })}

      <div
        onMouseMove={updateCardSpotlight}
        className="glass-panel glass-spotlight rounded-3xl p-5"
      >
        <div className="flex items-start justify-between">
          <span className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-slate-300">
            Most vs Least Ranked
          </span>
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15"
            style={{
              background:
                "color-mix(in srgb, var(--glass-primary) 18%, transparent)",
              color: "var(--glass-primary)",
            }}
          >
            <Award className="h-4 w-4" />
          </span>
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5">
            <span className="font-mono-alt text-[11px] font-semibold text-emerald-200">
              #1 {mostRankedPage?.path || "—"}
            </span>
            <span className="font-mono-alt text-[11px] tabular-nums text-emerald-300">
              {mostRankedPage ? `${mostRankedPage.views}v` : "0v"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-1.5">
            <span className="font-mono-alt text-[11px] font-semibold text-amber-200">
              #{leastRankedPage?.rank || "—"} {leastRankedPage?.path || "—"}
            </span>
            <span className="font-mono-alt text-[11px] tabular-nums text-amber-300">
              {leastRankedPage ? `${leastRankedPage.views}v` : "0v"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
