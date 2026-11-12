import { afterEach, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { CfTransportError, cloudflareTransport, requestCf } from "./index";
import type { CloudflareTransport } from "./index";

const originalFetch = globalThis.fetch;
const TRANSPORT_KEY = Symbol.for("tamdoma.cloudflare.transport");
const globalSymbols = globalThis as Record<symbol, unknown>;
const hadRegisteredTransport = TRANSPORT_KEY in globalSymbols;
const originalTransport = globalSymbols[TRANSPORT_KEY];

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (hadRegisteredTransport) {
    globalSymbols[TRANSPORT_KEY] = originalTransport;
  } else {
    delete globalSymbols[TRANSPORT_KEY];
  }
});

test("transport falls back to the current global fetch and node:dns without a preload", async () => {
  const transport = cloudflareTransport();
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    return new Response("patched");
  }) as unknown as typeof fetch;
  const response = await transport.fetch("https://api.cloudflare.com/test");
  expect(calls).toBe(1);
  expect(await response.text()).toBe("patched");
  await expect(transport.resolveNs("nonexistent.invalid")).rejects.toMatchObject({ code: "ENOTFOUND" });
});

test("transport returns the registered preload transport verbatim", async () => {
  const registered: CloudflareTransport = {
    fetch: (async () => new Response("offline")) as unknown as typeof fetch,
    queryDns: async () => ({ positive: new Map([[1, ["198.51.100.1"]]]), outcomes: [] }),
    pinnedFetch: (async () => new Response("pinned")) as CloudflareTransport["pinnedFetch"],
    resolveNs: async () => ["a.ns.cloudflare.com"],
  };
  globalSymbols[TRANSPORT_KEY] = registered;
  const transport = cloudflareTransport();
  expect(transport).toBe(registered);
  const response = await transport.fetch("https://api.cloudflare.com/anything");
  expect(await response.text()).toBe("offline");
  const dns = await transport.queryDns({ hostname: "site.test", resolvers: ["https://r.test/q"], types: [1], perRequestCapMs: 1000, fetcher: registered.fetch });
  expect(dns.positive.get(1)).toEqual(["198.51.100.1"]);
  expect(await transport.resolveNs("zone.test")).toEqual(["a.ns.cloudflare.com"]);
});

// Criterion 6: no production code in the pages deploy lane or the transport
// library reaches the OS resolver. The matcher is exercised by a positive
// control so a dead detector cannot read green (LESSONS 2026-10-28).
test("no production source resolves hostnames through node:dns lookup", async () => {
  const { readFileSync, readdirSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const roots = [
    fileURLToPath(new URL("./", import.meta.url)),
    fileURLToPath(new URL("../../../dev-cf-pages-deploy/", import.meta.url)),
  ];
  const sources: { path: string; source: string }[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) {
        if (entry === "test" || entry === "test-fixtures" || entry === "node_modules") continue;
        walk(full);
      } else if (entry.endsWith(".ts") && !entry.endsWith(".test.ts")) {
        sources.push({ path: full, source: readFileSync(full, "utf8") });
      }
    }
  };
  for (const root of roots) walk(root);
  const banned = /lookup\s*[,}]|\blookup\s*[:=]\s*\(|dnsLookup|\.lookup\s*\(/;
  const positiveControl = 'import { lookup } from "node:dns/promises";\nt.lookup("x");';
  expect(banned.test(positiveControl)).toBe(true);
  for (const { path: file, source } of sources) {
    expect(banned.test(source), `lookup found in production source ${file}`).toBe(false);
  }
});

test("dry run returns shaped result without fetch", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("{}", { status: 500 });
  }) as unknown as typeof fetch;

  const response = await requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/workers/scripts",
    init: { method: "GET" },
    operation: "cf-test-dry-run",
    dryRun: true,
    dryRunResult: [{ id: "dry-run-worker", tag: "dry-run-tag" }],
  });

  expect(response.result).toEqual([{ id: "dry-run-worker", tag: "dry-run-tag" }]);
  expect(fetches).toBe(0);
});

test("api envelope failures are redacted typed errors", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 1000, message: "token secret-token cannot access this account" }],
    }), { status: 200 })) as unknown as typeof fetch;

  await expect(requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/builds/tokens",
    init: { method: "GET" },
    operation: "cf-test-envelope",
    dryRun: false,
    dryRunResult: [],
  })).rejects.toMatchObject({
    name: "CfTransportError",
    kind: "api_error",
    status: 200,
    body: '[{"code":1000,"message":"token <redacted> cannot access this account"}]',
  } satisfies Partial<CfTransportError>);
});

test("malformed success JSON raises a typed transport error", async () => {
  globalThis.fetch = (async () =>
    new Response("{not-json", { status: 200 })) as unknown as typeof fetch;

  await expect(requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/builds/tokens",
    init: { method: "GET" },
    operation: "cf-test-malformed-json",
    dryRun: false,
    dryRunResult: [],
  })).rejects.toMatchObject({
    name: "CfTransportError",
    kind: "api_error",
    status: 200,
    body: "{not-json",
  } satisfies Partial<CfTransportError>);
});

test("rate limits retry before raising typed rate limit error", async () => {
  const waits: number[] = [];
  globalThis.fetch = (async () =>
    new Response("rate limited", { status: 429, headers: { "Retry-After": "1" } })) as unknown as typeof fetch;

  await expect(requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/workers/scripts",
    init: { method: "GET" },
    operation: "cf-test-rate-limit",
    dryRun: false,
    dryRunResult: [],
    retries: 1,
    sleep: async (milliseconds) => {
      waits.push(milliseconds);
    },
  })).rejects.toMatchObject({ kind: "rate_limit", status: 429 });
  expect(waits).toEqual([1000]);
});

test("server errors retry and return the later success envelope", async () => {
  const statuses = [500, 200];
  const waits: number[] = [];
  globalThis.fetch = (async () => {
    const status = statuses.shift() ?? 200;
    return status === 200
      ? new Response(JSON.stringify({ success: true, result: [{ id: "worker", tag: "tag" }] }), { status })
      : new Response("temporary outage", { status });
  }) as unknown as typeof fetch;

  const response = await requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/workers/scripts",
    init: { method: "GET" },
    operation: "cf-test-server-retry",
    dryRun: false,
    dryRunResult: [],
    retries: 1,
    sleep: async (milliseconds) => {
      waits.push(milliseconds);
    },
  });

  expect(response.result).toEqual([{ id: "worker", tag: "tag" }]);
  expect(waits).toEqual([2000]);
});
