import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { existsSync } from "fs";
import { readdir, readFile } from "fs/promises";
import path from "path";
import { DeployHalt } from "../scripts/libraries/halt-codes";
import { runShutdownDeploy } from "../scripts/shutdown-core";
import { createShutdownFixture, withFixtureWranglerRoot } from "./_helpers/site-fixture";

let lookupCalls = 0;
let lookupImpl: (hostname: string, options?: unknown) => Promise<unknown[]> = async () => [{ address: "203.0.113.1", family: 4 }];
let dohImpl: (name: string) => { status: number; addresses: string[] } = () => ({ status: 0, addresses: ["203.0.113.10"] });
mock.module("node:dns/promises", () => ({
  lookup: (hostname: string, options?: unknown) => {
    lookupCalls += 1;
    return lookupImpl(hostname, options);
  },
}));

const DOH_HOSTS = new Set(["cloudflare-dns.com", "dns.google"]);
let dohCalls = 0;
let directPageCalls = 0;

// Lane seam: DoH endpoints answer from dohImpl; a dotted-quad request is the
// pinned fetch, whose Host header reconstructs the hostname URL the inner
// fake always served. Any other non-API hostname request is a direct page
// fetch, counted so the OS-resolver-dead case proves every page request
// arrived pinned (review-B F3).
const laneFetch = (inner: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>): typeof fetch =>
  (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url);
    if (DOH_HOSTS.has(url.hostname)) {
      dohCalls += 1;
      const name = url.searchParams.get("name") ?? "";
      const reply = dohImpl(name);
      const body = reply.status === 0
        ? { Status: 0, Answer: reply.addresses.map((data) => ({ name, type: 1, TTL: 60, data })) }
        : { Status: reply.status, Authority: [{ name: "", type: 6, TTL: 60, data: "a.root-servers.net. nstld 1 1800 900 604800 86400" }] };
      return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/dns-json" } });
    }
    if (/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) {
      const host = new Headers(init?.headers).get("host");
      if (host !== null) {
        return inner(new URL(`https://${host}${url.pathname}${url.search}`), init);
      }
    }
    if (url.hostname !== "api.cloudflare.com") directPageCalls += 1;
    return inner(input, init);
  }) as typeof fetch;

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

// The access read is the only Cloudflare REST call a shutdown makes; counting
// it separately from liveness fetches proves halt ordering.
let scriptsFetchCount = 0;
let scriptsAnswer: () => Response = () =>
  new Response(JSON.stringify({ success: true, result: [], errors: [], messages: [] }), { status: 200 });

const deployErrorAt = async (fixture: Awaited<ReturnType<typeof createShutdownFixture>>): Promise<{ error_code: string; wrangler_invocations: Array<{ args: string[] }> } | null> => {
  const entries = await readdir(fixture.siteRoot);
  for (const entry of entries) {
    if (!entry.startsWith("09-deploy")) continue;
    const candidate = path.join(fixture.siteRoot, entry, "deploy_error.json");
    const text = await readFile(candidate, "utf8").catch(() => null);
    if (text !== null) return JSON.parse(text) as { error_code: string; wrangler_invocations: Array<{ args: string[] }> };
  }
  return null;
};

beforeEach(() => {
  lookupCalls = 0;
  // The OS resolver is dead by default: any reach into it fails loudly.
  lookupImpl = async () => { throw new Error("OS resolver must not be called"); };
  dohCalls = 0;
  directPageCalls = 0;
  dohImpl = () => ({ status: 0, addresses: ["203.0.113.10"] });
  scriptsFetchCount = 0;
  scriptsAnswer = () => new Response(JSON.stringify({ success: true, result: [], errors: [], messages: [] }), { status: 200 });
  process.env.CF_TEST_ACCOUNT_ID = "acc-1";
  process.env.CF_TEST_API_TOKEN = "super-secret-token";
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com") && url.includes("/workers/scripts")) {
      scriptsFetchCount += 1;
      return scriptsAnswer();
    }
    if (url.includes("api.cloudflare.com")) {
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    const pageUrl = new URL(String(input));
    const canonicalPath = pageUrl.pathname === "/" ? "/" : pageUrl.pathname.replace(/\/+$/, "");
    return new Response(`<!doctype html><title>site-1</title><link rel="canonical" href="${pageUrl.origin}${canonicalPath}">`, { status: 200, headers: { "content-type": "text/html" } });
  });
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("shutdown redeploy passes liveness and smoke with the OS resolver dead", async () => {
  const fixture = await createShutdownFixture("public-doh-shutdown");
  const report = await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath));
  expect(report.link_removed).toBe(true);
  expect(lookupCalls).toBe(0);
  expect(dohCalls).toBeGreaterThan(0);
  // Every page request arrived as a pinned dotted-quad fetch (review-B F3).
  expect(directPageCalls).toBe(0);
});

test("shutdown preflight passes on an empty scripts list without whoami", async () => {
  const fixture = await createShutdownFixture("access-empty-list");
  const report = await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath));
  expect(report.link_removed).toBe(true);
  expect(scriptsFetchCount).toBe(1);
  const receipt = JSON.parse(await readFile(fixture.deployLogPath, "utf8")) as {
    link_removed: boolean;
    wrangler_invocations: Array<{ args: string[] }>;
  };
  expect(receipt.link_removed).toBe(true);
  expect(receipt.wrangler_invocations.some((invocation) => invocation.args[0] === "whoami")).toBe(false);
  expect(receipt.wrangler_invocations.some((invocation) => invocation.args[0] === "deploy")).toBe(true);
});

test("denied scripts list halts shutdown preflight before wrangler deploy", async () => {
  const fixture = await createShutdownFixture("access-denied");
  const token = process.env.CF_TEST_API_TOKEN ?? "";
  scriptsAnswer = () =>
    new Response(JSON.stringify({ success: false, result: null, errors: [{ code: 10000, message: `Authentication error for token ${token}` }], messages: [] }), { status: 401 });
  const error = await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath)).then(
    () => { throw new Error("expected shutdown to halt"); },
    (thrown) => thrown,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  const halt = error as DeployHalt;
  expect(halt.code).toBe("WRANGLER_PROJECT_FAILED");
  expect(halt.context.status).toBe(401);
  expect(halt.message).toContain("10000");
  expect(halt.message).not.toContain(token);
  expect(halt.message).toContain("<redacted>");
  const deployError = await deployErrorAt(fixture);
  expect(deployError?.error_code).toBe("WRANGLER_PROJECT_FAILED");
  expect(deployError?.wrangler_invocations.some((invocation) => invocation.args[0] === "deploy")).toBe(false);
});

test("malformed scripts envelope halts shutdown preflight", async () => {
  const fixture = await createShutdownFixture("access-malformed");
  scriptsAnswer = () =>
    new Response(JSON.stringify({ success: false, result: [{ id: "w-1" }], errors: [], messages: [] }), { status: 200 });
  await expect(withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_PROJECT_FAILED");
  const deployError = await deployErrorAt(fixture);
  expect(deployError?.error_code).toBe("WRANGLER_PROJECT_FAILED");
});

test("scripts envelope missing success halts shutdown preflight", async () => {
  const fixture = await createShutdownFixture("access-missing-success");
  scriptsAnswer = () =>
    new Response(JSON.stringify({ result: [], errors: [], messages: [] }), { status: 200 });
  await expect(withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_PROJECT_FAILED");
});

test("non-array scripts result halts shutdown preflight", async () => {
  const fixture = await createShutdownFixture("access-non-array-result");
  scriptsAnswer = () =>
    new Response(JSON.stringify({ success: true, result: { id: "w-1" }, errors: [], messages: [] }), { status: 200 });
  await expect(withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_PROJECT_FAILED");
});

test("receipt account drift halts before access read and wrangler", async () => {
  const fixture = await createShutdownFixture("receipt-drift", { receiptAccountId: "acc-9", logWranglerCalls: true });
  await expect(withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath))).rejects.toThrow("CF_ACCOUNT_FINGERPRINT_MISMATCH");
  expect(scriptsFetchCount).toBe(0);
  // The wrapper logs every wrangler process spawn, including the direct
  // `--version` call assertWranglerVersion makes outside the runner.
  expect(existsSync(fixture.wranglerCallsPath)).toBe(false);
  const deployError = await deployErrorAt(fixture);
  expect(deployError?.error_code).toBe("CF_ACCOUNT_FINGERPRINT_MISMATCH");
  expect(deployError?.wrangler_invocations).toEqual([]);
});

test("receipt account drift halts on dry run before any preflight", async () => {
  const fixture = await createShutdownFixture("receipt-drift-dry", { receiptAccountId: "acc-9", dryRun: true });
  await expect(withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath))).rejects.toThrow("CF_ACCOUNT_FINGERPRINT_MISMATCH");
  expect(scriptsFetchCount).toBe(0);
});

// url-serving leaf (brief criterion 1): shutdown's own config caller emits
// the same drop-trailing-slash assets handling as the deploy callers. The
// shim captures the real generated wrangler.jsonc; removing the shutdown
// call site's htmlHandling argument turns this red.
// deploy-edge-report criterion 2: shutdown never runs the edge check, and a
// receipt holding edge_check is rewritten without it.
test("shutdown over a receipt holding edge_check writes a log without it", async () => {
  const fixture = await createShutdownFixture("drops-edge-check");
  const receipt = JSON.parse(await readFile(fixture.deployLogPath, "utf8")) as Record<string, unknown>;
  receipt.edge_check = {
    skipped: false,
    http: { url: "http://site-1.example.test/", pass: true, status_code: 301, location: "https://site-1.example.test/" },
    www: { url: "https://www.site-1.example.test/", pass: true, status_code: 308, location: "https://site-1.example.test/" },
  };
  const { writeFile } = await import("fs/promises");
  await writeFile(fixture.deployLogPath, `${JSON.stringify(receipt, null, 2)}\n`);
  const report = await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath));
  expect(report.link_removed).toBe(true);
  const rewritten = JSON.parse(await readFile(fixture.deployLogPath, "utf8")) as Record<string, unknown>;
  expect("edge_check" in rewritten).toBe(false);
});

test("shutdown wrangler config carries drop-trailing-slash assets handling", async () => {
  const fixture = await createShutdownFixture("config-capture");
  await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath));
  const config = JSON.parse(await readFile(fixture.wranglerConfigPath, "utf8")) as {
    assets: Record<string, string>;
    workers_dev: boolean;
    routes: Array<{ pattern: string; custom_domain: boolean }>;
  };
  // The work copy lives under a mkdtemp dir removed on exit; assert the
  // emitted shape, including html_handling, exactly.
  expect(Object.keys(config.assets).sort()).toEqual(["directory", "html_handling", "not_found_handling"]);
  expect(config.assets.directory).toMatch(/shutdown-site-1-.+\/dist$/);
  expect(config.assets.not_found_handling).toBe("404-page");
  expect(config.assets.html_handling).toBe("drop-trailing-slash");
  expect(config.routes).toEqual([{ pattern: "site-1.example.test", custom_domain: true }]);
  expect(config.workers_dev).toBe(false);
});

// project-wrangler leaf (brief criterion 4): shutdown runs the project-local
// fake, never a PATH wrangler, and a dry run touches no binary.

test("shutdown runs the project-local wrangler, never PATH", async () => {
  const fixture = await createShutdownFixture("wrangler-local-bin", { logWranglerCalls: true });
  const decoyDir = path.join(fixture.root, "decoy-bin");
  const decoyMarker = path.join(fixture.root, "decoy-was-called");
  const decoy = path.join(decoyDir, "wrangler");
  const { mkdir, writeFile, chmod } = await import("fs/promises");
  await mkdir(decoyDir, { recursive: true });
  await writeFile(decoy, `#!/usr/bin/env sh\necho decoy > "${decoyMarker}"\nexit 42\n`);
  await chmod(decoy, 0o755);
  const stripped = (process.env.PATH ?? "").split(path.delimiter).filter((dir) => dir !== "" && !existsSync(path.join(dir, "wrangler")));
  process.env.PATH = [decoyDir, ...stripped].join(path.delimiter);
  await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath));
  const calls = (await readFile(fixture.wranglerCallsPath, "utf8")).trim().split("\n");
  expect(calls[0]).toBe("--version");
  expect(existsSync(decoyMarker)).toBe(false);
});

test("shutdown dry run touches no wrangler binary", async () => {
  const fixture = await createShutdownFixture("wrangler-dry", { dryRun: true });
  const { rm } = await import("fs/promises");
  await rm(path.join(fixture.binDir, "wrangler"));
  await rm(path.join(fixture.binDir, "wrangler.cmd"));
  const report = await withFixtureWranglerRoot(fixture, () => runShutdownDeploy(fixture.handoffPath));
  expect(report).toBeDefined();
  expect(existsSync(path.join(fixture.binDir, "wrangler"))).toBe(false);
  expect(existsSync(fixture.wranglerCallsPath)).toBe(false);
});
