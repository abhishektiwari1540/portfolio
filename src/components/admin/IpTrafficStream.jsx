import { Search, X } from "lucide-react";
import {
  countryCodeToFlag,
  formatDwell,
  formatRelativeTime,
  updateCardSpotlight,
} from "./themes";

export function IpTrafficStream({
  recentVisits = [],
  search = "",
  onSearchChange,
  selectedIp = "",
  ipJourney = [],
  onSelectIp,
}) {
  return (
    <section
      onMouseMove={updateCardSpotlight}
      className="glass-panel glass-spotlight rounded-3xl p-6"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-alt text-[10px] uppercase tracking-[0.24em] text-slate-400">
            Live Visitor Ledger
          </p>
          <h2 className="display mt-1 text-lg font-semibold text-white">
            Recorded Visitor IPs, Origin Locations & Dwell Timers
          </h2>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Filter visitor IPs or paths"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter IP, city, path, or bot..."
            className="glass-input w-full rounded-xl py-2 pl-10 pr-4 text-xs"
          />
        </div>
      </div>

      {recentVisits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-400">
          No matching IP records found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 font-mono-alt text-[10px] uppercase tracking-[0.18em] text-slate-400">
                <th className="pb-3 pr-4">Visitor IP</th>
                <th className="pb-3 pr-4">Origin</th>
                <th className="pb-3 pr-4">Page</th>
                <th className="pb-3 pr-4">Dwell</th>
                <th className="pb-3 pr-4">Scroll</th>
                <th className="pb-3 pr-4">Channel</th>
                <th className="pb-3 pr-4">Client</th>
                <th className="pb-3 text-right">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {recentVisits.map((visit) => (
                <tr
                  key={visit.id}
                  onClick={() => onSelectIp(visit.ipAddress)}
                  className="cursor-pointer transition-colors hover:bg-white/[0.04]"
                >
                  <td className="py-3 pr-4 font-mono-alt font-medium text-cyan-200 underline decoration-white/20 underline-offset-4">
                    {visit.ipAddress}
                  </td>
                  <td className="py-3 pr-4 text-slate-200">
                    {countryCodeToFlag(visit.countryCode)} {visit.city},{" "}
                    {visit.countryCode}
                  </td>
                  <td className="py-3 pr-4 font-mono-alt text-white">
                    {visit.path}
                  </td>
                  <td className="py-3 pr-4 font-mono-alt tabular-nums text-emerald-200">
                    {formatDwell(Math.round((visit.activeDwellMs || 0) / 1000))}
                  </td>
                  <td className="py-3 pr-4 font-mono-alt tabular-nums text-slate-300">
                    {visit.maxScrollPct}%
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] text-slate-200">
                      {visit.isBot
                        ? `Bot: ${visit.botName || "Crawler"}`
                        : visit.trafficChannel}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono-alt text-[11px] text-slate-300">
                    {visit.deviceType} · {visit.browser} / {visit.os}
                  </td>
                  <td className="py-3 text-right font-mono-alt text-[11px] text-slate-400">
                    {formatRelativeTime(visit.visitStartedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedIp && (
        <div className="mt-6 rounded-2xl border border-cyan-400/25 bg-black/35 p-5 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="font-mono-alt text-[10px] uppercase tracking-[0.22em] text-cyan-300">
                Single-IP Session Journey
              </p>
              <h3 className="display text-base font-semibold text-white">
                Activity Timeline for {selectedIp}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectIp("")}
              className="rounded-lg border border-white/15 p-1.5 text-slate-300 hover:text-white"
              aria-label="Close IP inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {ipJourney.length === 0 ? (
            <p className="text-xs text-slate-400">
              Loading journey history for {selectedIp}...
            </p>
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              {ipJourney.map((step) => (
                <div
                  key={step.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono-alt font-medium text-white">
                      {step.path}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {step.trafficChannel}
                      {step.referrerDomain
                        ? ` via ${step.referrerDomain}`
                        : ""}{" "}
                      • {formatRelativeTime(step.visitStartedAt)}
                    </p>
                  </div>
                  <div className="text-right font-mono-alt tabular-nums">
                    <p className="text-emerald-300">
                      {formatDwell(Math.round(step.activeDwellMs / 1000))}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Scroll {step.maxScrollPct}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
