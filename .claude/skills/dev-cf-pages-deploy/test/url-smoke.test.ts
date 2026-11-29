import { afterEach, expect, test } from "bun:test";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { checkUrlSmoke } from "../subroutines/validation/url-smoke";
import { DeployHalt } from "../scripts/libraries/halt-codes";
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
// dist bytes; overrides fake the pre-fix redirect or a doctored page. A
// function override is resolved per request with the 1-based call count for
// that pathname and may return "throw" to fake a refused or timed-out request.
type Override = { status: number; html?: string; location?: string };
type OverrideRule = Override | ((call: number) => Override | "throw" | undefined);

const serveDist = (dist: string, overrides: Record<string, OverrideRule> = {}) => {
  const seen: string[] = [];
  const perPathCalls = new Map<string, number>();
  const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "smoke.test") {
      return new Response("unexpected host", { status: 500 });
    }
    seen.push(`${url.origin}${url.pathname}`);
    const rule = overrides[url.pathname];
    const override = typeof rule === "function"
      ? rule((perPathCalls.get(url.pathname) ?? 0) + 1)
      : rule;
    perPathCalls.set(url.pathname, (perPathCalls.get(url.pathname) ?? 0) + 1);
    if (override === "throw") throw new Error("request timed out");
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

// Retry criteria seams: two distinct self-canonical pages, a sleep recording
// each wait, per-URL request counts and a typed halt read-back.
const selfCanonicalPages = async (dist: string, count: number): Promise<string[]> => {
  const pages: string[] = [];
  for (const route of await expectedRoutes(dist)) {
    const file = path.join(dist, route === "/" ? "index.html" : `${route.slice(1)}/index.html`);
    const html = await readFile(file, "utf8");
    if (html.includes(`rel="canonical" href="${ORIGIN}${route === "/" ? "/" : route}"`)) pages.push(route);
    if (pages.length === count) return pages;
  }
  throw new Error(`fixture dist has fewer than ${count} self-canonical pages`);
};

const recordingSleep = () => {
  const waits: number[] = [];
  const sleep = async (ms: number): Promise<void> => {
    waits.push(ms);
  };
  return { sleep, waits };
};

const countsByPath = (seen: string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const url of seen) counts.set(new URL(url).pathname, (counts.get(new URL(url).pathname) ?? 0) + 1);
  return counts;
};

const smokeHalt = async (run: Promise<unknown>): Promise<DeployHalt> => {
  const thrown = await run.then(
    () => {
      throw new Error("expected the smoke to halt");
    },
    (error) => error,
  );
  expect(thrown).toBeInstanceOf(DeployHalt);
  return thrown as DeployHalt;
};

const failureEntries = (halted: DeployHalt): string[] => String(halted.context.failures ?? "").split("; ");

const retryConfig: NetworkConfig = {
  network_id: "smoke-test",
  infrastructure: { cf_hosting_pool: [], liveness_check_attempts: 3, liveness_check_backoff_seconds: 7 },
};

// Criterion 3: round 1 answers transiently — one URL 500, one throws — and
// round 2 passes; every URL answered 200 in round 1 is requested exactly once,
// the two transient ones exactly twice, with one configured wait between rounds.
test("the smoke retries transient 5xx and thrown requests in a later round", async () => {
  const dist = await makeDist("retry-pass");
  const routes = await expectedRoutes(dist);
  const [host500, throwing] = await selfCanonicalPages(dist, 2);
  const { fetch, seen } = serveDist(dist, {
    [host500]: (call) => (call === 1 ? { status: 500, html: "booting" } : undefined),
    [throwing]: (call) => (call === 1 ? "throw" : undefined),
  });
  const { sleep, waits } = recordingSleep();
  let completedRequests: number = 0;
  const trackedFetch = (async (...args: Parameters<typeof fetch>): Promise<Response> => {
    try {
      return await fetch(...args);
    } finally {
      completedRequests += 1;
    }
  }) as typeof fetch;
  const requestsAtBackoff: { completedBeforeWait: number; startedBeforeResume: string[] }[] = [];
  const result = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: retryConfig }, {
    fetch: trackedFetch,
    sleep: async (ms) => {
      const completedBeforeWait = completedRequests;
      await sleep(ms);
      requestsAtBackoff.push({ completedBeforeWait, startedBeforeResume: [...seen].sort() });
    },
  });
  expect(result.skipped).toBe(false);
  const counts = countsByPath(seen);
  expect(counts.get(host500)).toBe(2);
  expect(counts.get(throwing)).toBe(2);
  for (const route of routes) {
    if (route !== host500 && route !== throwing) expect(counts.get(route), `route ${route}`).toBe(1);
  }
  expect(waits).toEqual([7000]);
  expect(requestsAtBackoff).toEqual([{
    completedBeforeWait: routes.length,
    startedBeforeResume: routes.map((route) => `${ORIGIN}${route}`).sort(),
  }]);
});

// Criterion 4: a 500 in every round exhausts the rounds, then the halt names
// the URL once with its last status.
test("a url answering 500 in every round halts after exactly the configured rounds", async () => {
  const dist = await makeDist("retry-exhausted");
  const broken = await selfCanonicalPage(dist);
  const { fetch, seen } = serveDist(dist, { [broken]: { status: 500, html: "down" } });
  const { sleep, waits } = recordingSleep();
  const error = await smokeHalt(checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: retryConfig }, { fetch, sleep }));
  expect(error.code).toBe("URL_SMOKE_FAILED");
  expect(countsByPath(seen).get(broken)).toBe(3);
  expect(waits).toEqual([7000, 7000]);
  const entries = failureEntries(error);
  expect(entries.filter((entry) => entry.includes(broken))).toHaveLength(1);
  expect(entries.find((entry) => entry.includes(broken))).toContain("500");
});

// Criterion 4: a permanent failure — 404, 307 or foreign canonical — stops
// the run after round 1: no wait and no second request for any URL.
const permanentNoRetry = async (name: string, overrideFor: (page: string, dist: string) => Promise<OverrideRule>): Promise<void> => {
  const dist = await makeDist(name);
  const page = await selfCanonicalPage(dist);
  const { fetch, seen } = serveDist(dist, { [page]: await overrideFor(page, dist) });
  const { sleep, waits } = recordingSleep();
  const error = await smokeHalt(checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: retryConfig }, { fetch, sleep }));
  expect(error.code).toBe("URL_SMOKE_FAILED");
  const counts = countsByPath(seen);
  for (const route of await expectedRoutes(dist)) expect(counts.get(route), `route ${route}`).toBe(1);
  expect(waits).toEqual([]);
};

test("a 404 halts the smoke after round 1 with no retry", async () => {
  await permanentNoRetry("perm-404", async () => ({ status: 404, html: "missing" }));
});

test("a redirect halts the smoke after round 1 with no retry", async () => {
  await permanentNoRetry("perm-redirect", async (page) => ({ status: 307, location: `${ORIGIN}${page}` }));
});

test("a foreign canonical halts the smoke after round 1 with no retry", async () => {
  await permanentNoRetry("perm-canonical", async (page, dist) => {
    const file = path.join(dist, page === "/" ? "index.html" : `${page.slice(1)}/index.html`);
    const original = await readFile(file, "utf8");
    const doctored = original.replace(`<link rel="canonical" href="${ORIGIN}${page}">`, `<link rel="canonical" href="${ORIGIN}/other-page">`);
    expect(doctored).not.toBe(original);
    return { status: 200, html: doctored };
  });
});

// F1 reproduction: the headers arrive, then the server closes the socket
// mid-body — a real serving interruption of the fresh-domain 500 window. The
// received 500 is a status the retry rule classifies, so the round must record
// it as retriable instead of letting the body read escape the round as a raw
// error; round 2 recovers and the smoke passes.
test("a 500 whose body read fails retries as its received status and recovers", async () => {
  const dist = await makeDist("body-interrupted");
  const target = await selfCanonicalPage(dist);
  const served = serveDist(dist);
  const seen: string[] = [];
  let first = true;
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (first && url.hostname === "smoke.test" && url.pathname === target) {
      first = false;
      seen.push(`${url.origin}${url.pathname}`);
      return new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("partial"));
            controller.error(new Error("socket closed mid-body"));
          },
        }),
        { status: 500, headers: { "content-type": "text/html" } },
      );
    }
    return served.fetch(input, init);
  }) as typeof fetch;
  const { sleep, waits } = recordingSleep();
  const result = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: retryConfig }, { fetch: fetcher, sleep });
  expect(result.skipped).toBe(false);
  const counts = countsByPath([...served.seen, ...seen]);
  expect(counts.get(target)).toBe(2);
  for (const route of await expectedRoutes(dist)) {
    if (route !== target) expect(counts.get(route), `route ${route}`).toBe(1);
  }
  expect(waits).toEqual([7000]);
});

// F4 reproduction: a non-200 body is never consumed, so the worker releases
// its slot with the transfer still open — on the real pinned transport these
// sockets pile past the concurrency limit and outlast the run. The unused
// body must be cancelled before the worker proceeds: round 1's hanging 503
// stream has to be cancelled before the round-2 fetch for the same URL
// starts, with the received status still driving the retry. Round 2 answers
// the real dist bytes and the smoke passes.
test("an unused non-200 body is cancelled before the worker proceeds to the retry round", async () => {
  const dist = await makeDist("body-cancel");
  const target = await selfCanonicalPage(dist);
  const served = serveDist(dist);
  let round1Cancelled = false;
  const order: string[] = [];
  const hanging503 = (): Response =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode("partial"));
        },
        cancel() {
          round1Cancelled = true;
          order.push("cancel");
        },
      }),
      { status: 503, headers: { "content-type": "text/html" } },
    );
  let rounds = 0;
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname === "smoke.test" && url.pathname === target) {
      rounds += 1;
      if (rounds === 1) return hanging503();
      order.push(`retry-start cancelled=${round1Cancelled}`);
    }
    return served.fetch(input, init);
  }) as typeof fetch;
  const { sleep, waits } = recordingSleep();
  const result = await checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: retryConfig }, { fetch: fetcher, sleep });
  expect(result.skipped).toBe(false);
  expect(rounds).toBe(2);
  expect(waits).toEqual([7000]);
  expect(order).toEqual(["cancel", "retry-start cancelled=true"]);
});

// Criterion 4: a round holding a permanent failure runs no second round even
// when another URL answered transiently; the failure list holds one entry for
// each — the transient one with the status it was never retried past.
test("a round holding both a permanent failure and a transient answer runs no second round", async () => {
  const dist = await makeDist("mixed-stop");
  const [perm, transient] = await selfCanonicalPages(dist, 2);
  const { fetch, seen } = serveDist(dist, {
    [perm]: { status: 404, html: "missing" },
    [transient]: { status: 500, html: "booting" },
  });
  const { sleep, waits } = recordingSleep();
  const error = await smokeHalt(checkUrlSmoke({ distPath: dist, origin: ORIGIN, config: retryConfig }, { fetch, sleep }));
  expect(error.code).toBe("URL_SMOKE_FAILED");
  const counts = countsByPath(seen);
  for (const route of await expectedRoutes(dist)) expect(counts.get(route), `route ${route}`).toBe(1);
  expect(waits).toEqual([]);
  const entries = failureEntries(error);
  expect(entries).toHaveLength(2);
  expect(entries.some((entry) => entry.includes(perm) && entry.includes("404"))).toBe(true);
  expect(entries.some((entry) => entry.includes(transient) && entry.includes("500"))).toBe(true);
});
