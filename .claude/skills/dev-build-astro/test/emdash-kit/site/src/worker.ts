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
 * compiled CSP from csp-policy.json (csp-contribution-compiler plan D8).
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

export { PluginBridge };

const emdashFetch = emdashHandler.fetch;
if (!emdashFetch) {
  throw new Error("worker.ts: @emdash-cms/cloudflare/worker default export has no fetch handler");
}

// Every Worker-generated response carries the compiled CSP header. The
// response is rebuilt because Response.redirect() headers are immutable.
function withCsp(response: Response): Response {
  const wrapped = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
  wrapped.headers.set("Content-Security-Policy", cspPolicyJson.header);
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
      return withCsp(
        redirect.status === 410
          ? new Response(null, { status: 410 })
          : Response.redirect(redirect.destination, redirect.status),
      );
    }
    return withCsp(await emdashFetch(request, env, ctx));
  },
  scheduled: createScheduledHandler(),
} satisfies ExportedHandler;
