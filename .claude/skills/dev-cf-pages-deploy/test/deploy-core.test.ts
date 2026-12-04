import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { existsSync } from "fs";
import { chmod, mkdir, readdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import * as os from "node:os";
import deployLogSchema from "../data/deploy-log.schema.json";
import deployIndexSchema from "../data/deploy-index.schema.json";
import deployErrorSchema from "../data/deploy-error.schema.json";
import { DeployHalt } from "../scripts/libraries/halt-codes";
import { assertTransition, transitionSite, updateLedgerAtomic, updateSite } from "../scripts/libraries/ledger";
import { renderProjectName } from "../scripts/libraries/project-name";
import { validateWithSchema } from "../scripts/libraries/json-schema";
import { assertWranglerVersion, parseWranglerVersion } from "../scripts/libraries/wrangler-runner";
import { runPerPitchDeploy, runPerSiteDeploy, runSingleSiteDeploy, reconcilePendingSite, updateDeployIndex } from "../scripts/deploy-core";
import { logFactsContextForLogPath, readLogFacts } from "../../../hooks/infrastructure/log-facts";
import { openDeclaredOutputWindow } from "../../../hooks/infrastructure/hook-state";
import { normalizeRepoRelative, rootSpecPath } from "../../../hooks/infrastructure/paths";
import { requestCloudflareWorkersApi, renderWorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
import { createFixture, createRendererFixture, createShutdownFixture, pagesWranglerToolDir, pathWithoutWrangler, plantDecoy, withFixtureWranglerRoot, wranglerShimInvocation, type Fixture } from "./_helpers/site-fixture";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { buildRecordFileHash, currentBuildInputHashes, writeBuildRecord } from "../../_shared/libraries/build-record";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { BUILD_DIST_PATH, BUILD_REPORT_PATH } from "../scripts/libraries/paths";
import type { DeployPending } from "../scripts/libraries/contracts";
import { resetRepoRootCache, setRepoRootOverride } from "../../_shared/libraries/repo-paths";

let lookupCalls = 0;
let lookupImpl: (hostname: string, options?: unknown) => Promise<unknown[]> = async () => [{ address: "203.0.113.1", family: 4 }];
let dohImpl: (name: string) => { status: number; addresses: string[] } = (name) => ({ status: 0, addresses: ["203.0.113.10"] });
mock.module("node:dns/promises", () => ({
  lookup: (hostname: string, options?: unknown) => {
    lookupCalls += 1;
    return lookupImpl(hostname, options);
  },
}));

const DOH_HOSTS = new Set(["cloudflare-dns.com", "dns.google"]);
let dohCalls = 0;
let directPageCalls = 0;

// Lane seam: DoH endpoints answer from dohImpl; a request to a dotted-quad URL
// is the pinned fetch, whose Host header reconstructs the hostname URL the
// inner fake always served. Any other non-API hostname request is a direct
// page fetch — counted so the criterion-1 cases prove every page request
// arrived pinned instead of resolved by the host (review-B F3).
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
        return inner(new URL(`${url.protocol}//${host}${url.pathname}${url.search}`), init);
      }
    }
    if (url.hostname !== "api.cloudflare.com") directPageCalls += 1;
    return inner(input, init);
  }) as typeof fetch;

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const shimPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "_helpers/wrangler-shim.mjs");

const canonicalRepoPath = (filePath: string): string =>
  `/${path.relative(process.cwd(), path.resolve(filePath)).replace(/\\/g, "/")}`;

const writeWranglerWrapper = async (fixture: Awaited<ReturnType<typeof createFixture>>, env: Record<string, string>): Promise<void> => {
  const cmdSet = Object.entries(env).map(([key, value]) => `set ${key}=${value}`).join("\r\n");
  const shSet = Object.entries(env).map(([key, value]) => `${key}="${value.replaceAll('"', '\\"')}"`).join(" ");
  await writeFile(path.join(fixture.binDir, "wrangler.cmd"), `@echo off\r\n${cmdSet}\r\n${wranglerShimInvocation(shimPath).cmd}\r\n`);
  await writeFile(path.join(fixture.binDir, "wrangler"), `#!/usr/bin/env sh\n${shSet} ${wranglerShimInvocation(shimPath).sh}\n`);
};

// Dispatch context for the log-facts reader: seed a window+dispatch whose
// log_path is the deploy log, backed by a handoff JSON under the active spec
// root (createFixture rebinds TAMDOMA_TEST_SPEC_ROOT, so seed after it). The
// dispatched skill is dev-cf-pages-deploy and the handoff has no work.items,
// so the reader requires units: [].
const seedDeployDispatchContext = async (label: string, logPath: string): Promise<void> => {
  const handoffPath = `/.spec/orchestrator/handoffs/${label}.json`;
  const handoff = {
    skill: "dev-cf-pages-deploy",
    mode: "direct",
    inputs: {},
    outputs: { log_path: logPath },
  };
  const handoffDisk = rootSpecPath("orchestrator", "handoffs", `${label}.json`);
  await mkdir(path.dirname(handoffDisk), { recursive: true });
  await writeFile(handoffDisk, JSON.stringify(handoff), "utf8");
  openDeclaredOutputWindow(normalizeRepoRelative(handoffPath), {
    handoff_path: handoffPath,
    exact_paths: [normalizeRepoRelative(logPath)],
    directory_roots: [],
  }, Date.now(), {
    session_id: `sess-${label}`,
    skill: "dev-cf-pages-deploy",
    log_path: logPath,
  });
};

beforeEach(() => {
  lookupCalls = 0;
  // The OS resolver is dead by default: any reach into it fails loudly, and
  // lookupCalls still counts a surviving caller.
  lookupImpl = async () => { throw new Error("OS resolver must not be called"); };
  dohCalls = 0;
  directPageCalls = 0;
  dohImpl = () => ({ status: 0, addresses: ["203.0.113.10"] });
  process.env.CF_TEST_ACCOUNT_ID = "acc-1";
  process.env.CF_TEST_API_TOKEN = "super-secret-token";
  process.env.CF_TEST_ACCOUNT_ID_B = "acc-2";
  process.env.CF_TEST_API_TOKEN_B = "other-secret-token";
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        const count = Number(process.env.WRANGLER_PROJECT_COUNT ?? "0");
        return new Response(JSON.stringify({ success: true, result: Array.from({ length: count }, (_, index) => ({ id: `existing-${index}` })) }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    const pageUrl = new URL(String(input));
    const canonicalPath = pageUrl.pathname === "/" ? "/" : pageUrl.pathname.replace(/\/+$/, "");
    return new Response(`<!doctype html><title>ok</title><link rel="canonical" href="${pageUrl.origin}${canonicalPath}">`, { status: 200, headers: { "content-type": "text/html" } });
  });
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("per-site deploy log resolves DONE through the dispatch-context reader", async () => {
  const fixture = await createFixture("log-facts-site");
  const logPath = path.join(fixture.siteRoot, "09-deploy", "deploy.log");
  await seedDeployDispatchContext("per-site-done", logPath);
  await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
  expect(facts.outcome).toBe("DONE");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
});

test("per-pitch deploy log resolves DONE through the dispatch-context reader", async () => {
  const fixture = await createFixture("log-facts-pitch");
  const pitchRoot = path.join(fixture.root, "pitch", "audit");
  const handoffPath = path.join(fixture.root, "pitch-handoff.json");
  const logPath = path.join(pitchRoot, "deploy", "done.log");
  await mkdir(pitchRoot, { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h1",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "audit",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subdomain",
      target_project_name: "tamdoma-audit-pitch",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "reports.example.test",
      cf_workers_compatibility_date: "2026-07-01",
    },
    outputs: {
      log_path: logPath,
    },
  }, null, 2)}\n`);
  await seedDeployDispatchContext("per-pitch-done", logPath);
  await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
  expect(facts.outcome).toBe("DONE");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
});

test("dry run writes shaped deploy log and leaves ledger domain_ready", async () => {
  const fixture = await createFixture("dry-run", { dryRun: true });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(log.dry_run).toBe(true);
  expect(log._deployed_dist_tree_hash).toHaveLength(64);
  // deploy-edge-report criterion 2: a dry run records the edge check skipped
  // with its reason, never a passing result.
  expect(log.edge_check).toEqual({ skipped: true, reason: "dry-run" });
  expect(ledger.sites[0].current_state).toBe("domain_ready");
  expect(existsSync(path.join(fixture.networkRoot, "09-network", "deploy-index.json"))).toBe(false);
});

test("canonical satellite handoff path fields resolve under the repo root", async () => {
  const fixture = await createFixture("canonical-satellite", { dryRun: true });
  const handoff = JSON.parse(await readFile(fixture.handoffPath, "utf8")) as {
    inputs: {
      site_root: string;
      network_root: string;
      network_config_path: string;
      ledger_path: string;
    };
    outputs: { log_path: string };
  };
  handoff.inputs.site_root = canonicalRepoPath(fixture.siteRoot);
  handoff.inputs.network_root = canonicalRepoPath(fixture.networkRoot);
  handoff.inputs.network_config_path = canonicalRepoPath(fixture.configPath);
  handoff.inputs.ledger_path = canonicalRepoPath(fixture.ledgerPath);
  handoff.outputs.log_path = canonicalRepoPath(path.join(fixture.siteRoot, "09-deploy", "deploy.log"));
  await writeFile(fixture.handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);

  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  expect(log.dry_run).toBe(true);
  expect(existsSync(path.join(fixture.siteRoot, "09-deploy", "deploy.log"))).toBe(true);
});

test("successful deploy redacts token output and advances ledger live", async () => {
  const fixture = await createFixture("success");
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string; live_url: string }>; phase_log: Array<{ status: string }> };
  const serialized = JSON.stringify(log);
  expect(serialized).not.toContain("super-secret-token");
  expect(serialized).toContain("<redacted>");
  expect(log.hosting_platform).toBe("cloudflare_workers");
  expect(log.cf_worker_name).toBe("test-network-2026-q2-site-1");
  // deploy-edge-report criterion 2: the plain deploy path writes edge_check.
  expect(log.edge_check?.skipped).toBe(false);
  const writtenLog = JSON.parse(await readFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), "utf8")) as { edge_check?: { skipped: boolean } };
  expect(writtenLog.edge_check?.skipped).toBe(false);
  expect(ledger.sites[0].current_state).toBe("live");
  expect(ledger.sites[0].live_url).toBe("https://site-1.example.test/");
  expect(ledger.phase_log.some((entry) => entry.status === "completed")).toBe(true);
  expect(existsSync(path.join(fixture.networkRoot, "09-network", "deploy-index.json"))).toBe(true);
});

// deploy-edge-report criterion 1: a whole deploy through laneFetch whose edge
// answers are the #855 failure mode (200 with no redirect on both probes)
// still writes its log and ends live — the edge report never gates the deploy.
test("a whole deploy with a failing edge still writes its log and ends live", async () => {
  const fixture = await createFixture("failing-edge-live");
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(ledger.sites[0].current_state).toBe("live");
  expect(log.edge_check?.skipped).toBe(false);
  if (log.edge_check === undefined || log.edge_check.skipped) throw new Error("expected a run edge check");
  expect(log.edge_check.http).toMatchObject({ pass: false, status_code: 200, location: null });
  expect(log.edge_check.www).toMatchObject({ pass: false });
  // The default dohImpl answers positively, so the www probe reached its
  // pinned request and recorded the same 200 answer.
  expect(log.edge_check.www).toMatchObject({ status_code: 200 });
  const writtenLog = JSON.parse(await readFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), "utf8")) as typeof log;
  expect(writtenLog.edge_check).toEqual(log.edge_check);
});

// deploy-edge-report criterion 3: a single-site deploy names a failing edge
// in its own reply text; a passing edge adds no Edge line.
test("single-site deploy reply names a failing edge and omits a passing one", async () => {
  const failing = await createFixture("reply-edge-failing");
  const logPath = path.join(failing.siteRoot, "09-deploy", "deploy.log");
  await withFixtureWranglerRoot(failing, () => runPerSiteDeploy(failing.handoffPath));
  const failingText = await readFile(logPath, "utf8");
  expect(failingText).toContain("Edge: site-1.example.test");
  expect(failingText).toContain("http 200");

  const passing = await createFixture("reply-edge-passing");
  const servingFetch = globalThis.fetch;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname === "api.cloudflare.com") return servingFetch(input, init);
    if ((url.href === "http://site-1.example.test/" || url.href === "https://www.site-1.example.test/") && url.pathname === "/") {
      return new Response("", { status: 301, headers: { location: "https://site-1.example.test/" } });
    }
    return servingFetch(input, init);
  });
  const passingLogPath = path.join(passing.siteRoot, "09-deploy", "deploy.log");
  await withFixtureWranglerRoot(passing, () => runPerSiteDeploy(passing.handoffPath));
  const passingText = await readFile(passingLogPath, "utf8");
  expect(passingText).toContain("DONE");
  expect(passingText).not.toContain("Edge:");
});

test("pitch deploy writes evidence without satellite ledger mutation", async () => {
  const fixture = await createFixture("pitch-success");
  const pitchRoot = path.join(fixture.root, "pitch", "audit");
  const handoffPath = path.join(fixture.root, "pitch-handoff.json");
  await mkdir(pitchRoot, { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h2",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "audit",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subdomain",
      target_project_name: "tamdoma-audit-pitch",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "reports.example.test",
      cf_workers_compatibility_date: "2026-07-01",
    },
    outputs: {
      log_path: path.join(pitchRoot, "deploy", "done.log"),
    },
  }, null, 2)}\n`);
  const log = await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(log.pitch_id).toBe("audit");
  expect(log.hosting_platform).toBe("cloudflare_workers");
  expect(log.cf_worker_name).toBe("tamdoma-audit-pitch");
  expect(log.live_url).toBe("https://reports.example.test/");
  expect(log.wrangler_invocations.some((invocation) => invocation.args[0] === "deploy" && invocation.args[1] === "--config")).toBe(true);
  const wranglerConfig = JSON.parse(await readFile(path.join(pitchRoot, "deploy", "wrangler.jsonc"), "utf8")) as { compatibility_date: string };
  expect(wranglerConfig.compatibility_date).toBe("2026-07-01");
  expect(existsSync(path.join(pitchRoot, "deploy", "pitch-deploy-log.json"))).toBe(true);
  // deploy-edge-report criterion 2: a pitch deploy log holds no edge_check.
  const pitchLog = JSON.parse(await readFile(path.join(pitchRoot, "deploy", "pitch-deploy-log.json"), "utf8")) as Record<string, unknown>;
  expect("edge_check" in pitchLog).toBe(false);
  expect(ledger.sites[0].current_state).toBe("domain_ready");
});

test("canonical pitch handoff path fields resolve under the repo root", async () => {
  const fixture = await createFixture("canonical-pitch");
  const pitchRoot = path.join(fixture.root, "pitch", "canonical");
  const handoffPath = path.join(fixture.root, "pitch-canonical-handoff.json");
  await mkdir(pitchRoot, { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h3",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "canonical",
      pitch_root: canonicalRepoPath(pitchRoot),
      pitch_deploy_mode: "subdomain",
      target_project_name: "tamdoma-canonical-pitch",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "canonical.example.test",
    },
    outputs: {
      log_path: canonicalRepoPath(path.join(pitchRoot, "deploy", "done.log")),
    },
  }, null, 2)}\n`);

  const log = await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  expect(log.pitch_id).toBe("canonical");
  expect(existsSync(path.join(pitchRoot, "deploy", "done.log"))).toBe(true);
});

test("pitch subfolder deploy verifies liveness at target path", async () => {
  const fixture = await createFixture("pitch-subfolder-success");
  const pitchRoot = path.join(fixture.root, "pitch", "subfolder");
  const handoffPath = path.join(fixture.root, "pitch-subfolder-handoff.json");
  await mkdir(path.join(pitchRoot, "audit"), { recursive: true });
  await writeFile(path.join(pitchRoot, "audit", "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/audit/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h4",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "audit",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subfolder",
      target_project_name: "client-site",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "client.example.test",
      target_path: "/audit",
    },
    outputs: {
      log_path: path.join(pitchRoot, "deploy", "done.log"),
    },
  }, null, 2)}\n`);
  const livenessUrls: string[] = [];
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    livenessUrls.push(url);
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  });
  const log = await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  expect(log.target_path).toBe("/audit/");
  expect(log.live_url).toBe("https://client.example.test/audit/");
  expect(livenessUrls).toContain("https://client.example.test/audit/");
});

test("skip liveness preserves deploy directory and leaves ledger deploying", async () => {
  const fixture = await createFixture("skip-liveness", { skipLiveness: true });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LIVENESS_SKIPPED");
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(ledger.sites[0].current_state).toBe("deploying");
  expect(existsSync(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"))).toBe(true);
  expect(existsSync(path.join(fixture.siteRoot, "09-deploy", "deploy_error.json"))).toBe(true);
  expect(existsSync(path.join(fixture.siteRoot, "09-deploy"))).toBe(true);
});

test.each([false, true])("skip liveness preserves an unavailable site's staged deploy (network=%s)", async (network: boolean): Promise<void> => {
  const fixture: Fixture = await createRendererFixture(`skip-unavailable-${network}`, { skipLiveness: true });
  const servingFetch: typeof fetch = globalThis.fetch;
  let pageRequests: number = 0;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url: URL = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname === "api.cloudflare.com") return servingFetch(input, init);
    pageRequests += 1;
    throw new TypeError("custom domain is not serving yet");
  });

  await expect(withFixtureWranglerRoot(fixture, () => runSingleSiteDeploy(fixture.handoffPath, { network }))).rejects.toThrow("LIVENESS_SKIPPED");
  expect(pageRequests).toBe(0);
  const ledger: { sites: Array<{ current_state: string }> } = JSON.parse(await readFile(fixture.ledgerPath, "utf8"));
  expect(ledger.sites[0].current_state).toBe("deploying");
  const receipt: { url_smoke: { skipped: boolean }; wrangler_invocations: Array<{ args: string[] }> } = JSON.parse(
    await readFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), "utf8"),
  );
  expect(receipt.url_smoke.skipped).toBe(true);
  // deploy-edge-report criterion 2: a skip_liveness_check run records the
  // edge check skipped with the operator reason, never a passing result.
  expect((receipt as { edge_check?: unknown }).edge_check).toEqual({ skipped: true, reason: "operator requested liveness follow-up" });
  expect(receipt.wrangler_invocations.some((invocation) => invocation.args[0] === "deploy")).toBe(true);
  expect((await deployErrorAt(fixture.siteRoot))?.error_code).toBe("LIVENESS_SKIPPED");
});

test("liveness follow-up after skip advances ledger without upload", async () => {
  const fixture = await createFixture("liveness-follow-up", { skipLiveness: true });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LIVENESS_SKIPPED");
  const handoff = JSON.parse(await readFile(fixture.handoffPath, "utf8")) as { inputs: { skip_liveness_check: boolean } };
  handoff.inputs.skip_liveness_check = false;
  await writeFile(fixture.handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(log.liveness_check.skipped).toBe(false);
  // deploy-edge-report criterion 2: the liveness follow-up writes edge_check.
  expect(log.edge_check?.skipped).toBe(false);
  expect(ledger.sites[0].current_state).toBe("live");
});

test("liveness follow-up rejects non-liveness-skipped deploying state", async () => {
  const fixture = await createFixture("liveness-follow-up-boundary", { state: "deploying" });
  await mkdir(path.join(fixture.siteRoot, "09-deploy"), { recursive: true });
  await writeFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), JSON.stringify({
    _schema_version: "1.0.0",
    _deploy_run_id: "deploy-prior",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "dep-1",
    cf_pages_preview_url: "https://dep-1.test-network-2026-q2-site-1.pages.dev/",
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: "0".repeat(64),
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 0, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: true, reason: "operator requested liveness follow-up" },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  }, null, 2));
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LEDGER_STATE_CONTRACT_VIOLATION");
});

test("liveness follow-up boundary rejects wrong account and incomplete prior log", async () => {
  const baseLog = {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-prior",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "dep-1",
    cf_pages_preview_url: "https://dep-1.test-network-2026-q2-site-1.pages.dev/",
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: "0".repeat(64),
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 0, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: true, reason: "operator requested liveness follow-up" },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  };
  for (const [name, patch] of [
    ["wrong-account", { cf_account_id: "acc-2" }],
    ["missing-live-url", { live_url: "" }],
  ] as const) {
    const fixture = await createFixture(`liveness-follow-up-${name}`, { state: "deploying" });
    const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { phase_log: Array<Record<string, unknown>> };
    ledger.phase_log.push({
      phase: "09-deploy",
      site_id: "site-1",
      started_at: "2026-05-09T00:00:00.000Z",
      completed_at: "2026-05-09T00:00:01.000Z",
      status: "failed",
      input_hash: "",
      output_hash: "",
      deliverables: [],
      error: "LIVENESS_SKIPPED",
    });
    await writeFile(fixture.ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
    await mkdir(path.join(fixture.siteRoot, "09-deploy"), { recursive: true });
    await writeFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), JSON.stringify({ ...baseLog, ...patch }, null, 2));
    await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LEDGER_STATE_CONTRACT_VIOLATION");
  }
});

test("planned site halts with ledger state contract violation", async () => {
  const fixture = await createFixture("planned-state", { state: "planned" });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LEDGER_STATE_CONTRACT_VIOLATION");
});

test("schema halt enum matches runtime halt codes", async () => {
  const { HALT_CODES } = await import("../scripts/libraries/halt-codes");
  const schemaEnum = deployErrorSchema.properties.error_code.enum;
  const quickref = await readFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../kit/quickref.md"), "utf8");
  expect([...schemaEnum].sort()).toEqual([...HALT_CODES].sort());
  for (const code of HALT_CODES) expect(quickref).toContain(code);
  // rebuilt-attempt-reset criterion 8: the reset supersedes the old halt;
  // the code is gone from every surface.
  expect(HALT_CODES).not.toContain("DEPLOY_RECONCILE_DIST_CHANGED");
  expect(schemaEnum).not.toContain("DEPLOY_RECONCILE_DIST_CHANGED");
  expect(quickref).not.toContain("DEPLOY_RECONCILE_DIST_CHANGED");
});

test("skill contract preserves deploy-mode implementation fields", async () => {
  const skill = await readFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../SKILL.md"), "utf8");
  expect(skill).toContain("key: deploy_mode");
  expect(skill).toContain("values: [satellite, pitch, satellite-network]");
  expect(skill).toContain("deploy_mode: satellite");
  expect(skill).toContain("deploy_mode: pitch");
  expect(skill).toContain("`phases/per-site`");
  expect(skill).toContain("`phases/per-pitch`");
  expect(skill).toContain("`prep/pick-hosting-account`");
  expect(skill).toContain("`prep/pick-pitch-hosting-account`");
  expect(skill).toContain("`validation/preflight`");
  expect(skill).toContain("`validation/pitch-preflight`");
  expect(skill).toContain("`deploying`");
  expect(skill).toContain("`domain_ready`");
});

test("wrangler version parser handles real prefixed output", () => {
  expect(parseWranglerVersion("wrangler 4.54.0\n")).toBe("4.54.0");
  expect(parseWranglerVersion("4.54.0\n")).toBe("4.54.0");
});

test("project names truncate deterministically", () => {
  const left = renderProjectName("<network_id>-<site_id>", "a-very-long-network-name-for-pages-deploy-2026-q2", "site-123456");
  const right = renderProjectName("<network_id>-<site_id>", "a-very-long-network-name-for-pages-deploy-2026-q2", "site-123456");
  expect(left).toBe(right);
  expect(left.length).toBeLessThanOrEqual(58);
  expect(left.endsWith("-site-123456")).toBe(true);
});

test("illegal ledger transitions halt", () => {
  expect(() => assertTransition("built", "live")).toThrow("LEDGER_ILLEGAL_TRANSITION");
});

test("deploy error schema accepts liveness skip evidence", () => {
  expect(validateWithSchema(deployErrorSchema, {
    _schema_version: "1.0.0",
    error_code: "LIVENESS_SKIPPED",
    error_message: "LIVENESS_SKIPPED: operator requested liveness follow-up",
    wrangler_invocations: [],
    _deploy_run_id: "deploy-1",
    iso_timestamp: "2026-05-09T00:00:00.000Z",
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    phase: "validation/liveness",
  })).toBe(true);
  expect(new DeployHalt("LIVENESS_SKIPPED", "operator requested liveness follow-up", "validation/liveness").phase).toBe("validation/liveness");
});

test("deploy log schema rejects non-dry run without deployment evidence", () => {
  expect(validateWithSchema(deployLogSchema, {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-1",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_pages",
    cf_pages_project_name: "test-network-2026-q2-site-1",
    cf_worker_name: null,
    _deployment_id: null,
    cf_pages_preview_url: null,
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: "0".repeat(64),
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 0, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://site-1.example.test/", title: "ok", duration_seconds: 0 },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  })).toBe(false);
});

// deploy-edge-report criterion 4: a 1.1.0 deploy log without edge_check and
// logs holding each edge_check shape validate against the hand-maintained
// schema — the same file cast-satellite-status-report loads by path. The
// no-field case is a guard (valid before and after); the shape cases are the
// red-first proofs, and the negative controls prove the union strictness
// fires rather than accepting everything (2026-10-28 lesson).
test("deploy log schema validates legacy logs and every edge_check shape", () => {
  const base = {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-1",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "dep-1",
    cf_pages_preview_url: null,
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: "0".repeat(64),
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://site-1.example.test/", title: "ok", duration_seconds: 0 },
    url_smoke: { skipped: false, urls_checked: 1, duration_seconds: 0 },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  };
  expect(validateWithSchema(deployLogSchema, base)).toBe(true);
  const passing = {
    skipped: false,
    http: { url: "http://site-1.example.test/", pass: true, status_code: 301, location: "https://site-1.example.test/" },
    www: { url: "https://www.site-1.example.test/", pass: true, status_code: 308, location: "https://site-1.example.test/" },
  };
  expect(validateWithSchema(deployLogSchema, { ...base, edge_check: { skipped: true, reason: "dry-run" } })).toBe(true);
  expect(validateWithSchema(deployLogSchema, { ...base, edge_check: passing })).toBe(true);
  expect(validateWithSchema(deployLogSchema, {
    ...base,
    edge_check: {
      skipped: false,
      http: { url: "http://site-1.example.test/", pass: false, status_code: 200, location: null },
      www: { url: "https://www.site-1.example.test/", pass: false, unresolved: "https://cloudflare-dns.com/dns-query type 1: NXDOMAIN; https://dns.google/resolve type 1: NXDOMAIN" },
    },
  })).toBe(true);
  expect(validateWithSchema(deployLogSchema, {
    ...base,
    edge_check: {
      skipped: false,
      http: { url: "http://site-1.example.test/", pass: false, error: "cert provisioning" },
      www: { url: "https://www.site-1.example.test/", pass: false, error: "no settled address answered https://www.site-1.example.test/" },
    },
  })).toBe(true);
  // Negative controls: a contradictory skipped-with-probes shape and a probe
  // mixing response and failure keys must be rejected.
  expect(validateWithSchema(deployLogSchema, {
    ...base,
    edge_check: { skipped: true, reason: "dry-run", http: passing.http, www: passing.www },
  })).toBe(false);
  expect(validateWithSchema(deployLogSchema, {
    ...base,
    edge_check: {
      skipped: false,
      http: { url: "http://site-1.example.test/", pass: false, status_code: 200, location: null, unresolved: "NXDOMAIN" },
      www: passing.www,
    },
  })).toBe(false);
});

test("legacy Pages deploy evidence schemas remain valid", () => {
  expect(validateWithSchema(deployLogSchema, {
    _schema_version: "1.0.0",
    _deploy_run_id: "deploy-1",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    cf_pages_project_name: "test-network-2026-q2-site-1",
    _deployment_id: "deployment-1",
    cf_pages_preview_url: "https://deployment-1.test-network-2026-q2-site-1.pages.dev/",
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: "0".repeat(64),
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://site-1.example.test/", title: "ok", duration_seconds: 0 },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  })).toBe(true);
  expect(validateWithSchema(deployIndexSchema, {
    _schema_version: "1.0.0",
    network_id: "test-network-2026-q2",
    updated_at: "2026-05-09T00:00:00.000Z",
    sites: [{
      site_id: "site-1",
      state: "live",
      cf_hosting_label: "pool-a",
      cf_account_id: "acc-1",
      cf_pages_project_name: "test-network-2026-q2-site-1",
      live_url: "https://site-1.example.test/",
      deploy_log_path: "site-1/09-deploy/deploy_log.json",
    }],
  })).toBe(true);
});

// Criterion 4: deploy prep does not read the rotation strategy — a site with
// no hosting label deploys on its purchase-log account under sticky too. The
// picker keeps STICKY_REQUIRES_LABEL for its pre-purchase callers only.
test("sticky strategy still deploys on the purchase-log account", async () => {
  const fixture = await createFixture("sticky-purchase-account", { strategy: "sticky" });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  expect(log.cf_account_id).toBe("acc-1");
});

test("missing env halts before external mutation", async () => {
  const fixture = await createFixture("missing-env");
  delete process.env.CF_TEST_API_TOKEN;
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("MISSING_ENV");
});

test("denied scripts list halts deploy preflight before wrangler deploy", async () => {
  const fixture = await createFixture("access-denied");
  const token = process.env.CF_TEST_API_TOKEN ?? "";
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        return new Response(JSON.stringify({ success: false, result: null, errors: [{ code: 10000, message: `Authentication error for token ${token}` }], messages: [] }), { status: 401 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  });
  const error = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath)).then(
    () => { throw new Error("expected deploy to halt"); },
    (thrown) => thrown,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  const halt = error as DeployHalt;
  expect(halt.code).toBe("WRANGLER_PROJECT_FAILED");
  expect(halt.context.status).toBe(401);
  expect(halt.message).toContain("10000");
  expect(halt.message).not.toContain(token);
  expect(halt.message).toContain("<redacted>");
  const failedDir = (await readdir(fixture.siteRoot)).find((entry) => entry.startsWith("09-deploy"));
  const deployError = JSON.parse(await readFile(path.join(fixture.siteRoot, failedDir ?? "09-deploy", "deploy_error.json"), "utf8")) as {
    error_code: string;
    wrangler_invocations: Array<{ args: string[] }>;
  };
  expect(deployError.error_code).toBe("WRANGLER_PROJECT_FAILED");
  expect(deployError.wrangler_invocations.some((invocation) => invocation.args[0] === "deploy")).toBe(false);
});

test("malformed scripts envelope halts deploy preflight", async () => {
  const fixture = await createFixture("access-malformed");
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        return new Response(JSON.stringify({ success: false, result: [{ id: "w-1" }], errors: [], messages: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_PROJECT_FAILED");
});

test("scripts envelope missing success halts deploy preflight", async () => {
  const fixture = await createFixture("access-missing-success");
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        return new Response(JSON.stringify({ result: [], errors: [], messages: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_PROJECT_FAILED");
});

test("non-array scripts result halts deploy preflight", async () => {
  const fixture = await createFixture("access-non-array-result");
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        return new Response(JSON.stringify({ success: true, result: { id: "w-1" }, errors: [], messages: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_PROJECT_FAILED");
});

// Criterion 2 (ledger id): a recorded ledger cf_account_id differing from the
// purchase-log id halts POOL_ACCOUNT_DRIFT naming both ids, before any
// Cloudflare call. The sticky label is kept so the resume case is identical
// in shape; deploy ignores it.
test("pool account drift halts on sticky resume naming both ids", async () => {
  const fixture = await createFixture("pool-account-drift", { hostingLabel: "pool-a" });
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<Record<string, unknown>> };
  ledger.sites[0].cf_account_id = "acc-old";
  await writeFile(fixture.ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
  const apiUrls: string[] = [];
  const servingFetch = globalThis.fetch;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) apiUrls.push(url);
    return servingFetch(input, init);
  });
  const error = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath)).then(
    () => { throw new Error("expected deploy to halt"); },
    (thrown) => thrown,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect((error as DeployHalt).code).toBe("POOL_ACCOUNT_DRIFT");
  expect((error as DeployHalt).message).toContain("acc-old");
  expect((error as DeployHalt).message).toContain("acc-1");
  expect(apiUrls).toHaveLength(0);
  const deployError = JSON.parse(await readFile(path.join(fixture.siteRoot, "09-deploy", "deploy_error.json"), "utf8")) as {
    error_code: string;
    wrangler_invocations: Array<{ args: string[] }>;
  };
  expect(deployError.error_code).toBe("POOL_ACCOUNT_DRIFT");
  expect(deployError.wrangler_invocations).toHaveLength(0);
});

// Criterion 1 (per-site lane) + criterion 5 (matched pool entry recorded):
// a purchase receipt for acc-2 selects pool-b and deploys on acc-2, and the
// ledger records the matched entry's label and account id.
test("a purchase receipt for acc-2 deploys on acc-2", async () => {
  const fixture = await createFixture("purchase-bound-acc-2");
  await writeFile(path.join(fixture.siteRoot, "08-domain", "purchase_log.json"), JSON.stringify({
    domain: "site-1.example.test",
    cf_assigned_hosting_account_id: "acc-2",
    propagation_check: { all_resolved: true },
  }, null, 2));
  const apiUrls: string[] = [];
  const servingFetch = globalThis.fetch;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) apiUrls.push(url);
    return servingFetch(input, init);
  });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  expect(log.cf_account_id).toBe("acc-2");
  expect(log.cf_hosting_label).toBe("pool-b");
  expect(apiUrls.some((url) => url.includes("/accounts/acc-2/workers/scripts"))).toBe(true);
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ cf_hosting_label?: string; cf_account_id?: string }> };
  expect(ledger.sites[0].cf_hosting_label).toBe("pool-b");
  expect(ledger.sites[0].cf_account_id).toBe("acc-2");
});

// Criterion 4: a renamed pool label does not change binding — deploy reads the
// account id, so pool-a renamed to pool-renamed still binds acc-1 and records
// the renamed label.
test("a renamed pool label still deploys on the purchase account", async () => {
  const fixture = await createFixture("renamed-pool-label");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8")) as { infrastructure: { cf_hosting_pool: Array<{ cf_hosting_label: string }> } };
  config.infrastructure.cf_hosting_pool[0].cf_hosting_label = "pool-renamed";
  await writeFile(fixture.configPath, `${JSON.stringify(config, null, 2)}\n`);
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  expect(log.cf_account_id).toBe("acc-1");
  expect(log.cf_hosting_label).toBe("pool-renamed");
});

// Criterion 2 (absent from pool): a purchase account id no pool entry carries
// halts POOL_ACCOUNT_DRIFT naming the absent id, before any Cloudflare call.
test("a purchase account absent from the pool halts POOL_ACCOUNT_DRIFT", async () => {
  const fixture = await createFixture("purchase-absent-from-pool");
  await writeFile(path.join(fixture.siteRoot, "08-domain", "purchase_log.json"), JSON.stringify({
    domain: "site-1.example.test",
    cf_assigned_hosting_account_id: "acc-3",
    propagation_check: { all_resolved: true },
  }, null, 2));
  const apiUrls: string[] = [];
  const servingFetch = globalThis.fetch;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) apiUrls.push(url);
    return servingFetch(input, init);
  });
  const error = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath)).then(
    () => { throw new Error("expected deploy to halt"); },
    (thrown) => thrown,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect((error as DeployHalt).code).toBe("POOL_ACCOUNT_DRIFT");
  expect((error as DeployHalt).message).toContain("acc-3");
  expect(apiUrls).toHaveLength(0);
  const deployError = JSON.parse(await readFile(path.join(fixture.siteRoot, "09-deploy", "deploy_error.json"), "utf8")) as {
    error_code: string;
    wrangler_invocations: Array<{ args: string[] }>;
  };
  expect(deployError.error_code).toBe("POOL_ACCOUNT_DRIFT");
  expect(deployError.wrangler_invocations).toHaveLength(0);
});

// Criterion 2 (env-resolved id): the account env of the matched entry
// resolving to a different id than the purchase log halts POOL_ACCOUNT_DRIFT
// naming both ids, before any Cloudflare call.
test("an env-resolved account differing from the purchase id halts POOL_ACCOUNT_DRIFT", async () => {
  const fixture = await createFixture("purchase-env-mismatch");
  process.env.CF_TEST_ACCOUNT_ID = "acc-env-x";
  const apiUrls: string[] = [];
  const servingFetch = globalThis.fetch;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) apiUrls.push(url);
    return servingFetch(input, init);
  });
  const error = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath)).then(
    () => { throw new Error("expected deploy to halt"); },
    (thrown) => thrown,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect((error as DeployHalt).code).toBe("POOL_ACCOUNT_DRIFT");
  expect((error as DeployHalt).message).toContain("acc-env-x");
  expect((error as DeployHalt).message).toContain("acc-1");
  expect(apiUrls).toHaveLength(0);
});

test("wrangler deploy retries transient failure then succeeds", async () => {
  const fixture = await createFixture("deploy-retry");
  await writeWranglerWrapper(fixture, {
    WRANGLER_DEPLOY_FAIL_ONCE: "1",
    WRANGLER_SHIM_STATE: path.join(fixture.root, "shim-count.txt"),
  });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const deployInvocations = log.wrangler_invocations.filter((invocation) => invocation.args[0] === "deploy" && invocation.args[1] === "--config");
  expect(deployInvocations.map((invocation) => invocation.retry_index)).toEqual([0, 1]);
});

test("wrangler deploy retry exhaustion uses deploy halt code", async () => {
  const fixture = await createFixture("deploy-retry-exhausted");
  await writeWranglerWrapper(fixture, { WRANGLER_DEPLOY_FAIL_ALWAYS: "1" });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("WRANGLER_DEPLOY_FAILED");
});

test("wrangler quota exhaustion uses quota halt code", async () => {
  const fixture = await createFixture("deploy-quota-exhausted");
  await writeWranglerWrapper(fixture, { WRANGLER_DEPLOY_QUOTA: "1" });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("CF_ACCOUNT_QUOTA_EXHAUSTED");
});

test("project quota projection halts before mutation", async () => {
  const fixture = await createFixture("project-quota-projected");
  process.env.WRANGLER_PROJECT_COUNT = "25";
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("CF_ACCOUNT_PROJECT_LIMIT_PROJECTED");
});

test("worker deploy writes wrangler config outside immutable dist", async () => {
  const fixture = await createFixture("worker-config-path");
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const deployInvocation = log.wrangler_invocations.find((invocation) => invocation.args[0] === "deploy");
  expect(deployInvocation?.args[2]).toContain("09-deploy");
  expect(deployInvocation?.args[2]).not.toContain("07-build");
});

test("worker deploy does not require deployment id evidence", async () => {
  const fixture = await createFixture("deploy-no-id");
  await writeWranglerWrapper(fixture, { WRANGLER_DEPLOY_NO_ID: "1" });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(log._deployment_id).toBe(null);
  expect(ledger.sites[0].current_state).toBe("live");
});

test("stale build and baseline drift halt during preflight", async () => {
  const stale = await createFixture("stale-build", { dryRun: true });
  await writeFile(path.join(stale.siteRoot, "07-build", "dist", "index.html"), "<!doctype html><title>changed</title>");
  await expect(withFixtureWranglerRoot(stale, () => runPerSiteDeploy(stale.handoffPath))).rejects.toThrow("STALE_BUILD_DETECTED");

  const missingBaseline = await createFixture("missing-baseline", { dryRun: true });
  const missingLedger = JSON.parse(await readFile(missingBaseline.ledgerPath, "utf8")) as { phase_log: Array<Record<string, unknown>> };
  missingLedger.phase_log = [];
  await writeFile(missingBaseline.ledgerPath, `${JSON.stringify(missingLedger, null, 2)}\n`);
  await expect(withFixtureWranglerRoot(missingBaseline, () => runPerSiteDeploy(missingBaseline.handoffPath))).rejects.toThrow("MISSING_RECORDED_HASH");

  const mismatchedBaseline = await createFixture("mismatched-baseline", { dryRun: true });
  const mismatchedLedger = JSON.parse(await readFile(mismatchedBaseline.ledgerPath, "utf8")) as { phase_log: Array<{ output_hash: string }> };
  mismatchedLedger.phase_log[0].output_hash = "f".repeat(64);
  await writeFile(mismatchedBaseline.ledgerPath, `${JSON.stringify(mismatchedLedger, null, 2)}\n`);
  await expect(withFixtureWranglerRoot(mismatchedBaseline, () => runPerSiteDeploy(mismatchedBaseline.handoffPath))).rejects.toThrow("STALE_BUILD_DETECTED");
});

test("deploy write preserves the recorded ledger schema version", async () => {
  for (const version of ["0.3.0", "0.4.0"] as const) {
    // 0.4.0 selects the renderer contract, so the fixture needs the real build record.
    const fixture = version === "0.4.0"
      ? await createRendererFixture(`ledger-version-${version}`)
      : await createFixture(`ledger-version-${version}`);

    await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));

    const updated = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { _schema_version: string; sites: Array<{ hosting_platform?: string; cf_worker_name?: string }> };
    expect(updated._schema_version).toBe(version);
    expect(updated.sites[0].hosting_platform).toBe("cloudflare_workers");
    expect(updated.sites[0].cf_worker_name).toBe("test-network-2026-q2-site-1");
  }
});

test("invalid handoff missing site root preserves invalid handoff halt", async () => {
  const fixture = await createFixture("invalid-handoff-missing-site-root");
  const handoff = JSON.parse(await readFile(fixture.handoffPath, "utf8")) as { inputs: { site_root?: string } };
  delete handoff.inputs.site_root;
  await writeFile(fixture.handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("INVALID_HANDOFF");
});

test("domain readiness variants halt during preflight", async () => {
  const missing = await createFixture("domain-missing");
  await rm(path.join(missing.siteRoot, "08-domain", "purchase_log.json"));
  await expect(withFixtureWranglerRoot(missing, () => runPerSiteDeploy(missing.handoffPath))).rejects.toThrow("DOMAIN_NOT_READY");

  const notResolved = await createFixture("domain-not-resolved");
  await writeFile(path.join(notResolved.siteRoot, "08-domain", "purchase_log.json"), JSON.stringify({
    domain: "site-1.example.test",
    cf_assigned_hosting_account_id: "acc-1",
    propagation_check: { all_resolved: false },
  }, null, 2));
  await expect(withFixtureWranglerRoot(notResolved, () => runPerSiteDeploy(notResolved.handoffPath))).rejects.toThrow("DOMAIN_NOT_READY");

  const unparseable = await createFixture("domain-unparseable");
  await writeFile(path.join(unparseable.siteRoot, "08-domain", "purchase_log.json"), "{");
  await expect(withFixtureWranglerRoot(unparseable, () => runPerSiteDeploy(unparseable.handoffPath))).rejects.toThrow("DOMAIN_NOT_READY");
});

// Criterion 3: structurally invalid purchase logs halt DOMAIN_NOT_READY at the
// read boundary. null-body and no-propagation crash TypeError without
// validation; the id cases also run with credentials unset, which proves the
// boundary halts before any account is selected (red on base: MISSING_ENV).
for (const [name, body, dropToken] of [
  ["null-body", "null", false],
  ["no-propagation", JSON.stringify({ domain: "site-1.example.test", cf_assigned_hosting_account_id: "acc-1" }), false],
  ["missing-id", JSON.stringify({ domain: "site-1.example.test", propagation_check: { all_resolved: true } }), true],
  ["empty-id", JSON.stringify({ domain: "site-1.example.test", cf_assigned_hosting_account_id: "", propagation_check: { all_resolved: true } }), true],
] as const) {
  test(`invalid purchase log (${name}) halts DOMAIN_NOT_READY`, async () => {
    const invalid = await createFixture(`domain-invalid-${name}`);
    if (dropToken) delete process.env.CF_TEST_API_TOKEN;
    await writeFile(path.join(invalid.siteRoot, "08-domain", "purchase_log.json"), body);
    await expect(withFixtureWranglerRoot(invalid, () => runPerSiteDeploy(invalid.handoffPath))).rejects.toThrow("DOMAIN_NOT_READY");
  });
}

// Criterion 3 (ordering): a site absent from the ledger halts INVALID_HANDOFF
// before the purchase-log read — its purchase log is also missing, so a read
// first would answer DOMAIN_NOT_READY.
test("a site absent from the ledger halts INVALID_HANDOFF before the purchase-log read", async () => {
  const absent = await createFixture("site-absent-from-ledger");
  const absentLedger = JSON.parse(await readFile(absent.ledgerPath, "utf8")) as { sites: unknown[] };
  absentLedger.sites = [];
  await writeFile(absent.ledgerPath, `${JSON.stringify(absentLedger, null, 2)}\n`);
  await rm(path.join(absent.siteRoot, "08-domain", "purchase_log.json"));
  await expect(withFixtureWranglerRoot(absent, () => runPerSiteDeploy(absent.handoffPath))).rejects.toThrow("INVALID_HANDOFF");
});

test("workers api helper retries rate limit then succeeds", async () => {
  const original = globalThis.fetch;
  let attempts = 0;
  globalThis.fetch = laneFetch(async () => {
    attempts += 1;
    if (attempts === 1) {
      return new Response(JSON.stringify({ success: false, errors: [{ code: 10000, message: "rate limited" }] }), {
        status: 429,
        headers: { "Retry-After": "30" },
      });
    }
    return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
  });
  try {
    await requestCloudflareWorkersApi<{ result?: { status?: string } }>({
      url: "https://api.cloudflare.com/client/v4/accounts/acc-1/workers/scripts",
      apiToken: "super-secret-token",
      method: "GET",
      retries: 1,
      initialBackoffSeconds: 1,
      maxBackoffSeconds: 0,
    });
    expect(attempts).toBe(2);
  } finally {
    globalThis.fetch = original;
  }
});

test("liveness settle timeout writes deploy error and ledger failure", async () => {
  const fixture = await createFixture("liveness-settle-timeout");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8")) as { infrastructure: Record<string, unknown> };
  config.infrastructure.liveness_settle_timeout_sec = 0;
  await writeFile(fixture.configPath, `${JSON.stringify(config, null, 2)}\n`);
  lookupImpl = async () => { throw new Error("ENOTFOUND"); };
  dohImpl = () => ({ status: 3, addresses: [] });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LIVENESS_SETTLE_TIMEOUT");
  const failedDir = (await readdir(fixture.siteRoot)).find((entry) => entry.startsWith("09-deploy.failed."));
  const deployError = JSON.parse(await readFile(path.join(fixture.siteRoot, failedDir ?? "", "deploy_error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("LIVENESS_SETTLE_TIMEOUT");
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { phase_log: Array<{ error: string | null }> };
  expect(ledger.phase_log.at(-1)?.error).toBe("LIVENESS_SETTLE_TIMEOUT");
  // A zero settle budget halts before any query launches (B-F1).
  expect(dohCalls).toBe(0);
});

// Criterion 1: with the OS resolver dead and a bare hostname fetch never
// issued, the deploy passes through public DoH plus the pinned GET — the
// lookup tripwire proves no call ever reached the OS stub.
test("per-site deploy passes liveness and smoke with the OS resolver dead", async () => {
  const fixture = await createFixture("public-doh-success");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8")) as { infrastructure: Record<string, unknown> };
  config.infrastructure.liveness_settle_timeout_sec = 1;
  await writeFile(fixture.configPath, `${JSON.stringify(config, null, 2)}\n`);
  lookupImpl = async () => { throw new Error("OS resolver must not be called"); };
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  expect(log.liveness_check.skipped).toBe(false);
  expect(log.url_smoke.skipped).toBe(false);
  expect(lookupCalls).toBe(0);
  expect(dohCalls).toBeGreaterThan(0);
  // Every page request arrived as a pinned dotted-quad fetch; a code path
  // that fetched the hostname directly would land here (review-B F3).
  expect(directPageCalls).toBe(0);
});

test("pitch deploy passes liveness with the OS resolver dead", async () => {
  const fixture = await createFixture("pitch-public-doh");
  const pitchRoot = path.join(fixture.root, "pitch", "subdomain");
  const handoffPath = path.join(fixture.root, "pitch-handoff.json");
  await mkdir(path.join(pitchRoot, "deploy"), { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h5",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "deck",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subdomain",
      target_project_name: "deck-site",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "deck.example.test",
    },
    outputs: {
      log_path: path.join(pitchRoot, "deploy", "done.log"),
    },
  }, null, 2)}\n`);
  const log = await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  expect(log.liveness_check.skipped).toBe(false);
  expect(lookupCalls).toBe(0);
  expect(dohCalls).toBeGreaterThan(0);
  expect(directPageCalls).toBe(0);
});

// B-F3 detector: a direct hostname request for the page increments
// directPageCalls, so a consumer that bypasses pinnedFetch fails the
// criterion-1 cases instead of passing through the serving fake.
test("the lane seam counts a direct page request", async () => {
  const inner = async () => new Response("page");
  const fetcher = laneFetch(inner);
  await fetcher("https://site-1.deploy.test/");
  expect(directPageCalls).toBe(1);
});

test("liveness retry exhaustion halts after retriable fetch failures", async () => {
  const fixture = await createFixture("liveness-exhaustion");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8")) as { infrastructure: Record<string, unknown> };
  config.infrastructure.liveness_check_attempts = 5;
  await writeFile(fixture.configPath, `${JSON.stringify(config, null, 2)}\n`);
  let attempts = 0;
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        return new Response(JSON.stringify({ success: true, result: [], errors: [], messages: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    attempts += 1;
    throw new Error("cert provisioning");
  });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LIVENESS_CHECK_FAILED");
  expect(attempts).toBe(5);
});

test("corrupt deploy-index halts with deploy-index code", async () => {
  const fixture = await createFixture("deploy-index-corrupt");
  await mkdir(path.join(fixture.networkRoot, "09-network"), { recursive: true });
  await writeFile(path.join(fixture.networkRoot, "09-network", "deploy-index.json"), "{");
  const run = {
    handoff: { inputs: { site_id: "site-1", network_root: fixture.networkRoot, ledger_path: fixture.ledgerPath } },
    config: { network_id: "test-network-2026-q2" },
    startedAt: "2026-05-09T00:00:00.000Z",
  } as Parameters<typeof updateDeployIndex>[0];
  const log = {
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: "project-site-1",
    cf_worker_name: "project-site-1",
    live_url: "https://site-1.example.test/",
  } as Parameters<typeof updateDeployIndex>[2];
  await expect(updateDeployIndex(run, "site-1/09-deploy/deploy_log.json", log)).rejects.toThrow("DEPLOY_INDEX_CORRUPTED");
});

test("liveness rejects non-html success responses", async () => {
  const fixture = await createFixture("liveness-non-html");
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      if (url.includes("/workers/scripts")) {
        return new Response(JSON.stringify({ success: true, result: [], errors: [], messages: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
  });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("LIVENESS_HTTP_ERROR");
});

test("atomic ledger updates preserve concurrent different-site patches", async () => {
  const fixture = await createFixture("ledger-concurrent-sites");
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<Record<string, unknown>> };
  ledger.sites.push({
    ...ledger.sites[0],
    site_id: "site-2",
    artifact_root: "seo/satellite-network/test-network-2026-q2/site-2",
  });
  await writeFile(fixture.ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
  await Promise.all([
    updateLedgerAtomic(fixture.ledgerPath, (current) => updateSite(transitionSite(current, "site-1", "deploying", "2026-05-09T00:00:01.000Z"), "site-1", { cf_hosting_label: "pool-a" }, "2026-05-09T00:00:01.000Z")),
    updateLedgerAtomic(fixture.ledgerPath, (current) => updateSite(transitionSite(current, "site-2", "deploying", "2026-05-09T00:00:02.000Z"), "site-2", { cf_hosting_label: "pool-b" }, "2026-05-09T00:00:02.000Z")),
  ]);
  const updated = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ site_id: string; cf_hosting_label?: string }> };
  expect(updated.sites.find((site) => site.site_id === "site-1")?.cf_hosting_label).toBe("pool-a");
  expect(updated.sites.find((site) => site.site_id === "site-2")?.cf_hosting_label).toBe("pool-b");
});

test("deploy-index updates preserve concurrent site entries", async () => {
  const fixture = await createFixture("deploy-index-concurrent");
  const makeRun = (siteId: string) => ({
    handoff: {
      inputs: {
        site_id: siteId,
        network_root: fixture.networkRoot,
        ledger_path: fixture.ledgerPath,
      },
    },
    config: { network_id: "test-network-2026-q2" },
    startedAt: "2026-05-09T00:00:00.000Z",
  }) as Parameters<typeof updateDeployIndex>[0];
  const makeLog = (siteId: string) => ({
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: `project-${siteId}`,
    cf_worker_name: `project-${siteId}`,
    live_url: `https://${siteId}.example.test/`,
  }) as Parameters<typeof updateDeployIndex>[2];
  await Promise.all([
    updateDeployIndex(makeRun("site-1"), "site-1/09-deploy/deploy_log.json", makeLog("site-1")),
    updateDeployIndex(makeRun("site-2"), "site-2/09-deploy/deploy_log.json", makeLog("site-2")),
  ]);
  const index = JSON.parse(await readFile(path.join(fixture.networkRoot, "09-network", "deploy-index.json"), "utf8")) as { sites: Array<{ site_id: string }> };
  expect(index.sites.map((site) => site.site_id).sort()).toEqual(["site-1", "site-2"]);
});

test("deploy-index update upgrades legacy Pages rows before Workers write", async () => {
  const fixture = await createFixture("deploy-index-legacy-pages-upgrade");
  await mkdir(path.join(fixture.networkRoot, "09-network"), { recursive: true });
  await writeFile(path.join(fixture.networkRoot, "09-network", "deploy-index.json"), `${JSON.stringify({
    _schema_version: "1.0.0",
    network_id: "test-network-2026-q2",
    updated_at: "2026-05-09T00:00:00.000Z",
    sites: [{
      site_id: "site-1",
      state: "live",
      cf_hosting_label: "pool-a",
      cf_account_id: "acc-1",
      cf_pages_project_name: "test-network-2026-q2-site-1",
      live_url: "https://site-1.example.test/",
      deploy_log_path: "site-1/09-deploy/deploy_log.json",
    }],
  }, null, 2)}\n`);
  const run = {
    handoff: {
      inputs: {
        site_id: "site-2",
        network_root: fixture.networkRoot,
        ledger_path: fixture.ledgerPath,
      },
    },
    config: { network_id: "test-network-2026-q2" },
    startedAt: "2026-05-09T00:00:01.000Z",
  } as Parameters<typeof updateDeployIndex>[0];
  const log = {
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-2",
    live_url: "https://site-2.example.test/",
  } as Parameters<typeof updateDeployIndex>[2];

  await updateDeployIndex(run, "site-2/09-deploy/deploy_log.json", log);

  const index = JSON.parse(await readFile(path.join(fixture.networkRoot, "09-network", "deploy-index.json"), "utf8")) as {
    _schema_version: string;
    sites: Array<{ site_id: string; hosting_platform: string; cf_pages_project_name: string | null; cf_worker_name: string | null }>;
  };
  expect(index._schema_version).toBe("1.1.0");
  expect(index.sites.find((site) => site.site_id === "site-1")).toMatchObject({
    hosting_platform: "cloudflare_pages",
    cf_pages_project_name: "test-network-2026-q2-site-1",
    cf_worker_name: null,
  });
  expect(index.sites.find((site) => site.site_id === "site-2")).toMatchObject({
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-2",
  });
  expect(validateWithSchema(deployIndexSchema, index)).toBe(true);
});

test("deploy-index update rejects unsupported schema versions", async () => {
  const fixture = await createFixture("deploy-index-unsupported-version");
  await mkdir(path.join(fixture.networkRoot, "09-network"), { recursive: true });
  await writeFile(path.join(fixture.networkRoot, "09-network", "deploy-index.json"), `${JSON.stringify({
    _schema_version: "9.9.9",
    network_id: "test-network-2026-q2",
    updated_at: "2026-05-09T00:00:00.000Z",
    sites: [{
      site_id: "site-1",
      state: "live",
      cf_hosting_label: "pool-a",
      cf_account_id: "acc-1",
      cf_pages_project_name: "test-network-2026-q2-site-1",
      live_url: "https://site-1.example.test/",
      deploy_log_path: "site-1/09-deploy/deploy_log.json",
    }],
  }, null, 2)}\n`);
  const run = {
    handoff: {
      inputs: {
        site_id: "site-2",
        network_root: fixture.networkRoot,
        ledger_path: fixture.ledgerPath,
      },
    },
    config: { network_id: "test-network-2026-q2" },
    startedAt: "2026-05-09T00:00:01.000Z",
  } as Parameters<typeof updateDeployIndex>[0];
  const log = {
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-2",
    live_url: "https://site-2.example.test/",
  } as Parameters<typeof updateDeployIndex>[2];

  await expect(updateDeployIndex(run, "site-2/09-deploy/deploy_log.json", log)).rejects.toThrow("DEPLOY_INDEX_CORRUPTED");
});

test("pitch deploy to matching workers.dev host enables workers_dev and clears routes", async () => {
  const fixture = await createFixture("pitch-workers-dev-match");
  const pitchRoot = path.join(fixture.root, "pitch", "wd-match");
  const handoffPath = path.join(fixture.root, "pitch-wd-match-handoff.json");
  await mkdir(pitchRoot, { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h6",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "wd-match",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subdomain",
      target_project_name: "tamdoma-wd-pitch",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "tamdoma-wd-pitch.acme.workers.dev",
      cf_workers_compatibility_date: "2026-07-01",
    },
    outputs: {
      log_path: path.join(pitchRoot, "deploy", "done.log"),
    },
  }, null, 2)}\n`);
  const log = await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  expect(log.pitch_id).toBe("wd-match");
  expect(log.live_url).toBe("https://tamdoma-wd-pitch.acme.workers.dev/");
  const wranglerConfig = JSON.parse(await readFile(path.join(pitchRoot, "deploy", "wrangler.jsonc"), "utf8")) as {
    workers_dev: boolean;
    routes: Array<{ pattern: string; custom_domain: boolean }>;
  };
  expect(wranglerConfig.workers_dev).toBe(true);
  expect(wranglerConfig.routes).toEqual([]);
});

test("pitch deploy to custom-domain host keeps workers_dev false with custom route", async () => {
  const fixture = await createFixture("pitch-custom-domain");
  const pitchRoot = path.join(fixture.root, "pitch", "custom-domain");
  const handoffPath = path.join(fixture.root, "pitch-custom-domain-handoff.json");
  await mkdir(pitchRoot, { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h7",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "custom-domain",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subdomain",
      target_project_name: "tamdoma-wd-pitch",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "reports-wd.example.test",
      cf_workers_compatibility_date: "2026-07-01",
    },
    outputs: {
      log_path: path.join(pitchRoot, "deploy", "done.log"),
    },
  }, null, 2)}\n`);
  const log = await withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath));
  expect(log.pitch_id).toBe("custom-domain");
  expect(log.live_url).toBe("https://reports-wd.example.test/");
  const wranglerConfig = JSON.parse(await readFile(path.join(pitchRoot, "deploy", "wrangler.jsonc"), "utf8")) as {
    workers_dev: boolean;
    routes: Array<{ pattern: string; custom_domain: boolean }>;
  };
  expect(wranglerConfig.workers_dev).toBe(false);
  expect(wranglerConfig.routes).toEqual([{ pattern: "reports-wd.example.test", custom_domain: true }]);
});

test("pitch deploy rejects workers.dev host whose first label differs from project name", async () => {
  const fixture = await createFixture("pitch-workers-dev-mismatch");
  const pitchRoot = path.join(fixture.root, "pitch", "wd-mismatch");
  const handoffPath = path.join(fixture.root, "pitch-wd-mismatch-handoff.json");
  await mkdir(pitchRoot, { recursive: true });
  await writeFile(path.join(pitchRoot, "index.html"), '<!doctype html><html><head><meta name="robots" content="noindex,nofollow"><title>Pitch</title></head><body></body></html>');
  await writeFile(path.join(pitchRoot, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");
  await writeFile(handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    id: "pages-deploy-core-h8",
    inputs: {
      deploy_mode: "pitch",
      pitch_id: "wd-mismatch",
      pitch_root: pitchRoot,
      pitch_deploy_mode: "subdomain",
      target_project_name: "tamdoma-wd-pitch",
      hosting_account_label: "pool-a",
      cf_account_id_env: "CF_TEST_ACCOUNT_ID",
      cf_api_token_env: "CF_TEST_API_TOKEN",
      target_host: "other-name.acme.workers.dev",
      cf_workers_compatibility_date: "2026-07-01",
    },
    outputs: {
      log_path: path.join(pitchRoot, "deploy", "done.log"),
    },
  }, null, 2)}\n`);
  await expect(withFixtureWranglerRoot(fixture, () => runPerPitchDeploy(handoffPath))).rejects.toThrow("INVALID_HANDOFF");
  expect(existsSync(path.join(pitchRoot, "deploy", "wrangler.jsonc"))).toBe(false);
});

// url-serving leaf (brief criterion 1): the satellite caller emits
// html_handling "drop-trailing-slash" while the shared writer's unset input
// keeps pitch and the Workers deploy skill byte-identical.
test("satellite wrangler config carries drop-trailing-slash assets handling", async () => {
  const fixture = await createRendererFixture("url-serving-config", { dryRun: true });
  await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const config = JSON.parse(await readFile(path.join(fixture.siteRoot, "09-deploy", "wrangler.jsonc"), "utf8")) as {
    routes: Array<{ pattern: string; custom_domain: boolean }>;
    workers_dev: boolean;
    assets: Record<string, string>;
  };
  expect(config.assets).toEqual({
    directory: path.join(fixture.siteRoot, "07-build", "dist"),
    not_found_handling: "404-page",
    html_handling: "drop-trailing-slash",
  });
  expect(config.routes).toEqual([{ pattern: "site-1.example.test", custom_domain: true }]);
  expect(config.workers_dev).toBe(false);
  // The unset input emits no html_handling: pitch and dev-cf-workers-deploy
  // callers pass nothing and stay byte-identical.
  const unset = renderWorkersStaticAssetsConfig({
    workerName: "probe",
    compatibilityDate: "2026-06-14",
    assetsDirectory: "/tmp/dist",
    customDomains: [],
    workersDev: true,
  });
  expect("html_handling" in unset.assets).toBe(false);
  expect(unset.assets).toEqual({ directory: "/tmp/dist", not_found_handling: "404-page" });
});

// url-serving leaf (brief criterion 5): a two-page emitted site lets the
// smoke URL be told apart from the liveness fetch of "/".
const SMOKED_PAGES: Record<string, string> = {
  "/": '<!doctype html><title>site-1</title><link rel="canonical" href="https://site-1.example.test/"><a href="/about">About</a>',
  "/about": '<!doctype html><title>about</title><link rel="canonical" href="https://site-1.example.test/about"><a href="/">Home</a>',
};

const writeSmokedSite = async (fixture: Fixture): Promise<void> => {
  const dist = path.join(fixture.siteRoot, "07-build", "dist");
  await mkdir(path.join(dist, "about"), { recursive: true });
  await writeFile(path.join(dist, "index.html"), SMOKED_PAGES["/"]);
  await writeFile(path.join(dist, "about", "index.html"), SMOKED_PAGES["/about"]);
  await writeFile(
    path.join(dist, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + '  <url><loc>https://site-1.example.test/</loc></url>\n'
      + '  <url><loc>https://site-1.example.test/about</loc></url>\n'
      + '</urlset>\n',
  );
  const distHash = await treeHash(dist, []);
  await writeFile(path.join(fixture.siteRoot, BUILD_REPORT_PATH), `${JSON.stringify({ output_dist_hash: distHash }, null, 2)}\n`);
  await writeBuildRecord(fixture.siteRoot, {
    _schema_version: "1.0.0",
    site_id: "site-1",
    renderer_version: "1.0.0",
    site_url: "https://site-1.example.test",
    dist_tree_hash: distHash,
    input_hashes: await currentBuildInputHashes(fixture.siteRoot),
  });
  await updateNetworkLedger(fixture.ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [
      {
        phase: "site-render",
        site_id: "site-1",
        started_at: "2026-05-09T00:00:00.000Z",
        completed_at: "2026-05-09T00:00:01.000Z",
        status: "completed",
        input_hash: "",
        output_hash: distHash,
        deliverables: [],
        error: null,
      },
    ],
  }));
};

// Local HTTP answers for the deployed site: 200 with the emitted bytes per
// path, or the given override. requests records site-host fetches so smoke
// coverage is observable.
const serveSmokedSite = (overrides: Record<string, { status: number; html?: string; location?: string }> = {}) => {
  const requests: string[] = [];
  globalThis.fetch = laneFetch(async (input: RequestInfo | URL) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname === "api.cloudflare.com") {
      if (url.pathname.includes("/workers/scripts")) {
        const count = Number(process.env.WRANGLER_PROJECT_COUNT ?? "0");
        return new Response(JSON.stringify({ success: true, result: Array.from({ length: count }, (_, index) => ({ id: `existing-${index}` })) }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
    }
    if (url.hostname !== "site-1.example.test") return new Response("unexpected host", { status: 500 });
    requests.push(url.pathname);
    const override = overrides[url.pathname];
    if (override !== undefined) {
      return new Response(override.html ?? "", {
        status: override.status,
        headers: { "content-type": "text/html", ...(override.location === undefined ? {} : { location: override.location }) },
      });
    }
    const html = SMOKED_PAGES[url.pathname];
    if (html === undefined) return new Response("missing", { status: 404 });
    return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
  });
  return requests;
};

const deployErrorAt = async (siteRoot: string): Promise<{ error_code: string; error_message: string } | null> => {
  for (const entry of await readdir(siteRoot)) {
    if (!entry.startsWith("09-deploy")) continue;
    const text = await readFile(path.join(siteRoot, entry, "deploy_error.json"), "utf8").catch(() => null);
    if (text !== null) return JSON.parse(text) as { error_code: string; error_message: string };
  }
  return null;
};

// url-serving leaf (brief criterion 5): the per-site success path records
// smoke evidence and a redirecting emitted URL stops it before live.
test("per-site deploy records url smoke evidence and a redirect halts before live", async () => {
  const green = await createRendererFixture("url-smoke-green");
  await writeSmokedSite(green);
  const seen = serveSmokedSite();
  const log = await withFixtureWranglerRoot(green, () => runPerSiteDeploy(green.handoffPath));
  const ledger = JSON.parse(await readFile(green.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(ledger.sites[0].current_state).toBe("live");
  expect(log.url_smoke).toMatchObject({ skipped: false, urls_checked: 2 });
  expect(seen).toContain("/about");

  const red = await createRendererFixture("url-smoke-red");
  await writeSmokedSite(red);
  serveSmokedSite({ "/about": { status: 307, location: "https://site-1.example.test/about" } });
  await expect(withFixtureWranglerRoot(red, () => runPerSiteDeploy(red.handoffPath))).rejects.toThrow("URL_SMOKE_FAILED");
  const redLedger = JSON.parse(await readFile(red.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  // A failed attempt without a pending record resets to its prior state; the
  // success path never reached live.
  expect(redLedger.sites[0].current_state).toBe("domain_ready");
  const deployError = await deployErrorAt(red.siteRoot);
  expect(deployError?.error_code).toBe("URL_SMOKE_FAILED");
  expect(deployError?.error_message).toContain("/about");
  expect(deployError?.error_message).toContain("307");
});

// url-serving leaf (brief criterion 5): a finished attempt's saved receipt is
// reused only with url smoke evidence; without it the smoke reruns.
const seedFinishedAttempt = async (fixture: Fixture, withSmoke: boolean): Promise<DeployPending> => {
  const pending: DeployPending = {
    attempt_id: "attempt-url-smoke",
    prior_state: "domain_ready",
    previous_version_id: null,
    attempted_dist_tree_hash: await treeHash(path.join(fixture.siteRoot, BUILD_DIST_PATH), []),
    attempted_build_record_hash: await buildRecordFileHash(fixture.siteRoot),
    worker_name: "test-network-2026-q2-site-1",
    started_at: "2026-05-09T00:00:00.000Z",
    uploaded_version_id: null,
  };
  await mkdir(path.join(fixture.siteRoot, "09-deploy"), { recursive: true });
  await writeFile(path.join(fixture.siteRoot, "09-deploy", "deploy_pending.json"), `${JSON.stringify(pending, null, 2)}\n`);
  const priorLog = {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-prior-url-smoke",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "812cb61d-1f28-499b-a4ff-2dd591675a3c",
    cf_pages_preview_url: null,
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: pending.attempted_dist_tree_hash,
    _deployed_build_record_hash: pending.attempted_build_record_hash,
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://site-1.example.test/", title: "site-1", duration_seconds: 0 },
    ...(withSmoke ? { url_smoke: { skipped: false, urls_checked: 2, duration_seconds: 1 } } : {}),
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  };
  await writeFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), `${JSON.stringify(priorLog, null, 2)}\n`);
  return pending;
};

test("a saved receipt is reused only with url smoke evidence", async () => {
  const evidence = await createRendererFixture("receipt-with-smoke");
  await writeSmokedSite(evidence);
  await seedFinishedAttempt(evidence, true);
  const seenWith = serveSmokedSite();
  await withFixtureWranglerRoot(evidence, () => runSingleSiteDeploy(evidence.handoffPath, { network: true }));
  const withLedger = JSON.parse(await readFile(evidence.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(withLedger.sites[0].current_state).toBe("live");
  expect(seenWith.filter((request) => request === "/about")).toHaveLength(0);

  const missing = await createRendererFixture("receipt-without-smoke");
  await writeSmokedSite(missing);
  await seedFinishedAttempt(missing, false);
  const seenWithout = serveSmokedSite({ "/about": { status: 307, location: "https://site-1.example.test/about" } });
  await expect(withFixtureWranglerRoot(missing, () => runSingleSiteDeploy(missing.handoffPath, { network: true }))).rejects.toThrow("URL_SMOKE_FAILED");
  expect(seenWithout).toContain("/about");
  const withoutLedger = JSON.parse(await readFile(missing.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  expect(withoutLedger.sites[0].current_state).toBe("deploying");
  expect(existsSync(path.join(missing.siteRoot, "09-deploy", "deploy_pending.json"))).toBe(true);
  // The reconcile half of this gate is proven in redeploy-reconcile.test.ts
  // through the offline deployment harness, which can answer deployments
  // status from world state.
});

// url-serving leaf (brief criterion 5): a saved liveness follow-up rerun also
// runs the smoke before reaching live.
test("the liveness follow-up rerun runs the smoke before live", async () => {
  const fixture = await createRendererFixture("follow-up-smoke");
  await writeSmokedSite(fixture);
  await mkdir(path.join(fixture.siteRoot, "09-deploy"), { recursive: true });
  const skippedLog = {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-prior-skipped",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "812cb61d-1f28-499b-a4ff-2dd591675a3c",
    cf_pages_preview_url: null,
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: await treeHash(path.join(fixture.siteRoot, BUILD_DIST_PATH), []),
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: true, reason: "operator requested liveness follow-up" },
    url_smoke: { skipped: true, reason: "operator requested liveness follow-up" },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  };
  await writeFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), `${JSON.stringify(skippedLog, null, 2)}\n`);
  await updateNetworkLedger(fixture.ledgerPath, (ledger) => ({
    ...ledger,
    sites: ledger.sites.map((site) => ({ ...site, current_state: "deploying" })),
    phase_log: [...ledger.phase_log, {
      phase: "09-deploy",
      site_id: "site-1",
      started_at: "2026-05-09T00:00:00.000Z",
      completed_at: "2026-05-09T00:00:01.000Z",
      status: "failed",
      input_hash: "",
      output_hash: "",
      deliverables: [],
      error: "LIVENESS_SKIPPED",
    }],
  }));
  serveSmokedSite({ "/about": { status: 307, location: "https://site-1.example.test/about" } });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toThrow("URL_SMOKE_FAILED");
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: Array<{ current_state: string }> };
  // The follow-up failure resets to the attempt's prior state, never live.
  expect(ledger.sites[0].current_state).toBe("domain_ready");
});

// Criterion 5: maybeHashIdenticalUpdate is the one smoke path with no
// liveness before it. With public DNS answering NXDOMAIN the resolve fails
// under LIVENESS_SETTLE_TIMEOUT, never URL_SMOKE_FAILED.
test("a hash-identical update halts LIVENESS_SETTLE_TIMEOUT on a failed resolve", async () => {
  const fixture = await createRendererFixture("hash-identical-settle");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8")) as { infrastructure: Record<string, unknown> };
  config.infrastructure.liveness_settle_timeout_sec = 0;
  await writeFile(fixture.configPath, `${JSON.stringify(config, null, 2)}\n`);
  const distHash = await treeHash(path.join(fixture.siteRoot, BUILD_DIST_PATH), []);
  await mkdir(path.join(fixture.siteRoot, "09-deploy"), { recursive: true });
  const receipt = {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-prior-live",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "812cb61d-1f28-499b-a4ff-2dd591675a3c",
    cf_pages_preview_url: null,
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: distHash,
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://site-1.example.test/", title: "site-1", duration_seconds: 0 },
    url_smoke: { skipped: false, urls_checked: 1, duration_seconds: 1 },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  };
  await writeFile(path.join(fixture.siteRoot, "09-deploy", "deploy_log.json"), `${JSON.stringify(receipt, null, 2)}\n`);
  await updateNetworkLedger(fixture.ledgerPath, (ledger) => ({
    ...ledger,
    sites: ledger.sites.map((site) => ({ ...site, current_state: "live" })),
    update_cycles: [{
      cycle_id: "cycle-1",
      opened_at: "2026-05-09T00:00:00.000Z",
      sites: [{
        site_id: "site-1",
        suggestions_sha256: "a".repeat(64),
        baseline_revision: "b".repeat(64),
        baseline_dist_tree_hash: distHash,
        ideas: [],
        state: "open",
      }],
      gate_intent: null,
    }],
  }));
  lookupImpl = async () => { throw new Error("OS resolver must not be called"); };
  dohImpl = () => ({ status: 3, addresses: [] });
  const error = await withFixtureWranglerRoot(fixture, () => runSingleSiteDeploy(fixture.handoffPath, { network: true })).then(
    () => { throw new Error("expected a halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("LIVENESS_SETTLE_TIMEOUT");
  expect(error.message).not.toContain("URL_SMOKE_FAILED");
  expect(lookupCalls).toBe(0);
  // A zero settle budget halts before any query launches (B-F1).
  expect(dohCalls).toBe(0);
});

// pages-wrangler-home leaf (brief criteria 1-3): the pages lane resolves
// wrangler only at <root>/.claude/tools/pages-wrangler/node_modules/.bin,
// never PATH and never the site root .bin. Fixtures bind the tool root
// in-process via TAMDOMA_WRANGLER_ROOT; the env-unset case binds repoRoot()
// through setRepoRootOverride instead. A planted PATH decoy proves the
// fake, not PATH, ran.

test("wrangler runs the tool-folder binary with a wrangler-free PATH", async () => {
  const fixture = await createFixture("wrangler-local-bin");
  const decoyWranglerDir = await plantDecoy(fixture.root, "wrangler");
  // A bare `bun` in the wrapper hits this decoy first on PATH: on hosts where
  // bun is not /usr/bin/bun that is the defect this criterion pins. The decoy
  // dir is prepended because extraDirs land after /usr/bin.
  const decoyBunDir = await plantDecoy(fixture.root, "bun");
  process.env.PATH = [decoyBunDir, pathWithoutWrangler([decoyWranglerDir])].join(path.delimiter);
  expect(process.env.PATH.split(path.delimiter)[0]).toBe(decoyBunDir);
  await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const calls = (await readFile(fixture.wranglerCallsPath, "utf8")).trim().split("\n");
  expect(calls[0]).toBe("--version");
  expect(calls.some((line) => line.startsWith("deploy "))).toBe(true);
  expect(existsSync(path.join(fixture.root, "decoy-wrangler-was-called"))).toBe(false);
  expect(existsSync(path.join(fixture.root, "decoy-bun-was-called"))).toBe(false);
});

test("unset TAMDOMA_WRANGLER_ROOT resolves the repo tool folder, not the root .bin or PATH", async () => {
  const fixture = await createFixture("wrangler-env-unset");
  // A root .bin fake reporting a different version: the old project-local
  // resolution would pass preflight on it, so its marker also proves the
  // root .bin was never spawned.
  const rootBinDir = path.join(fixture.root, "node_modules", ".bin");
  await mkdir(rootBinDir, { recursive: true });
  const rootDecoy = path.join(rootBinDir, "wrangler");
  const rootMarker = path.join(fixture.root, "root-bin-was-called");
  await writeFile(rootDecoy, `#!/usr/bin/env sh\necho root-bin > "${rootMarker}"\nprintf 'wrangler 9.9.9\n'\n`);
  await chmod(rootDecoy, 0o755);
  const decoyWranglerDir = await plantDecoy(fixture.root, "wrangler");
  process.env.PATH = [decoyWranglerDir, pathWithoutWrangler()].join(path.delimiter);
  delete process.env.TAMDOMA_WRANGLER_ROOT;
  setRepoRootOverride(fixture.root);
  try {
    await runPerSiteDeploy(fixture.handoffPath);
  } finally {
    resetRepoRootCache();
  }
  const calls = (await readFile(fixture.wranglerCallsPath, "utf8")).trim().split("\n");
  expect(calls[0]).toBe("--version");
  expect(calls.some((line) => line.startsWith("deploy "))).toBe(true);
  expect(existsSync(path.join(fixture.root, "decoy-wrangler-was-called"))).toBe(false);
  expect(existsSync(rootMarker)).toBe(false);
});

test("preflight halts WRANGLER_NOT_INSTALLED naming the project-local path", async () => {
  const fixture = await createFixture("wrangler-missing", { wrangler: { kind: "none" } });
  try {
    await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
    expect(halt.message).toContain(path.join(fixture.binDir, "wrangler"));
    // The fixture tool folder ships no manifest, so no install runs and the
    // halt names the missing package.json instead of an install command.
    expect(halt.message).toContain(path.join(pagesWranglerToolDir(fixture.root), "package.json"));
    expect(halt.message).not.toContain("bun install");
  }
});

test("preflight halts WRANGLER_VERSION_MISMATCH on a wrong local version", async () => {
  const fixture = await createFixture("wrangler-wrong-version", { wrangler: { kind: "static", stdout: "wrangler 9.9.9\n" } });
  try {
    await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(halt.code).toBe("WRANGLER_VERSION_MISMATCH");
    expect(halt.context.expected).toBe("4.54.0");
    expect(halt.context.actual).toBe("9.9.9");
    expect(halt.message).toContain(path.join(pagesWranglerToolDir(fixture.root), "package.json"));
    expect(halt.message).not.toContain("bun install");
  }
});

test("preflight rejects a version containing the pinned version", async () => {
  const fixture: Fixture = await createFixture("wrangler-containing-version", { wrangler: { kind: "static", stdout: "wrangler 14.54.0\n" } });
  await expect(withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath))).rejects.toMatchObject({
    code: "WRANGLER_VERSION_MISMATCH",
    context: { expected: "4.54.0", actual: "14.54.0" },
  });
});

test("preflight halts WRANGLER_VERSION_MISMATCH carrying stderr and exit code", async () => {
  const fixture = await createFixture("wrangler-failed", { wrangler: { kind: "static", stdout: "", stderr: "wrangler exploded", exit: 3 } });
  try {
    await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(halt.code).toBe("WRANGLER_VERSION_MISMATCH");
    expect(halt.message).toContain("wrangler exploded");
    expect(halt.message).toContain(path.join(pagesWranglerToolDir(fixture.root), "package.json"));
    expect(halt.message).not.toContain("bun install");
    expect(halt.context.exit_code).toBe(3);
  }
});

// wrangler-self-install criteria 2 and 3: a non-ok probe with a manifest
// present runs one installer call and re-probes. With no manifest the halt
// names package.json without calling the installer.
const writeToolManifest = async (fixture: Fixture): Promise<string> => {
  const toolDir = pagesWranglerToolDir(fixture.root);
  await writeFile(path.join(toolDir, "package.json"), '{"private": true, "devDependencies": {"wrangler": "4.54.0"}}\n');
  return toolDir;
};

const recordingInstaller = (calls: string[], exitCode: number, output: string) =>
  (root: string): { exitCode: number; output: string } => {
    calls.push(root);
    return { exitCode, output };
  };

test("install on a missing wrangler runs the installer then halts WRANGLER_NOT_INSTALLED with its output", async () => {
  const fixture = await createFixture("self-install-missing", { wrangler: { kind: "none" } });
  const toolDir = await writeToolManifest(fixture);
  const calls: string[] = [];
  try {
    await withFixtureWranglerRoot(fixture, () =>
      assertWranglerVersion("4.54.0", recordingInstaller(calls, 1, "install exploded")));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(calls).toEqual([toolDir]);
    expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
    // Criterion 2: the one halt carries the expected pin and that the second
    // probe reported no version, not just the install output.
    expect(halt.context.expected).toBe("4.54.0");
    expect(halt.context.actual).toBeNull();
    expect(halt.message).toContain("install exploded");
    expect(halt.message).toContain(path.join(fixture.binDir, "wrangler"));
    expect(halt.message).toContain("no version reported");
    expect(halt.message).toContain("bun install --frozen-lockfile --cwd " + toolDir);
  }
});

test("install on a version mismatch runs the installer then halts WRANGLER_VERSION_MISMATCH with versions and output", async () => {
  const fixture = await createFixture("self-install-mismatch", { wrangler: { kind: "static", stdout: "wrangler 9.9.9\n" } });
  const toolDir = await writeToolManifest(fixture);
  const calls: string[] = [];
  try {
    await withFixtureWranglerRoot(fixture, () =>
      assertWranglerVersion("4.54.0", recordingInstaller(calls, 1, "install exploded")));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(calls).toEqual([toolDir]);
    expect(halt.code).toBe("WRANGLER_VERSION_MISMATCH");
    expect(halt.context.expected).toBe("4.54.0");
    expect(halt.context.actual).toBe("9.9.9");
    expect(halt.message).toContain("install exploded");
    expect(halt.message).toContain("bun install --frozen-lockfile --cwd " + toolDir);
  }
});

test("install on a crashed wrangler runs the installer then halts WRANGLER_VERSION_MISMATCH with probe stderr and output", async () => {
  const fixture = await createFixture("self-install-failed", { wrangler: { kind: "static", stdout: "", stderr: "wrangler exploded", exit: 3 } });
  const toolDir = await writeToolManifest(fixture);
  const calls: string[] = [];
  try {
    await withFixtureWranglerRoot(fixture, () =>
      assertWranglerVersion("4.54.0", recordingInstaller(calls, 1, "install exploded")));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(calls).toEqual([toolDir]);
    expect(halt.code).toBe("WRANGLER_VERSION_MISMATCH");
    expect(halt.context.exit_code).toBe(3);
    expect(halt.context.expected).toBe("4.54.0");
    expect(halt.context.actual).toBeNull();
    expect(halt.message).toContain("wrangler exploded");
    expect(halt.message).toContain("install exploded");
    expect(halt.message).toContain("no version reported");
    expect(halt.message).toContain("bun install --frozen-lockfile --cwd " + toolDir);
  }
});

// B's F4 repair evidence: a failed Bun install whose post-install cleanup
// also fails must carry both errors in the halt — today the cleanup catch
// returns only the rm error and drops Bun's captured output
// (check-review-b-post-install-output). A trusted file: dep's postinstall
// makes the failure deterministic with no registry: it chmods node_modules
// read-only and exits 1, so bun install fails and rmSync hits EACCES.
test("a failed install whose cleanup also fails carries both the bun output and the removal error", async () => {
  const fixture = await createFixture("self-install-combined-failure", { wrangler: { kind: "none" } });
  const toolDir = pagesWranglerToolDir(fixture.root);
  await mkdir(path.join(toolDir, "dep-x"), { recursive: true });
  await writeFile(path.join(toolDir, "dep-x", "package.json"), '{"name": "dep-x", "version": "1.0.0", "scripts": {"postinstall": "chmod 0555 .. && exit 1"}}\n');
  await writeFile(path.join(toolDir, "package.json"), '{"private": true, "dependencies": {"dep-x": "file:./dep-x"}, "trustedDependencies": ["dep-x"]}\n');
  const lock = Bun.spawnSync({ cmd: [process.execPath, "install", "--lockfile-only", "--cwd", toolDir], stdout: "pipe", stderr: "pipe" });
  expect(lock.exitCode).toBe(0);
  const nm = path.join(toolDir, "node_modules");
  try {
    await withFixtureWranglerRoot(fixture, () => assertWranglerVersion("4.54.0"));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
    // Both halves of the failure: the captured bun install output and the
    // rmSync error, in one halt.
    expect(halt.message).toContain("postinstall script");
    expect(halt.message).toContain("node_modules");
    expect(halt.message).toContain("bun install --frozen-lockfile --cwd " + toolDir);
  } finally {
    if (existsSync(nm)) await chmod(nm, 0o755);
  }
});

// B's F2 repair evidence: a read-only tool node_modules makes the installer's
// rmSync throw a raw EACCES today (check-review-b-real-cleanup-failure). The
// run must end in the typed halt carrying the removal error, not an untyped
// Error that skips the per-site failure recording.
test("a removal failure during self-install ends in the deploy halt carrying the error", async () => {
  const fixture = await createFixture("self-install-removal-eacces", { wrangler: { kind: "none" } });
  const toolDir = await writeToolManifest(fixture);
  const nm = path.join(toolDir, "node_modules");
  await chmod(nm, 0o555);
  try {
    await withFixtureWranglerRoot(fixture, () => assertWranglerVersion("4.54.0"));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
    expect(halt.context.expected).toBe("4.54.0");
    expect(halt.context.actual).toBeNull();
    expect(halt.message).toContain("no version reported");
    expect(halt.message).toContain("node_modules");
    expect(halt.message).toContain("bun install --frozen-lockfile --cwd " + toolDir);
  } finally {
    await chmod(nm, 0o755);
  }
});

test("a successful install still halts when the new Wrangler reports the wrong pin", async () => {
  const fixture = await createFixture("self-install-success-wrong-pin", { wrangler: { kind: "none" } });
  const toolDir = await writeToolManifest(fixture);
  const calls: string[] = [];
  await expect(withFixtureWranglerRoot(fixture, () =>
    assertWranglerVersion("4.54.0", async (root: string): Promise<{ exitCode: number; output: string }> => {
      calls.push(root);
      await writeFile(path.join(fixture.binDir, "wrangler"), "#!/bin/sh\nprintf 'wrangler 9.9.9\\n'\n", { mode: 0o755 });
      return { exitCode: 0, output: "installed wrangler 9.9.9" };
    }))).rejects.toMatchObject({
    code: "WRANGLER_VERSION_MISMATCH",
    context: { expected: "4.54.0", actual: "9.9.9" },
    message: expect.stringContaining("installed wrangler 9.9.9"),
  });
  expect(calls).toEqual([toolDir]);
});

test("a tool folder without package.json makes no install call and halts naming the missing package.json", async () => {
  const fixture = await createFixture("self-install-no-manifest", { wrangler: { kind: "none" } });
  const calls: string[] = [];
  try {
    await withFixtureWranglerRoot(fixture, () =>
      assertWranglerVersion("4.54.0", recordingInstaller(calls, 0, "unexpected install")));
    throw new Error("expected DeployHalt");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    const halt = error as DeployHalt;
    expect(calls).toHaveLength(0);
    expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
    expect(halt.message).toContain(path.join(pagesWranglerToolDir(fixture.root), "package.json"));
    expect(halt.message).not.toContain("bun install");
  }
});

test("dry run touches no wrangler binary", async () => {
  const fixture = await createFixture("wrangler-dry", { dryRun: true, wrangler: { kind: "none" } });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  expect(log.dry_run).toBe(true);
  expect(log.wrangler_invocations.length).toBeGreaterThan(0);
  expect(existsSync(path.join(fixture.binDir, "wrangler"))).toBe(false);
});

// test-path-fixes criterion 4: every generated wrangler wrapper invokes the
// bun that runs the suite by quoted absolute path, from one shared builder,
// and keeps its own prefix lines. The source scan pins the shared builder:
// neither file may re-bake a bare `bun "..."` invocation.
test("every generated wrapper invokes the running bun by quoted absolute path and keeps its prefixes", async () => {
  const execPath = process.execPath;
  const shTail = `"${execPath}" "${shimPath}" "$@"`;
  const cmdTail = `"${execPath}" "${shimPath}" %*`;
  const readWrapper = async (dir: string, file: string): Promise<string> =>
    readFile(path.join(dir, file), "utf8");
  const expectNoBareBun = (content: string, label: string): void => {
    expect(content.includes('bun "'), `${label} calls a bare bun`).toBe(false);
  };

  const fixture = await createFixture("wrapper-forms");
  const fSh = await readWrapper(fixture.binDir, "wrangler");
  const fCmd = await readWrapper(fixture.binDir, "wrangler.cmd");
  expect(fSh).toContain(`WRANGLER_REPLAY_CASE="\${WRANGLER_REPLAY_CASE:-p1-deploy-first}"`);
  expect(fSh).toContain(`echo "$@" >> "${fixture.wranglerCallsPath}"`);
  expect(fSh).toContain(shTail);
  expect(fCmd).toContain(`echo %* >> "${fixture.wranglerCallsPath}"`);
  expect(fCmd).toContain(cmdTail);
  expectNoBareBun(fSh, "createFixture wrangler");
  expectNoBareBun(fCmd, "createFixture wrangler.cmd");

  const shutdown = await createShutdownFixture("wrapper-forms", { logWranglerCalls: true });
  const sSh = await readWrapper(shutdown.binDir, "wrangler");
  const sCmd = await readWrapper(shutdown.binDir, "wrangler.cmd");
  expect(sSh).toContain(`WRANGLER_REPLAY_CASE="\${WRANGLER_REPLAY_CASE:-p1-deploy-existing}"`);
  expect(sSh).toContain(`echo "$@" >> "${shutdown.wranglerCallsPath}"`);
  expect(sSh).toContain(`cp "$2" "${shutdown.wranglerConfigPath}"`);
  expect(sSh).toContain(shTail);
  expect(sCmd).toContain("set WRANGLER_REPLAY_CASE=p1-deploy-existing");
  expect(sCmd).toContain(cmdTail);
  expectNoBareBun(sSh, "createShutdownFixture wrangler");
  expectNoBareBun(sCmd, "createShutdownFixture wrangler.cmd");

  const written = await createFixture("wrapper-forms-written");
  await writeWranglerWrapper(written, { WRANGLER_DEPLOY_QUOTA: "1" });
  const wSh = await readWrapper(written.binDir, "wrangler");
  const wCmd = await readWrapper(written.binDir, "wrangler.cmd");
  expect(wSh).toContain(`WRANGLER_DEPLOY_QUOTA="1"`);
  expect(wSh).toContain(shTail);
  expect(wCmd).toContain("set WRANGLER_DEPLOY_QUOTA=1");
  expect(wCmd).toContain(cmdTail);
  expectNoBareBun(wSh, "writeWranglerWrapper wrangler");
  expectNoBareBun(wCmd, "writeWranglerWrapper wrangler.cmd");

  // The builder is the single source of the invocation tail: both files call
  // it, and neither re-bakes a `bun "<interp>"` invocation. This file's own
  // test literals make a bare-`bun "` scan self-matching, so the source scan
  // targets the invocation shape: bun followed by an interpolated path.
  const helperSource = await readFile(path.join(import.meta.dir, "_helpers", "site-fixture.ts"), "utf8");
  const testSource = await readFile(fileURLToPath(import.meta.url), "utf8");
  expect(helperSource).toContain("wranglerShimInvocation(");
  expect(helperSource).not.toMatch(/bun\s+["'`]\$\{/);
  expect(testSource).not.toMatch(/bun\s+["'`]\$\{/);
});
