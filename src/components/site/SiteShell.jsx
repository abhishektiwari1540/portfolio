import { useCallback, useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Cursor } from "./Cursor";
import { MagicQuillRibbon } from "./MagicQuillRibbon";
import { SmoothScroll } from "./SmoothScroll";
import { Chrome } from "./Chrome";
import { PageTransition } from "./PageTransition";
import { Preloader } from "./Preloader";
import { RouteHoverTransition } from "./RouteHoverTransition";
import { ProjectModalProvider } from "./ProjectModalContext";

export function SiteShell({ children }) {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    setMounted(true);
    if (sessionStorage.getItem("at-intro") === "done" || isAdminRoute) {
      setLoading(false);
    }
  }, [isAdminRoute]);

  useEffect(() => {
    document.body.style.overflow =
      !isAdminRoute && mounted && loading ? "hidden" : "";
  }, [isAdminRoute, mounted, loading]);




  const done = useCallback(() => {
    sessionStorage.setItem("at-intro", "done");
    setLoading(false);
    navigate({ to: "/" });
  }, [navigate]);

  if (isAdminRoute) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <RouteHoverTransition>
      <ProjectModalProvider>
        <div className="grain relative min-h-screen bg-background text-foreground">
          {mounted && <SmoothScroll />}
          {mounted && <Cursor />}
          {mounted && <MagicQuillRibbon />}
          <Chrome />
          <PageTransition />
          {children}
          {mounted && loading && <Preloader onDone={done} />}
        </div>
      </ProjectModalProvider>
    </RouteHoverTransition>
  );
}
