const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

/** Wrap a read-only GET handler with consistent CORS, method guards, and JSON headers. */
export function createJsonApiHandler(
  handler,
  { cacheControl = "public, s-maxage=300, stale-while-revalidate=600" } = {},
) {
  return {
    async fetch(request) {
      const method = (request.method || "GET").toUpperCase();

      if (method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: CORS_HEADERS,
        });
      }

      if (method !== "GET" && method !== "HEAD") {
        return new Response(
          JSON.stringify({ error: "Method Not Allowed" }),
          {
            status: 405,
            headers: {
              ...CORS_HEADERS,
              Allow: "GET, HEAD, OPTIONS",
              "Content-Type": "application/json; charset=utf-8",
            },
          },
        );
      }

      try {
        const url = new URL(
          request.url || "https://www.abhishektiwari.online/",
        );
        const result = await handler(request, url);
        const status = result?.status ?? 200;
        const body = result?.body ?? result;

        const headers = {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": result?.cacheControl ?? cacheControl,
        };

        if (method === "HEAD") {
          return new Response(null, { status, headers });
        }

        return new Response(JSON.stringify(body), { status, headers });
      } catch {
        return new Response(
          JSON.stringify({ error: "Internal Server Error" }),
          {
            status: 500,
            headers: {
              ...CORS_HEADERS,
              "Content-Type": "application/json; charset=utf-8",
            },
          },
        );
      }
    },
  };
}
