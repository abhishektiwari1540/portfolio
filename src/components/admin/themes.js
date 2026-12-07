export const GLASS_THEMES = [
  {
    id: "obsidian",
    label: "Obsidian Aurora",
    primary: "#22d3ee",
    secondary: "#a78bfa",
    tertiary: "#f472b6",
    swatch: "from-violet-500 to-cyan-400",
  },
  {
    id: "emerald",
    label: "Emerald Prism",
    primary: "#10b981",
    secondary: "#f59e0b",
    tertiary: "#2dd4bf",
    swatch: "from-emerald-400 to-amber-400",
  },
  {
    id: "cyber",
    label: "Cyber Frost",
    primary: "#38bdf8",
    secondary: "#fb7185",
    tertiary: "#818cf8",
    swatch: "from-sky-400 to-rose-400",
  },
];

export function formatDwell(secondsInput) {
  const secs = Math.max(0, Math.round(Number(secondsInput) || 0));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return "—";
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function countryCodeToFlag(code) {
  if (!code || code === "Unknown" || code === "??" || code.length !== 2) {
    return "🌐";
  }
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    ...Array.from(upper).map((ch) => 127397 + ch.charCodeAt(0)),
  );
}

export function updateCardSpotlight(event) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}
