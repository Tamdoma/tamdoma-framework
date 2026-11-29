/**
 * Cloudflare Worker entry (src/worker.ts in the project).
 *
 * The default export is a WorkerEntrypoint class: at the pinned
 * @emdash-cms/cloudflare@1.0.1 its worker default carries only fetch
 * (the Astro adapter's server entry) besides the scheduled handler, so the
 * class serves fetch and scheduled and nothing else is lost. PluginBridge
 * is re-exported so the sandbox binding resolves against this entry module.
 *
 * fetch checks the kit redirect table first: file-like sources and
 * off-site targets are not served by EmDash redirects. Everything else
 * falls through to the EmDash (Astro) handler. Every response carries the
 * merged security headers from security-headers.json (outside /_emdash),
 * the compiled CSP from csp-policy.json (csp-contribution-compiler plan
 * D8) — kept as an upstream CSP on /_emdash paths where core already set
 * one, set only when the response has none — and X-Robots-Tag: noindex
 * when the request host is not the canonical host.
 *
 * A cron scheduled invocation runs without cache involvement, so a purge
 * there clears nothing; the sweep must run as an RPC method on the default
 * entrypoint, whose purge reaches cached pages. scheduled awaits
 * ctx.exports.default.sweep(cron); sweep runs EmDash's own
 * createScheduledHandler() unchanged, feeding it a waitUntil that collects
 * its promises and returning after they settle, so the awaited event ends
 * only when the sweep's work has. No props are passed.
 */

import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";
import { WorkerEntrypoint } from "cloudflare:workers";
import emdashHandler, {
  createScheduledHandler,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

import {
  matchWorkerRedirect,
  slashRedirectLocation,
  type WorkerRedirectTable,
} from "./emdash/worker-redirects";
// JSON module types widen status to number; the file is written by
// conversion and always matches the contract shape.
import redirectTableJson from "./emdash/worker-redirects.json";
// The build record write-profile.ts writes beside this file before the
// build; it always matches the contract shape ({ version, trailing_slash,
// title_form }) and only trailing_slash is read here.
import staticBuildJson from "./emdash/static-build.json";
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

export default class KitWorker extends WorkerEntrypoint {
  async fetch(request: Request): Promise<Response> {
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
    const answer = await emdashFetch(request, this.env, this.ctx);
    const url = new URL(request.url);
    const location = slashRedirectLocation(
      url,
      request.method,
      answer.status,
      answer.headers.get("Content-Type"),
      (staticBuildJson as { trailing_slash: string }).trailing_slash,
    );
    // The 307 is built fresh (never Response.redirect, whose headers are
    // immutable) so the answer's Cache-Control is not copied: page cache
    // headers must not pin a redirect. wrapResponse still stamps the
    // security headers, CSP and noindex.
    if (location !== null) {
      return wrapResponse(new Response(null, { status: 307, headers: { Location: location } }), request);
    }
    return wrapResponse(answer, request);
  }

  async scheduled(controller: ScheduledController): Promise<void> {
    // Cloudflare.Exports resolves to the empty default without generated
    // GlobalProps (wrangler types is not generated at conversion time), so
    // the loopback of this same default entrypoint is typed here; Fetcher
    // exposes the class's public methods through RPC.
    await (this.ctx.exports as unknown as { default: Fetcher<KitWorker> }).default.sweep(controller.cron);
  }

  async sweep(cron: string): Promise<void> {
    const handler = createScheduledHandler();
    const promises: Promise<unknown>[] = [];
    // createScheduledHandler's handler is synchronous and calls waitUntil
    // once before it returns, so the array is complete when the call ends;
    // settling them all is the lifetime the RPC caller (scheduled) awaits.
    const collecting: Pick<ExecutionContext, "waitUntil"> = {
      waitUntil(promise: Promise<unknown>): void {
        promises.push(promise);
      },
    };
    handler(
      { cron, scheduledTime: Date.now(), noRetry: () => {} },
      this.env,
      collecting as ExecutionContext,
    );
    await Promise.allSettled(promises);
  }
}
