const SESSION_KEY = "at_visit_session_id";
let activeVisitState = { visitId: null, path: "/" };

function createFallbackUuid() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Check whether browser path should be tracked (never tracks /admin or /api). */
export function isClientTrackablePath(pathname) {
  const clean = String(pathname || "/").toLowerCase();
  return (
    !clean.startsWith("/admin") &&
    !clean.startsWith("/api") &&
    !clean.startsWith("/_vercel")
  );
}

/** Retrieve or create an anonymous per-tab session UUID in sessionStorage. */
export function getOrCreateSessionId() {
  if (typeof window === "undefined") return createFallbackUuid();
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created = createFallbackUuid();
    window.sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return createFallbackUuid();
  }
}

export function setCurrentVisitState(next) {
  activeVisitState = { ...activeVisitState, ...next };
}

export function getCurrentVisitState() {
  return activeVisitState;
}

/** Send telemetry payload via sendBeacon (preferred on unload) or keepalive fetch. */
export function sendTelemetryPayload(payload, { preferBeacon = false } = {}) {
  if (typeof window === "undefined") return Promise.resolve(null);
  const bodyStr = JSON.stringify(payload);

  if (
    preferBeacon &&
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function"
  ) {
    try {
      const blob = new Blob([bodyStr], { type: "application/json" });
      if (navigator.sendBeacon("/api/track", blob)) {
        return Promise.resolve({ beaconed: true });
      }
    } catch {
      // Fallback to fetch below
    }
  }

  if (typeof fetch !== "function") return Promise.resolve(null);

  return fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: bodyStr,
    keepalive: true,
  })
    .then(async (res) => {
      if (!res || !res.ok || typeof res.json !== "function") return null;
      return res.json();
    })
    .catch(() => null);
}

/** Record lightweight micro-conversion events cleanly without blocking UX. */
export function trackPortfolioEvent(
  eventName,
  eventTarget = "",
  metadata = {},
) {
  if (typeof window === "undefined") return;
  const path = window.location?.pathname || "/";
  if (!isClientTrackablePath(path)) return;

  const sessionId = getOrCreateSessionId();
  const payload = {
    kind: "event",
    sessionId,
    path,
    eventName: String(eventName || "").slice(0, 80),
    eventTarget: String(eventTarget || "").slice(0, 160),
    metadata,
  };
  if (activeVisitState.visitId) {
    payload.visitId = activeVisitState.visitId;
  }
  sendTelemetryPayload(payload);
}
