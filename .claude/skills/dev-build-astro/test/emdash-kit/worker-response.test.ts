import { afterAll, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

// The site's dependencies install into a per-run fresh root: miniflare is
// required through the site's own package.json and the worker bundle
// resolves fixture imports against the installed copy.
const siteFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "site"));
const SITE: string = siteFx.fixtureDir;

type MiniflareInstance = {
  ready: Promise<URL>;
  dispose(): Promise<void>;
};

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

// The adapter stub routes by path so each case gets the upstream response
// shape the wrapper must replace or keep.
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
};
export default { fetch: async (request) => {
  const route = routes[new URL(request.url).pathname];
  return route ? route() : new Response("adapter-stub");
} };
export function createScheduledHandler() { return async () => {}; }
export class PluginBridge {}`;

// Bundles a site copy's worker.ts with @emdash-cms/cloudflare/worker
// stubbed: the real matcher, real fixture table, real csp-policy.json,
// security-headers.json and canonical-host.json stay live.
async function bundleWorker(siteDir: string): Promise<string> {
  const bundle = await Bun.build({
    entrypoints: [path.join(siteDir, "src", "worker.ts")],
    target: "browser",
    format: "esm",
    plugins: [
      {
        name: "stub-emdash-worker",
        setup(build) {
          build.onResolve({ filter: /^@emdash-cms\/cloudflare\/worker$/ }, () => ({
            path: "adapter-stub",
            namespace: "stub",
          }));
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents: ADAPTER_STUB,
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

type WorkerFetch = (request: Request, env: unknown, ctx: unknown) => Promise<Response>;

// Imports the bundled module (same mechanism cache-response.test.ts uses for
// the middleware) so cases control request.url exactly: canonical, workers.dev
// and version preview hosts.
async function loadWorkerFetch(siteDir: string): Promise<WorkerFetch> {
  const script: string = await bundleWorker(siteDir);
  const mod = (await import("data:text/javascript;base64," + Buffer.from(script).toString("base64"))) as {
    default: { fetch: WorkerFetch };
  };
  if (typeof mod.default.fetch !== "function") {
    throw new Error("bundled worker default export has no fetch");
  }
  return mod.default.fetch;
}

async function bootWorker(): Promise<{ mf: MiniflareInstance; origin: URL }> {
  const script: string = await bundleWorker(SITE);
  const mf = new Miniflare(
    convertV4MiniflareOptions({ script, modules: true, compatibilityDate: "2026-09-01" }),
  );
  try {
    return { mf, origin: await mf.ready };
  } catch (error) {
    await mf.dispose();
    throw error;
  }
}

let mf: MiniflareInstance;
let origin: URL;
let workerFetch: WorkerFetch;
try {
  ({ mf, origin } = await bootWorker());
  workerFetch = await loadWorkerFetch(SITE);
} catch (error) {
  // bun's test runner drops a module-scope throw after a top-level await
  // before running hooks or process exit handlers, so dispose inline.
  siteFx.dispose();
  throw error;
}
afterAll(async (): Promise<void> => {
  await mf.dispose();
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

// Served through miniflare (real workerd) as before; the 127.0.0.1 host is
// never the canonical host.
test("a table hit returns a 301 with an absolute Location", async () => {
  const res = await fetch(new URL("/old.html?utm=x", origin), { redirect: "manual" });
  expect(res.status).toBe(301);
  expect(res.headers.get("location")).toBe(`${origin.origin}/?utm=x`);
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

test("a miss falls through to the stubbed adapter", async () => {
  const res = await fetch(new URL("/not-in-table", origin));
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
    const res = await workerFetch(new Request(CANONICAL + route), {}, {});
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
      const res = await workerFetch(new Request(base + route), {}, {});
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
  const res = await workerFetch(new Request(CANONICAL + "/_emdash"), {}, {});
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("admin");
  // The stub's own value differs from the map, so the value observed proves
  // the wrapper did not apply the map on this path.
  expect(res.headers.get("x-frame-options")).toBe("ALLOWALL");
  expect(res.headers.get("permissions-policy")).toBeNull();
  expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  expect(res.headers.get("content-security-policy")).toBe("default-src 'unsafe-inline'");

  const preview = await workerFetch(new Request(PREVIEW + "/_emdash"), {}, {});
  expect(preview.headers.get("x-robots-tag")).toBe("noindex");
  expect(preview.headers.get("x-frame-options")).toBe("ALLOWALL");
});

// Criteria 1+4 (brief): a CSP the upstream already set on a /_emdash path
// survives the wrapper byte-identical — a media response keeps the sandbox
// policy and an admin response keeps the pinned core's real buildEmDashCsp
// output (imported from the site's node_modules/emdash above).
test("an upstream CSP on /_emdash paths is kept byte-identical", async () => {
  const media = await workerFetch(
    new Request(CANONICAL + "/_emdash/api/media/file/img.png"),
    {},
    {},
  );
  expect(media.headers.get("content-security-policy")).toBe(
    "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
  );

  const admin = await workerFetch(new Request(CANONICAL + "/_emdash/admin"), {}, {});
  expect(admin.headers.get("content-security-policy")).toBe(emdashCsp);
  expect(admin.headers.get("content-security-policy")).toContain("form-action 'self'");
  expect(admin.headers.get("x-content-type-options")).toBe("nosniff");
});

// Criterion 2 (brief): a /_emdash path whose upstream response carries no CSP
// gets the compiled site CSP, as today.
test("a /_emdash response without an upstream CSP gets the site CSP", async () => {
  const res = await workerFetch(new Request(CANONICAL + "/_emdash/api/health"), {}, {});
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

// Criterion 3 (brief): /_emdash-other is outside the namespace — the wrapper
// replaces even an upstream CSP with the compiled site CSP and applies the
// merged security headers.
test("/_emdash-other is outside the namespace and gets the site CSP", async () => {
  const res = await workerFetch(new Request(CANONICAL + "/_emdash-other"), {}, {});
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
  const media = await workerFetch(new Request(CANONICAL + "/_emdash/api/media/file/img.png"), {}, {});
  expect(media.status).toBe(200);
  expect(media.headers.get("cache-control")).toBe("public, max-age=3600");
  expect(media.headers.get("content-type")).toBe("image/png");

  const missing = await workerFetch(new Request(CANONICAL + "/missing"), {}, {});
  expect(missing.headers.get("cache-control")).toBe("no-store");

  const page = await workerFetch(new Request(CANONICAL + "/"), {}, {});
  expect(page.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(page.headers.get("cache-control")).toBe("public, max-age=600");

  const redirect = await workerFetch(new Request(CANONICAL + "/old.html"), {}, {});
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
    const fetch2: WorkerFetch = await loadWorkerFetch(scratch);
    const res = await fetch2(new Request(PREVIEW + "/"), {}, {});
    expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
  } finally {
    scratchFx.dispose();
  }
});
