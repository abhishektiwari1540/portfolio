import { formatDwell, updateCardSpotlight } from "./themes";

const SORT_OPTIONS = [
  { id: "rank", label: "Composite Rank" },
  { id: "views", label: "Most Visits" },
  { id: "dwell", label: "Time Spent" },
  { id: "unique_ips", label: "Unique IPs" },
];

export function PageRankingTable({
  pageRankings = [],
  sort = "rank",
  onSortChange,
}) {
  const maxRank =
    pageRankings.length > 1 ? pageRankings[pageRankings.length - 1].rank : null;

  return (
    <div
      onMouseMove={updateCardSpotlight}
      className="glass-panel glass-spotlight rounded-3xl p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-alt text-[10px] uppercase tracking-[0.24em] text-slate-400">
            Page Leaderboard (Most Ranked → Least Ranked)
          </p>
          <h2 className="display mt-1 text-lg font-semibold text-white">
            Per-Page Traffic, Dwell Time & Engagement Score
          </h2>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-white/10 bg-black/25 p-1">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSortChange(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                sort === opt.id
                  ? "bg-white/15 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {pageRankings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-400">
          No page rankings recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 font-mono-alt text-[10px] uppercase tracking-[0.18em] text-slate-400">
                <th className="pb-3 pr-3">Rank</th>
                <th className="pb-3 pr-4">Page Path</th>
                <th className="pb-3 pr-4">Requests</th>
                <th className="pb-3 pr-4">Unique IPs</th>
                <th className="pb-3 pr-4">Usual Dwell</th>
                <th className="pb-3 pr-4">Scroll</th>
                <th className="pb-3 pr-4">Bounce</th>
                <th className="pb-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {pageRankings.map((row) => {
                const isTop = row.rank === 1;
                const isLowest = maxRank !== null && row.rank === maxRank;
                return (
                  <tr
                    key={row.path}
                    className="transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="py-3 pr-3 font-mono-alt tabular-nums">
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                          isTop
                            ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                            : isLowest
                              ? "border border-amber-400/35 bg-amber-500/15 text-amber-200"
                              : "bg-white/5 text-slate-300"
                        }`}
                      >
                        #{row.rank}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-mono-alt font-medium text-white">
                        {row.path}
                      </div>
                      <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(4, row.sharePct))}%`,
                            background:
                              "linear-gradient(90deg, var(--glass-primary), var(--glass-secondary))",
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono-alt tabular-nums text-slate-200">
                      {row.views}{" "}
                      <span className="text-slate-400">({row.sharePct}%)</span>
                    </td>
                    <td className="py-3 pr-4 font-mono-alt tabular-nums text-slate-200">
                      {row.uniqueIps}
                    </td>
                    <td className="py-3 pr-4 font-mono-alt tabular-nums text-cyan-200">
                      {formatDwell(row.medianDwellSeconds)}{" "}
                      <span className="text-slate-400">
                        (avg {formatDwell(row.avgDwellSeconds)})
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono-alt tabular-nums text-slate-200">
                      {row.avgScrollPct}%
                    </td>
                    <td className="py-3 pr-4 font-mono-alt tabular-nums text-slate-300">
                      {row.bounceRatePct}%
                    </td>
                    <td className="py-3 text-right font-mono-alt font-semibold tabular-nums text-white">
                      {row.compositeScore}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
