import React from "react";
import { renderToString } from "react-dom/server";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { routeTree } from "./routeTree.gen";

/** Server-side render a portfolio route path into static HTML for pre-rendering. */
export async function renderRoute(urlPath) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { staleTime: 60_000, refetchOnWindowFocus: false },
    },
  });
  const history = createMemoryHistory({ initialEntries: [urlPath] });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history,
  });

  await router.load();

  return renderToString(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}
