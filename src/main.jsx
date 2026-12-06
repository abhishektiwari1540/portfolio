import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <SpeedInsights />
    </QueryClientProvider>
  </React.StrictMode>,
);
