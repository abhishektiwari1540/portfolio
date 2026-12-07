import { Bot, Compass, Laptop, Sparkles } from "lucide-react";
import { countryCodeToFlag, updateCardSpotlight } from "./themes";

export function GeoAndOriginPanel({
  geoBreakdown = [],
  trafficChannels = [],
  botBreakdown = [],
  deviceBreakdown = [],
  topEvents = [],
}) {
  const maxGeoVisits = Math.max(1, ...geoBreakdown.map((g) => g.visits));
  const totalChannelVisits = Math.max(
    1,
    trafficChannels.reduce((acc, c) => acc + c.visits, 0),
  );

  return (
    <section className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-4">
      <div
        onMouseMove={updateCardSpotlight}
        className="glass-panel glass-spotlight rounded-3xl p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-slate-400">
              Geographic Origin
            </p>
            <h3 className="display mt-0.5 text-base font-semibold text-white">
              Countries & Cities
            </h3>
          </div>
          <Compass className="h-4 w-4 text-cyan-300" />
        </div>
        <div className="space-y-3">
          {geoBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400">No geo locations yet.</p>
          ) : (
            geoBreakdown.slice(0, 6).map((geo, idx) => (
              <div key={`${geo.countryCode}-${geo.city}-${idx}`}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="truncate text-slate-200">
                    {countryCodeToFlag(geo.countryCode)} {geo.city},{" "}
                    {geo.countryCode}
                  </span>
                  <span className="font-mono-alt tabular-nums text-slate-300">
                    {geo.visits} ({geo.uniqueIps} IP)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.round((geo.visits / maxGeoVisits) * 100)}%`,
                      background:
                        "linear-gradient(90deg, var(--glass-primary), var(--glass-secondary))",
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div
        onMouseMove={updateCardSpotlight}
        className="glass-panel glass-spotlight rounded-3xl p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-slate-400">
              Acquisition
            </p>
            <h3 className="display mt-0.5 text-base font-semibold text-white">
              Where Requests Came From
            </h3>
          </div>
          <Sparkles className="h-4 w-4 text-violet-300" />
        </div>
        <div className="space-y-3">
          {trafficChannels.length === 0 ? (
            <p className="text-xs text-slate-400">No referrer signals yet.</p>
          ) : (
            trafficChannels.map((ch) => {
              const pct = Math.round((ch.visits / totalChannelVisits) * 100);
              return (
                <div key={ch.channel}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-slate-200">{ch.channel}</span>
                    <span className="font-mono-alt tabular-nums text-slate-300">
                      {ch.visits} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: "var(--glass-secondary)",
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div
        onMouseMove={updateCardSpotlight}
        className="glass-panel glass-spotlight rounded-3xl p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-slate-400">
              AI & Search Crawlers
            </p>
            <h3 className="display mt-0.5 text-base font-semibold text-white">
              Bot Radar
            </h3>
          </div>
          <Bot className="h-4 w-4 text-emerald-300" />
        </div>
        <div className="space-y-2.5">
          {botBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400">
              No bot crawls captured yet.
            </p>
          ) : (
            botBreakdown.slice(0, 6).map((bot) => (
              <div
                key={bot.botName}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-mono-alt font-medium text-white">
                    {bot.botName}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    {bot.botCategory.replace("_", " ")}
                  </p>
                </div>
                <span className="font-mono-alt rounded-lg bg-white/10 px-2 py-0.5 tabular-nums text-emerald-200">
                  {bot.hits}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div
        onMouseMove={updateCardSpotlight}
        className="glass-panel glass-spotlight rounded-3xl p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-slate-400">
              Stack & Micro-Events
            </p>
            <h3 className="display mt-0.5 text-base font-semibold text-white">
              Devices & Interactions
            </h3>
          </div>
          <Laptop className="h-4 w-4 text-rose-300" />
        </div>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {deviceBreakdown.slice(0, 5).map((d, idx) => (
            <span
              key={`${d.deviceType}-${d.browser}-${idx}`}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono-alt text-[11px] text-slate-200"
            >
              {d.deviceType}/{d.browser} · {d.visits}
            </span>
          ))}
        </div>

        <p className="font-mono-alt mb-2 text-[10px] uppercase tracking-[0.2em] text-slate-400">
          Top User Actions
        </p>
        <div className="space-y-1.5">
          {topEvents.length === 0 ? (
            <p className="text-xs text-slate-400">No interaction events yet.</p>
          ) : (
            topEvents.slice(0, 4).map((ev, idx) => (
              <div
                key={`${ev.eventName}-${ev.eventTarget}-${idx}`}
                className="flex items-center justify-between text-xs"
              >
                <span className="truncate text-slate-200">
                  {ev.eventName}{" "}
                  {ev.eventTarget ? (
                    <span className="text-slate-400">({ev.eventTarget})</span>
                  ) : null}
                </span>
                <span className="font-mono-alt tabular-nums text-cyan-200">
                  {ev.total}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
