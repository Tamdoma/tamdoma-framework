/**
 * EmDash middleware (src/middleware.ts in the project).
 *
 * Response-side behavior:
 * 1. Merge the security headers from src/emdash/security-headers.json (the
 *    same map the static pipeline writes to _headers) into every response
 *    that does not already carry them, except EmDash-owned /_emdash/*
 *    responses: the admin SPA needs inline scripts and the API sets its own
 *    baseline headers, so a strict site CSP must not apply there.
 * 2. Media files and resized images get Cache-Control: public,
 *    max-age=3600 (no stale-while-revalidate) when the response
 *    Content-Type starts with image/ and the path is under
 *    /_emdash/api/media/file/ or /_image.
 * 3. Not-found responses bypass route caching so a draft URL can serve its
 *    published page immediately. Successful public pages retain caching.
 */

import { defineMiddleware } from "astro:middleware";

import securityHeaders from "./emdash/security-headers.json";

const MEDIA_PATH_PREFIXES = ["/_emdash/api/media/file/", "/_image"] as const;
const MEDIA_CACHE_CONTROL = "public, max-age=3600";

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();

  const emdashOwned = context.url.pathname === "/_emdash" || context.url.pathname.startsWith("/_emdash/");
  if (!emdashOwned) {
    for (const [name, value] of Object.entries(securityHeaders)) {
      if (!response.headers.has(name)) {
        response.headers.set(name, value);
      }
    }
  }

  const path = context.url.pathname;
  const contentType = response.headers.get("Content-Type") ?? "";
  const isMedia = MEDIA_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
  if (isMedia && contentType.startsWith("image/")) {
    response.headers.set("Cache-Control", MEDIA_CACHE_CONTROL);
  }

  if (response.status === 404) {
    context.cache.set(false);
    response.headers.set("Cache-Control", "no-store");
  }

  return response;
});
