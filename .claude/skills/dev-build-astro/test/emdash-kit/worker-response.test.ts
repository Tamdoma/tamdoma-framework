import { afterAll, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

type MiniflareInstance = {
  ready: Promise<URL>;
  dispose(): Promise<void>;
};

type ControlServer = {
  port: number;
  stop(closeActiveConnections?: boolean): void;
};

// The scheduled test's control server lives in this test process. The worker
// (running in workerd) reaches it over loopback: the stub handler marks its
// invocation with the ctx shape it was given, then parks on a hanging fetch
// the test releases, exactly like the real handler parks its sweep promise in
// waitUntil. /cdn-cgi/local/scheduled settles only after the event's work settles, so
// the response order against the release proves the awaited chain.
type ScheduledMark = {
  handler: boolean;
  realctx: boolean | null;
  cron: string | null;
  done: boolean;
  reusedScheduledContext: boolean | null;
};
const scheduledLog: ScheduledMark = {
  handler: false,
  realctx: null,
  cron: null,
  done: false,
  reusedScheduledContext: null,
};
let releaseHang: () => void = () => {};
let hangPromise: Promise<void> = Promise.resolve();

// The site's dependencies install into a per-run fresh root: miniflare is
// required through the site's own package.json and the worker bundle
// resolves fixture imports against the installed copy.
//
// process.on('exit') never runs under `bun test` and bun's test runner drops
// a module-scope throw after a top-level await before running hooks, so the
// whole module-top boot region — fixture creation, requires, the control
// server and the first worker boot — sits inside one protective try: a throw
// anywhere in it reaches the catch, which disposes every created resource
// before the module dies. The holder keys are filled the moment each resource
// exists: registration shares the creation line itself, so no throw window
// skips disposal.
async function bootModule(): Promise<{
  siteFx: { fixtureDir: string; dispose(): void };
  SITE: string;
  emdashCsp: string;
  control: ControlServer;
  mf: MiniflareInstance;
  origin: URL;
  bootWorker: (siteDir: string) => Promise<MiniflareInstance>;
}> {
  const created: {
    siteFx?: { fixtureDir: string; dispose(): void };
    control?: ControlServer;
    mf?: MiniflareInstance;
  } = {};
  try {
    const siteFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "site")); created.siteFx = siteFx;
    const SITE: string = siteFx.fixtureDir;

    const requireFromSite = createRequire(path.join(SITE, "package.json"));
    const { Miniflare, convertV4MiniflareOptions } = requireFromSite("miniflare") as {
      Miniflare: new (options: unknown) => MiniflareInstance;
      convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
    };

    // The pinned core's real CSP builder: resolved against the site's own
    // node_modules (emdash@1.0.1) so the expected policy is core's output, not a
    // copy in the test. dist/index.mjs sits at <pkg>/dist, so its parent dir's
    // parent is the package root that ships src/.
    const emdashEntry: string = requireFromSite.resolve("emdash");
    const { buildEmDashCsp } = (await import(
      path.join(path.dirname(emdashEntry), "..", "src", "astro", "middleware", "csp.ts")
    )) as { buildEmDashCsp: (registry?: unknown, storageEndpoint?: string) => string };
    const emdashCsp: string = buildEmDashCsp(undefined, "https://storage.example.test");

    // /hang answers only when the test releases it: the promise the worker
    // parks on is one hanging fetch.
    const control = Bun.serve({
      port: 0,
      fetch(request: Request): Response | Promise<Response> | undefined {
        const url = new URL(request.url);
        if (url.pathname === "/mark") {
          scheduledLog.handler = true;
          scheduledLog.realctx = url.searchParams.get("realctx") === "1";
          scheduledLog.cron = url.searchParams.get("cron");
          return new Response("ok");
        }
        if (url.pathname === "/done") {
          scheduledLog.done = true;
          return new Response("ok");
        }
        if (url.pathname === "/sweep") {
          scheduledLog.reusedScheduledContext = url.searchParams.get("reused") === "true";
          return new Response("ok");
        }
        if (url.pathname === "/hang") {
          hangPromise = new Promise<void>((resolve) => {
            releaseHang = () => resolve();
          });
          return hangPromise.then(() => new Response("released"));
        }
        return new Response("?");
      },
    });
    created.control = control;
    const CONTROL_ORIGIN = `http://127.0.0.1:${control.port}`;

    // Observe the workerd contexts at the entrypoint. An inline call to sweep
    // reuses the scheduled context even when it gives EmDash a collector.
    const WORKER_OBSERVER: string = `
import KitWorker from "./kit-worker.mjs";
export { PluginBridge } from "./kit-worker.mjs";

const scheduledContexts = new WeakSet();
export default class ObservedWorker extends KitWorker {
  async scheduled(controller) {
    scheduledContexts.add(this.ctx);
    await super.scheduled(controller);
  }

  async sweep(cron) {
    const reused = scheduledContexts.has(this.ctx);
    await fetch("${CONTROL_ORIGIN}/sweep?reused=" + reused);
    await super.sweep(cron);
  }
}
`;

    // The adapter stub routes by path so each case gets the upstream response
    // shape the wrapper must replace or keep. createScheduledHandler returns a
    // function-shaped handler like the real one: synchronous, calling
    // ctx.waitUntil once with one promise that marks the invocation at the
    // control server and then parks on a hanging fetch — the real handler's
    // runScheduledTasks shape without a database.
    const ADAPTER_STUB = `const routes = {
      "/": () => new Response("page", {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "X-Frame-Options": "DENY",
          "Cache-Control": "public, max-age=600",
        },
      }),
      "/missing": () => new Response("not found", {
        status: 404,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      }),
      "/_emdash": () => new Response("admin", {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "default-src 'unsafe-inline'",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "ALLOWALL",
        },
      }),
      "/_emdash/admin": () => new Response("admin", {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "${emdashCsp}",
          "X-Content-Type-Options": "nosniff",
        },
      }),
      "/_emdash/api/health": () => new Response("ok", {
        headers: { "Content-Type": "application/json" },
      }),
      "/_emdash/api/media/file/img.png": () => new Response("png", {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=3600",
          "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
        },
      }),
      "/_emdash-other": () => new Response("other", {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "default-src 'boundary'",
        },
      }),
      // static-head-and-urls redirect cases: html pages on paths the slash
      // redirect must and must not touch. Extensions and the reserved prefixes
      // answer HTML on purpose so only the path rule can stop the redirect.
      "/about": () => new Response("<html><body>about</body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      "/style.css": () => new Response("<html><body>css path</body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      "/_emdash/api/ping": () => new Response("<html><body>emdash path</body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      "/_image": () => new Response("<html><body>image path</body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      "/_astro/chunk.js": () => new Response("<html><body>astro path</body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      "/_astro/chunk": () => new Response("<html><body>astro path</body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      "/feed": () => new Response("{}", {
        headers: { "Content-Type": "application/json" },
      }),
    };
    export default { fetch: async (request) => {
      const route = routes[new URL(request.url).pathname];
      return route ? route() : new Response("adapter-stub");
    } };
    export function createScheduledHandler() {
      return (controller, _env, ctx) => {
        ctx.waitUntil((async () => {
          try {
            const realctx = typeof ctx.passThroughOnException === "function" ? "1" : "0";
            await fetch("CONTROL_ORIGIN_PLACEHOLDER/mark?realctx=" + realctx + "&cron=" + encodeURIComponent(controller.cron));
            await fetch("CONTROL_ORIGIN_PLACEHOLDER/hang");
            await fetch("CONTROL_ORIGIN_PLACEHOLDER/done");
          } catch (error) {
            // A cancelled RPC context aborts the hanging fetch; nothing to report.
          }
        })());
      };
    }
    export class PluginBridge {}`;

    // Bundles a site copy's worker.ts with @emdash-cms/cloudflare/worker
    // stubbed: the real matcher, real fixture table, real csp-policy.json,
    // security-headers.json and canonical-host.json stay live.
    // cloudflare:workers stays external for workerd to resolve: the class entry
    // imports WorkerEntrypoint from it and Bun cannot resolve the builtin.
    async function bundleWorker(siteDir: string): Promise<string> {
      const bundle = await Bun.build({
        entrypoints: [path.join(siteDir, "src", "worker.ts")],
        target: "browser",
        format: "esm",
        external: ["cloudflare:workers"],
        plugins: [
          {
            name: "stub-emdash-worker",
            setup(build) {
              build.onResolve({ filter: /^@emdash-cms\/cloudflare\/worker$/ }, () => ({
                path: "adapter-stub",
                namespace: "stub",
              }));
              build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
                contents: ADAPTER_STUB.replaceAll("CONTROL_ORIGIN_PLACEHOLDER", CONTROL_ORIGIN),
              }));
            },
          },
        ],
      });
      if (!bundle.success) {
        throw new Error(`fixture worker bundle failed: ${bundle.logs.join("\n")}`);
      }
      return bundle.outputs[0].text();
    }

    async function bootWorker(siteDir: string): Promise<MiniflareInstance> {
      const script: string = await bundleWorker(siteDir);
      const mf = new Miniflare(
        convertV4MiniflareOptions({
          modules: [
            { type: "ESModule", path: "observed-worker.mjs", contents: WORKER_OBSERVER },
            { type: "ESModule", path: "kit-worker.mjs", contents: script },
          ],
          compatibilityDate: "2026-09-01",
          unsafeTriggerHandlers: true,
        }),
      );
      try {
        await mf.ready;
        return mf;
      } catch (error) {
        await mf.dispose();
        throw error;
      }
    }

    const mf: MiniflareInstance = await bootWorker(SITE); created.mf = mf;
    const origin: URL = await mf.ready;

    return { siteFx, SITE, emdashCsp, control, mf, origin, bootWorker };
  } catch (error) {
    if (created.mf) await created.mf.dispose();
    created.control?.stop(true);
    created.siteFx?.dispose();
    throw error;
  }
}

const { siteFx, SITE, emdashCsp, control, mf, origin, bootWorker } = await bootModule();

// Hostname-dependent fetches cannot go through Miniflare#dispatchFetch in
// this harness: the runner is Bun, whose undici ignores the custom
// dispatcher dispatchFetch relies on to rewrite the origin (the connection
// goes to the URL's real host and fails DNS). The same rewrite happens
// inside workerd when the MF-Original-URL header names the original URL
// (miniflare getUserRequest), so a direct fetch to the server origin with
// that header carries the requested host into the worker. Redirects are
// never followed: every case reads the redirect response itself.
async function dispatch(url: string, serverOrigin: URL = origin): Promise<Response> {
  const target = new URL(new URL(url).pathname + new URL(url).search, serverOrigin);
  return fetch(target, {
    redirect: "manual",
    headers: { "MF-Original-URL": url },
  });
}

// Plain server-origin fetch: the request URL is the runtime origin itself,
// whose 127.0.0.1 host is never the canonical host.
async function direct(url: string): Promise<Response> {
  return fetch(new URL(new URL(url).pathname + new URL(url).search, origin), { redirect: "manual" });
}

const extraBoots: MiniflareInstance[] = [];
// bootWithStaticBuild roots dispose in afterAll after their worker stops: the
// booted worker reads files inside the root, so disposal must follow worker
// disposal.
const scratchRoots: { fixtureDir: string; dispose(): void }[] = [];

afterAll(async (): Promise<void> => {
  for (const boot of extraBoots) await boot.dispose();
  await mf.dispose();
  for (const root of scratchRoots) root.dispose();
  control.stop(true);
  siteFx.dispose();
}, 60_000);

// The compiled header the worker stamps on every response it serves; the
// fixture policy is the write-policy.ts baseline (no integrations).
const cspPolicy = JSON.parse(
  readFileSync(path.join(SITE, "src", "emdash", "csp-policy.json"), "utf8"),
) as { header: string };

const securityHeaders = JSON.parse(
  readFileSync(path.join(SITE, "src", "emdash", "security-headers.json"), "utf8"),
) as Record<string, string>;

const canonicalHost = (
  JSON.parse(readFileSync(path.join(SITE, "src", "emdash", "canonical-host.json"), "utf8")) as {
    host: string;
  }
).host;

const CANONICAL = "https://" + canonicalHost;
const WORKERS_DEV = "https://fixture-site.fixture-subdomain.workers.dev";
const PREVIEW = "https://abcd1234.fixture-site.fixture-subdomain.workers.dev";

// dispatch carries the requested URL's host through to the worker, so
// canonical, workers.dev and version preview hosts all reach the wrapper
// with their own hostname.

test("a table hit returns a 301 with an absolute Location", async () => {
  const res = await direct(new URL("/old.html?utm=x", origin).toString());
  expect(res.status).toBe(301);
  expect(res.headers.get("location")).toBe(`${origin.origin}/?utm=x`);
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

test("a miss falls through to the stubbed adapter", async () => {
  const res = await direct(new URL("/not-in-table", origin).toString());
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("adapter-stub");
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

// Criteria 1+3: on the canonical host a page, redirect, 410 and 404 each
// carry the merged security-headers map (baseline values plus the analytics
// override and addition), the compiled CSP and no X-Robots-Tag. The page's
// upstream X-Frame-Options: DENY is replaced by the map value.
test("canonical-host responses carry the merged security headers", async () => {
  for (const [route, status] of [
    ["/", 200],
    ["/old.html", 301],
    ["/gone", 410],
    ["/missing", 404],
  ] as const) {
    const res = await dispatch(CANONICAL + route);
    expect(res.status, route).toBe(status);
    for (const [name, value] of Object.entries(securityHeaders)) {
      expect(res.headers.get(name), `${route} ${name}`).toBe(value);
    }
    expect(res.headers.get("content-security-policy"), route + " csp").toBe(cspPolicy.header);
    expect(res.headers.get("x-robots-tag"), route + " robots").toBeNull();
  }
});

// Criterion 2: the same responses on a workers.dev host and a version
// preview host additionally carry X-Robots-Tag: noindex.
test("non-canonical hosts carry noindex", async () => {
  for (const base of [WORKERS_DEV, PREVIEW]) {
    for (const route of ["/", "/old.html", "/gone", "/missing"]) {
      const res = await dispatch(base + route);
      expect(res.headers.get("x-robots-tag"), `${base}${route}`).toBe("noindex");
      expect(res.headers.get("x-frame-options"), `${base}${route}`).toBe(
        securityHeaders["X-Frame-Options"],
      );
    }
  }
});

// Criterion 4: /_emdash responses keep EmDash's own header values (nothing
// from the merged map is set or replaced) — including an upstream
// Content-Security-Policy kept byte-identical — and a non-canonical host
// still gets noindex.
test("/_emdash keeps its own CSP and headers, gains noindex", async () => {
  const res = await dispatch(CANONICAL + "/_emdash");
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("admin");
  // The stub's own value differs from the map, so the value observed proves
  // the wrapper did not apply the map on this path.
  expect(res.headers.get("x-frame-options")).toBe("ALLOWALL");
  expect(res.headers.get("permissions-policy")).toBeNull();
  expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  expect(res.headers.get("content-security-policy")).toBe("default-src 'unsafe-inline'");

  const preview = await dispatch(PREVIEW + "/_emdash");
  expect(preview.headers.get("x-robots-tag")).toBe("noindex");
  expect(preview.headers.get("x-frame-options")).toBe("ALLOWALL");
});

// Criteria 1+4 (brief): a CSP the upstream already set on a /_emdash path
// survives the wrapper byte-identical — a media response keeps the sandbox
// policy and an admin response keeps the pinned core's real buildEmDashCsp
// output (imported from the site's node_modules/emdash above).
test("an upstream CSP on /_emdash paths is kept byte-identical", async () => {
  const media = await dispatch(CANONICAL + "/_emdash/api/media/file/img.png");
  expect(media.headers.get("content-security-policy")).toBe(
    "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
  );

  const admin = await dispatch(CANONICAL + "/_emdash/admin");
  expect(admin.headers.get("content-security-policy")).toBe(emdashCsp);
  expect(admin.headers.get("content-security-policy")).toContain("form-action 'self'");
  expect(admin.headers.get("x-content-type-options")).toBe("nosniff");
});

// Criterion 2 (brief): a /_emdash path whose upstream response carries no CSP
// gets the compiled site CSP, as today.
test("a /_emdash response without an upstream CSP gets the site CSP", async () => {
  const res = await dispatch(CANONICAL + "/_emdash/api/health");
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

// Criterion 3 (brief): /_emdash-other is outside the namespace — the wrapper
// replaces even an upstream CSP with the compiled site CSP and applies the
// merged security headers.
test("/_emdash-other is outside the namespace and gets the site CSP", async () => {
  const res = await dispatch(CANONICAL + "/_emdash-other");
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
  for (const [name, value] of Object.entries(securityHeaders)) {
    expect(res.headers.get(name), `/_emdash-other ${name}`).toBe(value);
  }
});

// Criteria 5+6 (worker half): the wrapper leaves headers it does not own
// untouched — media responses keep Cache-Control: public, max-age=3600, a
// 404 keeps Cache-Control: no-store, and Content-Type/Location/Cache-Control
// are unchanged on every wrapped response.
test("headers the wrapper does not own pass through unchanged", async () => {
  const media = await dispatch(CANONICAL + "/_emdash/api/media/file/img.png");
  expect(media.status).toBe(200);
  expect(media.headers.get("cache-control")).toBe("public, max-age=3600");
  expect(media.headers.get("content-type")).toBe("image/png");

  const missing = await dispatch(CANONICAL + "/missing");
  expect(missing.headers.get("cache-control")).toBe("no-store");

  const page = await dispatch(CANONICAL + "/");
  expect(page.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(page.headers.get("cache-control")).toBe("public, max-age=600");

  const redirect = await dispatch(CANONICAL + "/old.html");
  expect(redirect.status).toBe(301);
  expect(redirect.headers.get("location")).toBe(CANONICAL + "/");
});

// Ordering guarantee (design Q1): a security-headers map carrying reserved
// names can never undo the compiled CSP or the preview noindex, because the
// wrapper sets those after the map. One case on a scratch site copy keeps
// x-robots-tag out of the shared fixture (e2e reads the committed map).
test("reserved names in the map cannot undo CSP or noindex", async () => {
  const scratchFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(
    path.join(import.meta.dir, "site"),
    { installs: [] },
  );
  const scratch: string = scratchFx.fixtureDir;
  let scratchMf: MiniflareInstance | null = null;
  try {
    writeFileSync(
      path.join(scratch, "src", "emdash", "security-headers.json"),
      JSON.stringify({
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "default-src 'none'",
        "X-Robots-Tag": "index,follow",
      }) + "\n",
    );
    scratchMf = await bootWorker(scratch);
    extraBoots.push(scratchMf);
    const res = await dispatch(PREVIEW + "/", await scratchMf.ready);
    expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
  } finally {
    scratchFx.dispose();
  }
});

// Criterion 1 (brief): a scheduled event on the kit Worker reaches `sweep` on
// the default entrypoint through `ctx.exports.default`, the sweep runs
// EmDash's scheduled handler, and the event settles only after every promise
// the handler passed to waitUntil has settled.
//
// Observations, all inside pinned workerd:
// 1. sweep ran with a workerd context distinct from the scheduled event's
//    context. The stub handler received its waitUntil collector, which lacks
//    the real ExecutionContext's passThroughOnException method;
// 2. the cron expression the trigger carried reached the handler unchanged
//    (sweep's synthetic controller, fed controller.cron);
// 3. the /cdn-cgi/local/scheduled response (which workerd settles with the
//    event) does not arrive while the handler's waitUntil promise is still
//    pending: the scheduled promise is sampled while the hanging fetch is
//    held, then released and must settle ok with the /done mark present.

// static-head-and-urls criterion 1 (worker half): a fixture site whose
// src/emdash/static-build.json carries trailing_slash "always" turns a
// GET/HEAD 200 HTML answer on a slashless page path into a 307 with a
// relative Location at the slash form, query kept — never under /_emdash,
// /_image, /_astro or a path with a file extension, never for a non-200
// answer, and never for a slashless path on a never-slash site.
async function bootWithStaticBuild(trailingSlash: string): Promise<MiniflareInstance> {
  const scratchFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(
    path.join(import.meta.dir, "site"),
    { installs: [] },
  );
  const scratch: string = scratchFx.fixtureDir;
  try {
    writeFileSync(
      path.join(scratch, "src", "emdash", "static-build.json"),
      JSON.stringify({ version: 1, trailing_slash: trailingSlash, title_form: "suffixed" }) + "\n",
    );
    const booted = await bootWorker(scratch);
    extraBoots.push(booted);
    scratchRoots.push(scratchFx);
    return booted;
  } catch (error) {
    // A throw between the create and the list push cannot wait for afterAll:
    // the root was never registered, so dispose it inline.
    scratchFx.dispose();
    throw error;
  }
}

test("an always-slash site redirects a slashless 200 html page path to the slash form", async () => {
  const booted = await bootWithStaticBuild("always");
  const res = await dispatch(CANONICAL + "/about?utm=x", await booted.ready);
  expect(res.status).toBe(307);
  expect(res.headers.get("location")).toBe("/about/?utm=x");
  expect(res.headers.get("cache-control") ?? "").not.toContain("max-age");
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

test("the slash redirect skips HEAD exceptions, excluded prefixes, extensions, non-html and non-200", async () => {
  const booted = await bootWithStaticBuild("always");
  const serverOrigin = await booted.ready;
  // Already-slashed: no redirect loop.
  const slashed = await dispatch(CANONICAL + "/about/", serverOrigin);
  expect(slashed.status).toBe(200);
  // HEAD on a slashless html path redirects the same way GET does.
  const headRes = await fetch(new URL("/about", serverOrigin), {
    method: "HEAD",
    redirect: "manual",
    headers: { "MF-Original-URL": CANONICAL + "/about" },
  });
  expect(headRes.status).toBe(307);
  expect(headRes.headers.get("location")).toBe("/about/");
  // POST never redirects.
  const post = await fetch(new URL("/about", serverOrigin), {
    method: "POST",
    redirect: "manual",
    headers: { "MF-Original-URL": CANONICAL + "/about" },
  });
  expect(post.status).toBe(200);
  // Excluded prefixes even when the answer is HTML.
  for (const excluded of ["/_emdash/api/ping", "/_image", "/_astro/chunk.js", "/_astro/chunk"]) {
    const res = await dispatch(CANONICAL + excluded, serverOrigin);
    expect(res.status, excluded).toBe(200);
  }
  // A path carrying a file extension never redirects.
  const css = await dispatch(CANONICAL + "/style.css", serverOrigin);
  expect(css.status).toBe(200);
  // A non-200 answer passes through: /missing is a 404 html answer.
  const missing = await dispatch(CANONICAL + "/missing", serverOrigin);
  expect(missing.status).toBe(404);
  expect(missing.headers.get("location")).toBeNull();
  // A non-html 200 passes through unchanged.
  for (const route of ["/_emdash/api/health", "/feed"]) {
    const res = await dispatch(CANONICAL + route, serverOrigin);
    expect(res.status, route).toBe(200);
    expect(res.headers.get("location"), route).toBeNull();
  }
});

test("a never-slash static build never redirects a slashless path", async () => {
  const booted = await bootWithStaticBuild("never");
  const res = await dispatch(CANONICAL + "/about", await booted.ready);
  expect(res.status).toBe(200);
  expect(res.headers.get("location")).toBeNull();
});

test("a scheduled event sweeps through the default entrypoint and settles after waitUntil", async () => {
  const scheduledUrl = new URL(
    "/cdn-cgi/local/scheduled?cron=" + encodeURIComponent("*/15 * * * *"),
    origin,
  );
  let eventSettled = false;
  // The rejection is observed in the await below; attach a handler now so a
  // failing assertion cannot leave the rejection unhandled at teardown.
  const event = fetch(scheduledUrl).then((response) => {
    eventSettled = true;
    return response;
  }, (error: unknown) => {
    eventSettled = true;
    throw error;
  });
  event.catch(() => {});
  const deadline = Date.now() + 15_000;
  while (!scheduledLog.handler && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  try {
    expect(scheduledLog.handler, "the scheduled handler ran").toBe(true);
    expect(scheduledLog.realctx, "the handler received sweep's collector, not the real event ctx").toBe(false);
    expect(scheduledLog.reusedScheduledContext, "sweep uses a separate workerd RPC context").toBe(false);
    expect(scheduledLog.cron, "the trigger cron reached the handler unchanged").toBe("*/15 * * * *");
    // Give a wrongly-unawaited event time to settle before judging.
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(scheduledLog.done, "the waitUntil promise is still parked").toBe(false);
    expect(eventSettled, "the scheduled event cannot settle before the waitUntil promise").toBe(false);
    releaseHang();
    const response = await Promise.race([
      event,
      new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error("scheduled event never settled")), 15_000)),
    ]);
    expect(response.status).toBe(200);
    expect(eventSettled).toBe(true);
    const doneDeadline = Date.now() + 10_000;
    while (!scheduledLog.done && Date.now() < doneDeadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(scheduledLog.done, "the handler completed after the release").toBe(true);
  } finally {
    // A failed assertion must not leave the hanging fetch parked: the
    // release lets workerd settle every outstanding promise before dispose.
    releaseHang();
  }
}, 60_000);
