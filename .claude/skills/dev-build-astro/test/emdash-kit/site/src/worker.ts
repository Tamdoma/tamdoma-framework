/**
 * Cloudflare Worker entry (src/worker.ts in the project).
 *
 * Composition verified against @emdash-cms/cloudflare@1.0.1 src/worker.ts:
 * the package default is the Astro adapter's ExportedHandler plus its own
 * createScheduledHandler(); PluginBridge is re-exported so the sandbox
 * binding resolves against this entry module.
 *
 * fetch checks the kit redirect table first: file-like sources and
 * off-site targets are not served by EmDash redirects. Everything else
 * falls through to the EmDash (Astro) handler. Every response carries the
 * merged security headers from security-headers.json (outside /_emdash),
 * the compiled CSP from csp-policy.json (csp-contribution-compiler plan
 * D8) — kept as an upstream CSP on /_emdash paths where core already set
 * one, set only when the response has none — and X-Robots-Tag: noindex
 * when the request host is not the canonical host.
 */

import type { ExportedHandler } from "@cloudflare/workers-types";
import emdashHandler, {
  createScheduledHandler,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

import {
  matchWorkerRedirect,
  type WorkerRedirectTable,
} from "./emdash/worker-redirects";
// JSON module types widen status to number; the file is written by
// conversion and always matches the contract shape.
import redirectTableJson from "./emdash/worker-redirects.json";
// The file is written by write-policy.ts before the build and always
// matches the contract shape ({ contributions, contributions_sha256,
// header }); only the compiled header is used here.
import cspPolicyJson from "./emdash/csp-policy.json";
// JSON module types widen the values to string, which is the contract
// shape the file is written in (baseline order then sorted additions).
import securityHeadersJson from "./emdash/security-headers.json";
// The canonical host the static pipeline writes; the file is written by
// conversion and always matches the contract shape ({ host }).
import canonicalHostJson from "./emdash/canonical-host.json";

export { PluginBridge };

const emdashFetch = emdashHandler.fetch;
if (!emdashFetch) {
  throw new Error("worker.ts: @emdash-cms/cloudflare/worker default export has no fetch handler");
}

// Every Worker-generated response carries the merged security headers
// outside /_emdash (the admin SPA needs inline scripts and the API sets its
// own baseline headers), the compiled CSP, and preview noindex. The map is
// applied before the CSP and noindex so a map entry using one of those
// names cannot undo them. Inside /_emdash an upstream CSP survives: core
// sets its own admin and media sandbox policies there, and the site CSP is
// set only on /_emdash responses that carry none. The response is rebuilt
// because Response.redirect() headers are immutable.
function wrapResponse(response: Response, request: Request): Response {
  const wrapped = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
  const url = new URL(request.url);
  const emdashOwned = url.pathname === "/_emdash" || url.pathname.startsWith("/_emdash/");
  if (!emdashOwned) {
    for (const [name, value] of Object.entries(securityHeadersJson as Record<string, string>)) {
      wrapped.headers.set(name, value);
    }
  }
  if (!(emdashOwned && response.headers.has("Content-Security-Policy"))) {
    wrapped.headers.set("Content-Security-Policy", cspPolicyJson.header);
  }
  if (url.hostname !== (canonicalHostJson as { host: string }).host) {
    wrapped.headers.set("X-Robots-Tag", "noindex");
  }
  return wrapped;
}

export default {
  ...emdashHandler,
  async fetch(request, env, ctx) {
    const redirect = matchWorkerRedirect(
      new URL(request.url),
      redirectTableJson as WorkerRedirectTable,
    );
    if (redirect) {
      return wrapResponse(
        redirect.status === 410
          ? new Response(null, { status: 410 })
          : Response.redirect(redirect.destination, redirect.status),
        request,
      );
    }
    return wrapResponse(await emdashFetch(request, env, ctx), request);
  },
  scheduled: createScheduledHandler(),
} satisfies ExportedHandler;
