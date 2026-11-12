import { afterEach, expect, test } from "bun:test";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { checkUrlSmoke } from "../subroutines/validation/url-smoke";
import { renderWorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
import type { NetworkConfig } from "../scripts/libraries/contracts";

// Real renderer output (fixture-network site-1 dist, 18 pages) with its
// emitted site origin rewritten to the smoke origin so local answers can use
// the file bytes unchanged.
const SOURCE_DIST = path.resolve(
  import.meta.dir,
  "../../../workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist",
);
const ORIGIN = "https://smoke.test";
const SOURCE_ORIGIN = "https://valleyrouteplumbing.example";

const config: NetworkConfig = {
  network_id: "smoke-test",
  infrastructure: { cf_hosting_pool: [] },
};

const roots: string[] = [];
afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

const walkFiles = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walkFiles(full)));
    else files.push(full);
  }
  return files;
};

const makeDist = async (name: string, origin: string = ORIGIN): Promise<string> => {
  const root = await mkdtemp(path.join(os.tmpdir(), `url-smoke-${name}-`));
  roots.push(root);
  const dist = path.join(root, "dist");
  await cp(SOURCE_DIST, dist, { recursive: true });
  for (const file of await walkFiles(dist)) {
    const text = await readFile(file, "utf8").catch(() => null);
    if (text === null || !text.includes(SOURCE_ORIGIN)) continue;
    await writeFile(file, text.replaceAll(SOURCE_ORIGIN, origin));
  }
  return dist;
};

// Local HTTP answers: every emitted URL on the smoke host is served the real
// dist bytes; overrides fake the pre-fix redirect or a doctored page.
type Override = { status: number; html?: string; location?: string };

const serveDist = (dist: string, overrides: Record<string, Override> = {}) => {
  const seen: string[] = [];
  const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "smoke.test") {
      return new Response("unexpected host", { status: 500 });
    }
    seen.push(`${url.origin}${url.pathname}`);
    const override = overrides[url.pathname];
    if (override !== undefined) {
      return new Response(override.html ?? "", {
        status: override.status,
        headers: {
          "content-type": "text/html",
          ...(override.location === undefined ? {} : { location: override.location }),
        },
      });
    }
    const file = url.pathname === "/"
      ? path.join(dist, "index.html")
      : path.join(dist, url.pathname.slice(1), "index.html");
    const html = await readFile(file, "utf8").catch(() => null);
    if (html === null) return new Response("missing", { status: 404 });
    return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
  };
  return { fetch: fetcher as typeof fetch, seen };
};

// Expected emitted set derived from the dist itself: every <dir>/index.html
// becomes a page route; 404.html is a file name, not a route.
const expectedRoutes = async (dist: string): Promise<string[]> => {
  const files = await walkFiles(dist);
  return files
    .filter((file) => file.endsWith(`${path.sep}index.html`))
    .map((file) => {
      const rel = path.relative(dist, path.dirname(file)).split(path.sep).join("/");
      return rel === "" ? "/" : `/${rel}`;
    })
    .sort();
};

test("the smoke fetches every emitted page URL exactly once", async () => {
  const dist = await makeDist("coverage");
  const { fetch, seen } = serveDist(dist);
  const result = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config }, { fetch });
  expect(result.skipped).toBe(false);
  const routes = await expectedRoutes(dist);
  expect(routes.length).toBeGreaterThan(10);
  expect([...new Set(seen)].sort()).toEqual(routes.map((route) => `${ORIGIN}${route}`).sort());
  expect(seen).toHaveLength(routes.length);
});

// One emitted indexable page route, proven by its self-canonical link so the
// negative cases below can never silently target a route the fixture dropped.
const selfCanonicalPage = async (dist: string): Promise<string> => {
  for (const route of await expectedRoutes(dist)) {
    const file = path.join(dist, route === "/" ? "index.html" : `${route.slice(1)}/index.html`);
    const html = await readFile(file, "utf8");
    if (html.includes(`rel="canonical" href="${ORIGIN}${route === "/" ? "/" : route}"`)) return route;
  }
  throw new Error("fixture dist has no self-canonical page");
};

test("a redirecting emitted URL halts the smoke naming the URL and status", async () => {
  const dist = await makeDist("redirect");
  const broken = await selfCanonicalPage(dist);
  const { fetch } = serveDist(dist, {
    [broken]: { status: 307, location: `${ORIGIN}${broken}` },
  });
  const error = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config }, { fetch }).then(
    () => { throw new Error("expected the smoke to halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("URL_SMOKE_FAILED");
  expect(error.message).toContain(broken);
  expect(error.message).toContain("307");
});

test("a page whose canonical is not itself halts the smoke", async () => {
  const dist = await makeDist("canonical");
  const page = await selfCanonicalPage(dist);
  const file = path.join(dist, page === "/" ? "index.html" : `${page.slice(1)}/index.html`);
  const original = await readFile(file, "utf8");
  const doctored = original.replace(
    `<link rel="canonical" href="${ORIGIN}${page}">`,
    `<link rel="canonical" href="${ORIGIN}/other-page">`,
  );
  expect(doctored).not.toBe(original);
  const { fetch } = serveDist(dist, { [page]: { status: 200, html: doctored } });
  const error = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config }, { fetch }).then(
    () => { throw new Error("expected the smoke to halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("URL_SMOKE_FAILED");
  expect(error.message).toContain(page);
});

test("a dist with no emitted page URLs halts the smoke", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "url-smoke-empty-"));
  roots.push(root);
  const dist = path.join(root, "dist");
  await mkdir(dist, { recursive: true });
  // Only asset bytes: no html, no sitemap, nothing emits a page URL.
  await cp(path.join(SOURCE_DIST, "favicon.png"), path.join(dist, "favicon.png"));
  const { fetch } = serveDist(dist);
  const error = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config }, { fetch }).then(
    () => { throw new Error("expected the smoke to halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("URL_SMOKE_EMPTY");
});

// url-serving leaf (brief criterion 4): the smoke detects the exact serving
// regression the config prevents. A real local HTTP server behaves like
// Cloudflare static assets, driven by the generated config: with the
// product's html_handling value every emitted URL is a direct 200; emulate
// Cloudflare without it (the deliberate break) and the same emitted URLs
// answer 307 and the smoke halts URL_SMOKE_FAILED.
test("the generated assets config decides pass or fail on a real serving emulation", async () => {
  const generated = renderWorkersStaticAssetsConfig({
    workerName: "smoke-assets",
    compatibilityDate: "2026-06-14",
    assetsDirectory: "dist",
    customDomains: ["smoke.test"],
    workersDev: false,
    htmlHandling: "drop-trailing-slash",
  });
  const htmlHandling = (generated.assets as Record<string, unknown>).html_handling;
  expect(htmlHandling).toBe("drop-trailing-slash");

  let dropTrailingSlash = true;
  let distPath = "";
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const url = new URL(request.url);
      const pathname = url.pathname;
      const last = pathname.split("/").at(-1) ?? "";
      if (last.includes(".")) {
        const asset = await readFile(path.join(distPath, pathname.slice(1)), "utf8").catch(() => null);
        return new Response(asset ?? "missing", { status: asset === null ? 404 : 200 });
      }
      if (!dropTrailingSlash && !pathname.endsWith("/")) {
        return new Response(null, { status: 307, headers: { location: `${pathname}/` } });
      }
      const page = await readFile(path.join(distPath, pathname, "index.html"), "utf8").catch(() => null);
      if (page === null) return new Response("missing", { status: 404 });
      return new Response(page, { status: 200, headers: { "content-type": "text/html" } });
    },
  });
  try {
    const origin = `http://127.0.0.1:${server.port}`;
    distPath = await makeDist("serving", origin);
    // Serving emulation with the generated config value (drop-trailing-slash).
    // deps.fetch is the real fetch: an injected hostname fetcher never
    // triggers a resolve (design seam decision).
    dropTrailingSlash = htmlHandling === "drop-trailing-slash";
    const result = await checkUrlSmoke({ distPath, origin, config }, { fetch });
    expect(result.skipped).toBe(false);
    // The deliberate break: the same emitted URLs served as if the config
    // lacked html_handling (Cloudflare's default redirect behavior).
    dropTrailingSlash = false;
    const error = await checkUrlSmoke({ distPath, origin, config }, { fetch }).then(
      () => { throw new Error("expected the smoke to halt"); },
      (thrown) => thrown as Error,
    );
    expect(error.message).toContain("URL_SMOKE_FAILED");
    expect(error.message).toContain("307");
  } finally {
    server.stop();
  }
});

// Criterion 5: with liveness's addresses in hand the smoke resolves nothing —
// a doh dep that throws proves zero resolver calls — and every emitted URL is
// fetched pinned to one of those addresses.
test("the smoke resolves nothing when liveness addresses are passed", async () => {
  const dist = await makeDist("addresses");
  const pinnedCalls: { url: string; address: string }[] = [];
  const pinned: NonNullable<Parameters<typeof checkUrlSmoke>[1]>["pinned"] = async (url, address) => {
    const pageUrl = new URL(String(url));
    pinnedCalls.push({ url: `${pageUrl.origin}${pageUrl.pathname}`, address });
    const file = pageUrl.pathname === "/"
      ? path.join(dist, "index.html")
      : path.join(dist, pageUrl.pathname.slice(1), "index.html");
    const html = await readFile(file, "utf8").catch(() => null);
    if (html === null) return new Response("missing", { status: 404 });
    return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
  };
  const doh = async () => {
    throw new Error("resolve must not run when addresses are provided");
  };
  const result = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config, addresses: ["203.0.113.10"] }, { pinned, doh });
  expect(result.skipped).toBe(false);
  const routes = await expectedRoutes(dist);
  expect(new Set(pinnedCalls.map((call) => call.url))).toEqual(new Set(routes.map((route) => `${ORIGIN}${route}`)));
  expect(pinnedCalls.every((call) => call.address === "203.0.113.10")).toBe(true);
});

// Without addresses the smoke settles the origin host exactly once for the
// whole run and pins every emitted URL to the settled address.
test("the smoke settles the origin once per run when no addresses are passed", async () => {
  const dist = await makeDist("settle-once");
  let dohCalls = 0;
  const doh: NonNullable<Parameters<typeof checkUrlSmoke>[1]>["doh"] = async () => {
    dohCalls += 1;
    return {
      positive: new Map([[1, ["203.0.113.10"]]]),
      outcomes: [{ resolver: "https://cloudflare-dns.com/dns-query", type: 1, outcome: { kind: "addresses", addresses: ["203.0.113.10"] } }],
    };
  };
  const pinnedCalls: { url: string; address: string }[] = [];
  const pinned: NonNullable<Parameters<typeof checkUrlSmoke>[1]>["pinned"] = async (url, address) => {
    const pageUrl = new URL(String(url));
    pinnedCalls.push({ url: pageUrl.pathname, address });
    const file = pageUrl.pathname === "/"
      ? path.join(dist, "index.html")
      : path.join(dist, pageUrl.pathname.slice(1), "index.html");
    const html = await readFile(file, "utf8").catch(() => null);
    if (html === null) return new Response("missing", { status: 404 });
    return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
  };
  const result = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config }, { pinned, doh });
  expect(result.skipped).toBe(false);
  expect(dohCalls).toBe(1);
  expect(pinnedCalls.length).toBeGreaterThan(10);
  expect(pinnedCalls.every((call) => call.address === "203.0.113.10")).toBe(true);
});

// A settle failure inside the no-liveness smoke path is LIVENESS_SETTLE_TIMEOUT,
// never URL_SMOKE_FAILED (maybeHashIdenticalUpdate criterion).
test("a failed resolve halts LIVENESS_SETTLE_TIMEOUT, not URL_SMOKE_FAILED", async () => {
  const dist = await makeDist("settle-timeout");
  const doh: NonNullable<Parameters<typeof checkUrlSmoke>[1]>["doh"] = async () => ({
    positive: new Map(),
    outcomes: [
      { resolver: "https://cloudflare-dns.com/dns-query", type: 1, outcome: { kind: "nxdomain" } },
      { resolver: "https://dns.google/resolve", type: 1, outcome: { kind: "nxdomain" } },
    ],
  });
  const shortConfig: NetworkConfig = {
    network_id: "smoke-test",
    infrastructure: { cf_hosting_pool: [], liveness_settle_timeout_sec: 0 },
  };
  const error = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: shortConfig }, { doh }).then(
    () => { throw new Error("expected the smoke to halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("LIVENESS_SETTLE_TIMEOUT");
  expect(error.message).not.toContain("URL_SMOKE_FAILED");
});
