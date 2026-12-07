/** Build no-store JSON response with optional extra headers for admin/tracking APIs. */
export function adminJsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      ...extraHeaders,
    },
  });
}

/** Parse request JSON body safely without throwing on malformed payloads. */
export async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Validate same-origin for browser POST mutations when Origin header is present. */
export function isAllowedMutationOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const reqUrl = new URL(request.url);
    const originHost = new URL(origin).host;
    return originHost === reqUrl.host;
  } catch {
    return false;
  }
}
