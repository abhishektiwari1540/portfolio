import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { routeTree } from "./routeTree.gen";
import "./styles.css";

let defaultQueryClient;
let defaultRouter;

/** Create the shared TanStack Query client with portfolio caching defaults. */
export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
      },
    },
  });
}

/** Create the TanStack Router instance bound to the query client context. */
export function createAppRouter({
  queryClient = createAppQueryClient(),
  history,
} = {}) {
  return createRouter({
    routeTree,
    context: { queryClient },
    ...(history ? { history } : {}),
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultPendingMs: 0,
  });
}

function getDefaultQueryClient() {
  if (!defaultQueryClient) {
    defaultQueryClient = createAppQueryClient();
  }
  return defaultQueryClient;
}

function getDefaultRouter(queryClient) {
  if (!defaultRouter) {
    defaultRouter = createAppRouter({ queryClient });
  }
  return defaultRouter;
}

/** Root application wrapper mounting providers, router, Analytics, and Speed Insights. */
export function App({
  router,
  queryClient,
  analyticsProps,
  speedInsightsProps,
} = {}) {
  const activeQueryClient =
    queryClient ??
    router?.options?.context?.queryClient ??
    getDefaultQueryClient();
  const activeRouter = router ?? getDefaultRouter(activeQueryClient);

  return (
    <React.StrictMode>
      <QueryClientProvider client={activeQueryClient}>
        <RouterProvider router={activeRouter} />
        <Analytics {...analyticsProps} />
        <SpeedInsights {...speedInsightsProps} />
      </QueryClientProvider>
    </React.StrictMode>
  );
}

/** Mount the React application into the target DOM root element. */
export function mountApp(rootElement = document.getElementById("root")) {
  if (!rootElement) {
    throw new Error("Root element #root not found in index.html");
  }

  const root = ReactDOM.createRoot(rootElement);
  root.render(<App />);
  return root;
}

if (import.meta.env.MODE !== "test") {
  mountApp();
}
