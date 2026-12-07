import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  getOrCreateSessionId,
  isClientTrackablePath,
  sendTelemetryPayload,
  setCurrentVisitState,
} from "@/lib/trackEvent";

const ENTRY_FLAG_KEY = "at_session_entered";
const HEARTBEAT_MS = 15_000;

function computeScrollPct() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return 0;
  }
  const doc = document.documentElement;
  const totalHeight = Math.max(doc?.scrollHeight || 0, window.innerHeight || 0);
  if (!totalHeight) return 0;
  const bottom = (window.scrollY || 0) + (window.innerHeight || 0);
  return Math.min(100, Math.max(0, Math.round((bottom / totalHeight) * 100)));
}

/** Track page visits, active visible dwell time, and scroll depth cleanly across routes. */
export function VisitorTracker() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (typeof window === "undefined" || !isClientTrackablePath(pathname)) {
      setCurrentVisitState({ visitId: null, path: pathname });
      return undefined;
    }

    let cancelled = false;
    let visitId = null;
    const sessionId = getOrCreateSessionId();
    const visitStartWall = Date.now();
    let activeMs = 0;
    let visibleSince =
      document.visibilityState === "visible" ? Date.now() : null;
    let maxScrollPct = computeScrollPct();
    let lastSentActiveMs = -1;
    let lastSentScroll = -1;

    let isEntry = false;
    try {
      if (!window.sessionStorage.getItem(ENTRY_FLAG_KEY)) {
        isEntry = true;
        window.sessionStorage.setItem(ENTRY_FLAG_KEY, "1");
      }
    } catch {
      isEntry = false;
    }

    const getSnapshot = () => {
      const now = Date.now();
      const currentVisibleChunk = visibleSince
        ? Math.max(0, now - visibleSince)
        : 0;
      const computedActive = activeMs + currentVisibleChunk;
      const computedTotal = Math.max(computedActive, now - visitStartWall);
      return {
        activeDwellMs: computedActive,
        totalDwellMs: computedTotal,
        maxScrollPct,
      };
    };

    const flushHeartbeat = ({
      preferBeacon = false,
      isExit = false,
      force = false,
    } = {}) => {
      if (!visitId) return;
      const snap = getSnapshot();
      const unchanged =
        !force &&
        !isExit &&
        snap.activeDwellMs === lastSentActiveMs &&
        snap.maxScrollPct === lastSentScroll;
      if (unchanged) return;

      lastSentActiveMs = snap.activeDwellMs;
      lastSentScroll = snap.maxScrollPct;

      sendTelemetryPayload(
        {
          kind: "visit_heartbeat",
          visitId,
          activeDwellMs: snap.activeDwellMs,
          totalDwellMs: snap.totalDwellMs,
          maxScrollPct: snap.maxScrollPct,
          isExit,
        },
        { preferBeacon },
      );
    };

    const searchParams = new URLSearchParams(window.location.search);
    sendTelemetryPayload({
      kind: "visit_start",
      sessionId,
      path: pathname,
      pageTitle: (document.title || "").slice(0, 240),
      referrer: (document.referrer || "").slice(0, 900),
      utmSource: (searchParams.get("utm_source") || "").slice(0, 120),
      utmMedium: (searchParams.get("utm_medium") || "").slice(0, 120),
      utmCampaign: (searchParams.get("utm_campaign") || "").slice(0, 120),
      viewportWidth: window.innerWidth || undefined,
      viewportHeight: window.innerHeight || undefined,
      language: (navigator.language || "").slice(0, 32),
      themePreference: document.documentElement.classList.contains("light")
        ? "light"
        : "dark",
      isEntry,
    }).then((res) => {
      if (!cancelled && res?.visitId) {
        visitId = res.visitId;
        setCurrentVisitState({ visitId, path: pathname });
      }
    });

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        if (visibleSince) {
          activeMs += Math.max(0, Date.now() - visibleSince);
          visibleSince = null;
        }
        flushHeartbeat({ preferBeacon: true, force: true });
      } else {
        visibleSince = Date.now();
      }
    };

    const onScroll = () => {
      const next = computeScrollPct();
      if (next > maxScrollPct) {
        maxScrollPct = next;
      }
    };

    const onPageHide = () => {
      if (visibleSince) {
        activeMs += Math.max(0, Date.now() - visibleSince);
        visibleSince = null;
      }
      flushHeartbeat({ preferBeacon: true, isExit: true, force: true });
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        flushHeartbeat();
      }
    }, HEARTBEAT_MS);

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
      if (visibleSince) {
        activeMs += Math.max(0, Date.now() - visibleSince);
        visibleSince = null;
      }
      flushHeartbeat({ preferBeacon: true, force: true });
      setCurrentVisitState({ visitId: null, path: pathname });
    };
  }, [pathname]);

  return null;
}
