// Clean-URL JSON API in front of the static files on GitHub Pages.
//   GET /api/me                 -> <ORIGIN>/api/me.json
//   GET /api/skills?group=data  -> <ORIGIN>/api/skills/data.json
//   GET / or /api               -> <ORIGIN>/api/index.json
// Responses are real application/json with CORS, so Postman, curl and browsers all work.
// Each IP address may make RATE_LIMIT requests per RATE_PERIOD seconds (see [[ratelimits]] in wrangler.toml);
// past that it gets 429 with Retry-After. Cloudflare counts per location, so the limit is approximate.

const DEFAULT_ORIGIN = "https://madhuresh335.github.io";
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "*",
};

export const RATE_LIMIT = 60;
export const RATE_PERIOD = 60; // seconds; Cloudflare allows 10 or 60

const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body, null, 2) + "\n", {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS, ...extra },
  });

// Map a clean path to the static file behind it. Returns null when the path is not an API path.
export function resolve(url) {
  let path = url.pathname.replace(/\/+$/, "").replace(/\.json$/, "") || "/";
  if (path === "/" || path === "/api") return "/api/index.json";
  if (!path.startsWith("/api/")) return null;
  const parts = path.slice(5).split("/");
  if (!parts.every((p) => /^[a-z0-9-]+$/.test(p))) return null; // no traversal or odd characters
  const group = url.searchParams.get("group");
  if (parts.length === 1 && parts[0] === "skills" && group && group !== "all") {
    if (!/^[a-z0-9-]+$/.test(group)) return null;
    return `/api/skills/${group}.json`;
  }
  return `/api/${parts.join("/")}.json`;
}

export default {
  async fetch(request, env = {}, ctx) {
    const method = request.method;
    if (method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (method !== "GET" && method !== "HEAD")
      return json(405, { error: "method_not_allowed", message: "This API is read-only. Use GET." }, { allow: "GET, HEAD, OPTIONS" });

    // Rate limit per caller. Without the binding (local tests) or if the limiter errors, let the request through.
    if (env.LIMITER) {
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      let allowed = true;
      try {
        ({ success: allowed } = await env.LIMITER.limit({ key: ip }));
      } catch {}
      if (!allowed)
        return json(
          429,
          {
            error: "too_many_requests",
            message: `Limit is ${RATE_LIMIT} requests per ${RATE_PERIOD} seconds per IP address. Try again in a minute.`,
          },
          { "retry-after": String(RATE_PERIOD), "cache-control": "no-store" }
        );
    }

    const url = new URL(request.url);
    const file = resolve(url);
    if (!file) return json(404, { error: "not_found", message: "Try GET /api for the list of endpoints." });

    const origin = (env.ORIGIN || DEFAULT_ORIGIN).replace(/\/$/, "");
    let upstream;
    try {
      upstream = await fetch(origin + file, { cf: { cacheTtl: 300, cacheEverything: true } });
    } catch {
      return json(502, { error: "upstream_unreachable", message: "Could not reach the profile data. Try again shortly." });
    }
    if (upstream.status === 404) return json(404, { error: "not_found", message: `No endpoint at ${url.pathname}. Try GET /api for the list.` });
    if (!upstream.ok) return json(502, { error: "upstream_error", status: upstream.status });

    const body = method === "HEAD" ? null : await upstream.text();
    return new Response(body, {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=300",
        "x-source": origin + file,
        ...CORS,
      },
    });
  },
};
