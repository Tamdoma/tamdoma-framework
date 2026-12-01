import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { chromium, request, type APIResponse, type BrowserContext, type Frame, type Page, type Request as PlaywrightRequest } from "@playwright/test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, symlinkSync } from "fs";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { createRequire } from "node:module";
import path from "path";
import { pathToFileURL } from "url";
import { dump, load } from "js-yaml";
import { parse } from "node-html-parser";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import deployHandoffSchema from "../data/deploy-handoff.schema.json";
import precutoverSnapshotSchema from "../data/precutover-snapshot.schema.json";
import projectDeploySchema from "../data/project-deploy.schema.json";
import { assertUploadKitHeadBytes, assertReviewConfig, assertReviewWrapperMatchesKit, assertStaticReviewOffConfig, checkLiveness, createGoLiveReadinessDependencies, declaredAdditionsFor, detectAllNoindexDist, emittedOptionalRoutes, probeReviewWidget, readJoinOffersFile, resolveProjectDeploySchemaFragment, type BringUpDependencies, type JoinBringUpEvidence, type JoinGoLiveEvidence, type JoinPrepEvidence, type OfferEntry, type ReviewDeployDependencies, runBringUp, runGoLive, runJoinBringUp, runJoinGoLive, runJoinPrep, runPrep, runReviewDeploy, verifyDeployedSitemap, type WranglerReviewConfigCandidate, wranglerReviewConfigFromProject } from "../scripts/deploy-core";
import https from "node:https";
import http from "node:http";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { createCfRestClient, type CfRestClient } from "../scripts/libraries/cf-rest";
import { classifyReadiness, collectCustomDomainReadiness, createPublicAddressResolver, createRouteProbe, createTlsProbe, type CustomDomainReadinessDependencies, type ReadinessFacts } from "../scripts/libraries/domain-readiness";
import { createGithubRestClient, type GithubRestClient } from "../scripts/libraries/github-rest";
import { deployModeFor, HUB_CHECK_FILE_NAME, runHubCheck, writeHubCheck, type HubCheckResult } from "../scripts/libraries/hub-check";
import { repoRelativePath, resetRepoRootCache, resolveRepoPathField } from "../../_shared/libraries/repo-paths";
import * as deployCore from "../scripts/deploy-core";
import { logFactsContextForLogPath, readLogFacts } from "../../../hooks/infrastructure/log-facts";
import { openDeclaredOutputWindow } from "../../../hooks/infrastructure/hook-state";
import { normalizeRepoRelative } from "../../../hooks/infrastructure/paths";

const checkoutRoot: string = path.resolve(import.meta.dir, "..", "..", "..", "..");
const fixtureRoots: string[] = [];
import { buildAtCommit, captureSite, compareSites, discardBuildTree, discoverDistRoutes, formKeysFromHtml, normalizeRoute, resolveDistFile, serveDistDir, type DeclaredAdditions, type GateResult, type SiteCapture } from "../scripts/libraries/unchanged-output";
import { commitExactFiles, provisionRepository, pushProductionBranch, resolveTransportRemote, verifyRemoteProductionCommit } from "../scripts/libraries/repo-provision";
import { validateWithSchema } from "../scripts/libraries/json-schema";
import { DeployHalt } from "../scripts/libraries/halt-codes";
import { PROJECT_DEPLOY_OWNED_REGIONS } from "../scripts/libraries/contracts";
import type {
  DeployAccountsRegistry,
  DeployAccount,
  DnsRecord,
  DryRunReviewProbe,
  EmdashConfig,
  GoLiveEvidence,
  OldUrlCheckVerdict,
  ProjectDeployConfig,
  ReviewAbsentProbe,
  ReviewDeployEvidence,
  VerifiedReviewProbe,
} from "../scripts/libraries/contracts";
import { writeJsonAtomic, writeYamlAtomic } from "../../_shared/libraries/atomic-write";
import {
  REVIEW_API_ORIGIN,
  REVIEW_CSP_REQUIREMENTS,
  REVIEW_REQUEST_KINDS,
  REVIEW_RUNTIME_URL,
  REVIEW_SCRIPT_ORIGIN,
  REVIEW_STYLESHEET_ORIGIN,
  REVIEW_WIDGET_URL,
  ReviewCspSyntaxError,
  evaluate,
  evaluatePolicyOccurrences,
  parsePolicy,
} from "../../../../integrations/lens/review-csp-contract";
import { REVIEW_CSP_CASES } from "./review-csp-cases";
import { REVIEW_EVIDENCE_TYPE_ASSERTIONS } from "./review-evidence-types";
import { redact, registerSecret } from "../../_shared/libraries/secret-env";
import { reserveOffer } from "../../dev-build-astro/scripts/reserve-offer";
import { wranglerAnswer, wranglerProc, type CaseSelector, type Inject } from "./wrangler-replay";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
type FetchInput = Parameters<typeof fetch>[0];
type FetchInit = Parameters<typeof fetch>[1];

// Dispatch context for the log-facts reader: seed a window+dispatch whose
// log_path is the deploy action's log, backed by the action's own handoff file
// (createFixture rebinds TAMDOMA_TEST_SPEC_ROOT and CLAUDE_PROJECT_DIR, so seed
// after fixture creation). The handoff's skill field names dev-cf-workers-deploy
// and it has no work.items, so the reader requires units: [].
const seedDeployDispatchContext = (label: string, handoffArg: string, logPath: string): void => {
  const handoffPath = repoRelativePath(handoffArg);
  openDeclaredOutputWindow(normalizeRepoRelative(handoffPath), {
    handoff_path: handoffPath,
    exact_paths: [normalizeRepoRelative(logPath)],
    directory_roots: [],
  }, Date.now(), {
    session_id: `sess-${label}`,
    skill: "dev-cf-workers-deploy",
    log_path: logPath,
  });
};

const logBody = async (logPath: string): Promise<string> =>
  (await readFile(logPath, "utf8")).trimStart();

// Assert the action's log resolves DONE through the dispatch-context reader and
// still carries the DONE\nLog: <evidence> body. Returns the non-null context
// the action's own seeded window resolved to.
const expectDoneFacts = async (logPath: string, evidencePath: string): Promise<void> => {
  const context = logFactsContextForLogPath(logPath);
  expect(context, `no dispatch context resolved for ${logPath}`).not.toBeNull();
  const facts = readLogFacts(logPath, context);
  expect(facts.skill).toBe("dev-cf-workers-deploy");
  expect(facts.outcome).toBe("DONE");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
  const body = await logBody(logPath);
  expect(body).toStartWith("DONE\nLog: ");
  expect(body).toContain(evidencePath);
};

// Assert a handled halt's log resolves FAILED through the dispatch-context
// reader with the HALT/Phase/Error body, and never a DONE log.
const expectFailedFacts = async (logPath: string, code: string): Promise<void> => {
  expect(existsSync(logPath), `no log at ${logPath}`).toBe(true);
  const context = logFactsContextForLogPath(logPath);
  expect(context, `no dispatch context resolved for ${logPath}`).not.toBeNull();
  const facts = readLogFacts(logPath, context);
  expect(facts.skill).toBe("dev-cf-workers-deploy");
  expect(facts.outcome).toBe("FAILED");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
  const body = await logBody(logPath);
  expect(body).toStartWith(`HALT: ${code}:`);
  expect(body).toContain("Phase: ");
  expect(body).toContain(`Error: ${path.join(path.dirname(logPath), "workers-deploy-error.json")}`);
  expect(body.includes("DONE")).toBe(false);
};
// The deploy form-delivery seam defaults to the real check; calls that do not
// inject verifyFormDelivery (dry/unconfirmed/emdash/non-website paths included)
// must stay byte-identical, so in-process imports resolve to this passing fake.
// Tests that exercise the real check spawn the CLI in a subprocess instead.
mock.module("../../_shared/libraries/form-delivery/verify-form-delivery", () => ({
  verifyFormDelivery: async () => ({
    dist_root: "",
    policy_status: "headers" as const,
    pages: [] as string[],
    findings: [] as never[],
    violations: [] as never[],
    aborted_requests: [] as string[],
    skipped_forms: [] as never[],
    limits: "",
  }),
}));

const fixtureFetch = (implementation: (input: FetchInput, init?: FetchInit) => Promise<Response>): typeof fetch => Object.assign(
  implementation,
  { preconnect: originalFetch.preconnect },
);
const originalSpawn = Bun.spawn;
const realSpawn = Bun.spawn;
const originalSleep = Bun.sleep;
const WRANGLER_STD_PIN = ".claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt";
const WRANGLER_EMDASH_PIN = ".claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt";
const MEDIA_EXTENSIONS = ["aac", "flac", "m4a", "m4v", "mov", "mp3", "mp4", "ogg", "opus", "wav", "webm"] as const;
const EXPECTED_MEDIA_PATTERNS: string[] = MEDIA_EXTENSIONS.flatMap((ext) => [`/*.${ext}`, `/*.${ext.toUpperCase()}`]);
const MEDIA_KIT_FILES = ["media-range.mjs", "media-worker.mjs"] as const;

type Fixture = {
  root: string;
  projectRoot: string;
  registryPath: string;
  projectConfigPath: string;
  prepHandoffPath: string;
  bringUpHandoffPath: string;
  reviewDeployHandoffPath: string;
  goLiveHandoffPath: string;
  logsDir: string;
};

type ResolverAddressObservation = {
  resolver_id: string;
  a: string[];
  aaaa: string[];
  error?: string;
  local?: boolean;
  working: boolean;
};

type TlsProbeResult = {
  address: string;
  reachable: boolean;
  verified: boolean;
  error?: string;
  certificate?: { subject: string; san: string[]; issuer: string };
};

type ReadinessDependencyOptions = {
  resolver_entries?: ResolverAddressObservation[];
  probes?: TlsProbeResult[];
  resolve_calls?: string[];
  probe_tls_calls?: Array<{ hostname: string; address: string }>;
  probe_routes_calls?: Array<{ hostname: string; address: string; route_paths: string[]; requests?: string[] }>;
  resolve_verified_address_calls?: string[];
  resolve_verified_address_hosts?: string[];
  route_status?: number;
  route_statuses?: Record<string, number>;
  request_hops?: Record<string, Array<{ status: number; location?: string }>>;
  route_calls?: string[];
  cert_pack_status?: Awaited<ReturnType<CustomDomainReadinessDependencies["certificatePacks"]>>;
  cert_pack_calls?: { count: number };
  probe_tls?: CustomDomainReadinessDependencies["probeTls"];
  probe_routes?: CustomDomainReadinessDependencies["probeRoutes"];
  placeholder_backed?: boolean;
  authoritative_observed_target?: string;
  authoritative_matches_expected?: boolean;
};

type CloudflareRequest = {
  method: string;
  url: string;
  body?: string | null;
};

type ProviderDnsRecord = DnsRecord & {
  meta?: { source: string };
  created_on?: string;
};

type FixtureElement = {
  append: (content: string, options?: { html?: boolean }) => void;
  getAttribute: (name: string) => string | null;
  remove: () => void;
  setAttribute: (name: string, value: string) => void;
};

type FixtureElementHandler = { element: (element: FixtureElement) => void };

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const fixtureAttribute = (tag: string, name: string): string | null => {
  const match = new RegExp(`\\b${escapeRegExp(name)}\\s*=\\s*(["'])(.*?)\\1`, "i").exec(tag);
  return match?.[2] ?? null;
};

const setFixtureAttribute = (tag: string, name: string, value: string): string => {
  const pattern = new RegExp(`(\\b${escapeRegExp(name)}\\s*=\\s*)(["'])(.*?)\\2`, "i");
  return pattern.test(tag)
    ? tag.replace(pattern, `$1"${value}"`)
    : tag.replace(/\s*\/?\>$/, ` ${name}="${value}">`);
};

// This attribute seam is not a Cloudflare HTMLRewriter emulator; policy semantics are tested on reconcilePolicy directly.
class FixtureHtmlRewriter {
  private readonly handlers: Array<{ selector: string; handler: FixtureElementHandler }> = [];

  on(selector: string, handler: FixtureElementHandler): FixtureHtmlRewriter {
    this.handlers.push({ selector, handler });
    return this;
  }

  async transform(response: Response): Promise<Response> {
    let html = await response.text();
    for (const { selector, handler } of this.handlers) {
      const sourceUrl = selector.match(/^script\[src="(.+)"\]$/)?.[1];
      if (sourceUrl !== undefined) {
        const scriptPattern = new RegExp(`<script\\b(?=[^>]*\\bsrc=["']${escapeRegExp(sourceUrl)}["'])[^>]*>[\\s\\S]*?<\\/script>`, "gi");
        html = html.replace(scriptPattern, (script) => {
          let removed = false;
          handler.element({
            append: () => {},
            getAttribute: () => null,
            remove: () => { removed = true; },
            setAttribute: () => {},
          });
          return removed ? "" : script;
        });
        continue;
      }
      if (selector === "meta[http-equiv]") {
        html = html.replace(/<meta\b[^>]*\bhttp-equiv\s*=\s*(["']).*?\1[^>]*>/gi, (tag) => {
          let rewritten = tag;
          handler.element({
            append: () => {},
            getAttribute: (name) => fixtureAttribute(rewritten, name),
            remove: () => {},
            setAttribute: (name, value) => { rewritten = setFixtureAttribute(rewritten, name, value); },
          });
          return rewritten;
        });
        continue;
      }
      handler.element({
        append: (content) => { html = html.replace(`</${selector}>`, `${content}</${selector}>`); },
        getAttribute: () => null,
        remove: () => {},
        setAttribute: () => {},
      });
    }
    return new Response(html, { status: response.status, headers: response.headers });
  }
}

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

const writeYaml = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, dump(value, { lineWidth: 120, noRefs: true }));
};

const compileStrictTypeScriptFixture = async (source: string): Promise<{ exitCode: number; output: string }> => {
  const fixtureDir = await mkdtemp(path.join(tmpdir(), "contracts-negative-"));
  const fixturePath = path.join(fixtureDir, "fixture.ts");
  await writeFile(fixturePath, source);
  const compiler = Bun.spawn([
    "bunx",
    "tsc",
    "--noEmit",
    "--strict",
    "--target",
    "ES2022",
    "--module",
    "ESNext",
    "--moduleResolution",
    "bundler",
    "--skipLibCheck",
    "--esModuleInterop",
    "--types",
    "bun",
    "--pretty",
    "false",
    fixturePath,
  ], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    compiler.exited,
    new Response(compiler.stdout).text(),
    new Response(compiler.stderr).text(),
  ]);
  await rm(fixtureDir, { recursive: true });
  return { exitCode, output: `${stdout}${stderr}` };
};

const defaultResolverEntries = (): ResolverAddressObservation[] => [
  { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
  { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
  { resolver_id: "quad9", a: ["203.0.113.10"], aaaa: [], working: true },
  { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
];

const defaultTlsProbes = (): TlsProbeResult[] => [{
  address: "203.0.113.10",
  reachable: true,
  verified: true,
  certificate: { subject: "www.example.test", san: ["www.example.test"], issuer: "Fixture CA" },
}];

const readinessDependencies = ({
  resolver_entries = defaultResolverEntries(),
  probes = defaultTlsProbes(),
  resolve_calls,
  probe_tls_calls,
  probe_routes_calls,
  resolve_verified_address_calls,
  resolve_verified_address_hosts,
  route_status = 200,
  route_statuses,
  route_calls,
  request_hops,
  cert_pack_status = { status: "available", hosts: ["www.example.test"] },
  cert_pack_calls,
  probe_tls,
  probe_routes,
  placeholder_backed = false,
  authoritative_observed_target,
  authoritative_matches_expected,
}: ReadinessDependencyOptions = {}): CustomDomainReadinessDependencies => ({
  authoritativeDns: async (input: { hostname: string; expected_target: string; zone_id: string; route_paths: string[]; dry_run: boolean }) => ({
    hostname: input.hostname,
    expected_target: input.expected_target,
    observed_target: authoritative_observed_target ?? input.expected_target,
    matches_expected: authoritative_matches_expected ?? true,
    placeholder_backed,
  }),
  resolvePublicAddresses: async (input: { hostname: string; expected_target: string; zone_id: string; route_paths: string[]; dry_run: boolean }) => {
    resolve_calls?.push(input.hostname);
    return resolver_entries;
  },
  probeTls: probe_tls ?? (async (input: { hostname: string; address: string }) => {
    probe_tls_calls?.push({ hostname: input.hostname, address: input.address });
    return probes.find((probe) => probe.address === input.address)
      ?? { address: input.address, reachable: false, verified: false, error: "no fixture probe for address" };
  }),
  probeRoutes: probe_routes ?? (async (input: { hostname: string; address: string; route_paths: string[]; requests?: { url: string }[]; resolveVerifiedAddress: (host: string) => Promise<string | null> }) => {
    probe_routes_calls?.push({ hostname: input.hostname, address: input.address, route_paths: input.route_paths, requests: input.requests?.map((request) => request.url) });
    if (resolve_verified_address_hosts !== undefined && resolve_verified_address_calls !== undefined) {
      for (const host of resolve_verified_address_hosts) {
        resolve_verified_address_calls.push(host);
        await input.resolveVerifiedAddress(host);
      }
    }
    for (const routePath of input.route_paths) route_calls?.push(routePath);
    const readinessRoutes = input.route_paths.map((routePath) => ({ path: routePath, status: route_statuses?.[routePath] ?? route_status }));
    const requestRoutes = (input.requests ?? []).map((request) => {
      const hops = request_hops?.[request.url] ?? [{ status: 200 }];
      return { path: request.url, status: hops.at(-1)?.status ?? 0, hops };
    });
    return [...readinessRoutes, ...requestRoutes];
  }),
  certificatePacks: async () => {
    if (cert_pack_calls !== undefined) cert_pack_calls.count += 1;
    return cert_pack_status;
  },
});

type TlsFixtureOptions = {
  hosts?: string[];
  expired?: boolean;
  handler?: (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => void;
  subdir?: string;
};

type TlsFixture = {
  ca: string;
  port: number;
  close: () => Promise<void>;
};

const runOpenssl = async (args: string[]): Promise<void> => {
  const proc = realSpawn(["openssl", ...args], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  if (exitCode !== 0) throw new Error("openssl " + args.join(" ") + " failed: " + stderr + stdout);
};

const tlsFixture = async (fixture: Fixture, options: TlsFixtureOptions = {}): Promise<TlsFixture> => {
  const hosts = options.hosts ?? ["www.example.test"];
  const expired = options.expired ?? false;
  const subdir = options.subdir ?? (expired ? "tls-expired" : "tls");
  const dir = path.join(fixture.root, subdir);
  await mkdir(dir, { recursive: true });
  const caKey = path.join(dir, "ca.key");
  const caCrt = path.join(dir, "ca.crt");
  if (!existsSync(caKey) || !existsSync(caCrt)) {
    await runOpenssl(["req", "-x509", "-newkey", "rsa:2048", "-keyout", caKey, "-out", caCrt, "-days", "825", "-nodes", "-subj", "/CN=Fixture CA"]);
  }
  const serverKey = path.join(dir, "server.key");
  const serverCsr = path.join(dir, "server.csr");
  const serverCrt = path.join(dir, "server.crt");
  const sanFile = path.join(dir, "san.ext");
  await runOpenssl(["req", "-newkey", "rsa:2048", "-nodes", "-keyout", serverKey, "-out", serverCsr, "-subj", "/CN=" + hosts[0]]);
  await writeFile(sanFile, "subjectAltName=" + hosts.map((host) => "DNS:" + host).join(",") + "\n");
  if (expired) {
    await runOpenssl(["x509", "-req", "-in", serverCsr, "-CA", caCrt, "-CAkey", caKey, "-CAcreateserial", "-out", serverCrt, "-extfile", sanFile, "-not_before", "20200101000000Z", "-not_after", "20200201000000Z"]);
  } else {
    await runOpenssl(["x509", "-req", "-in", serverCsr, "-CA", caCrt, "-CAkey", caKey, "-CAcreateserial", "-out", serverCrt, "-days", "825", "-extfile", sanFile]);
  }
  const [ca, key, cert] = await Promise.all([
    readFile(caCrt, "utf8"),
    readFile(serverKey, "utf8"),
    readFile(serverCrt, "utf8"),
  ]);
  const handler = options.handler ?? ((_req, res) => {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
  });
  const server = https.createServer({ key, cert }, handler);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;
  return {
    ca,
    port,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    },
  };
};

const PUBLISHED_CSP_HEADER = "default-src 'self'; script-src 'self' https:; style-src 'self' 'unsafe-inline'";

const writePublishedBuildIdentity = async (fixture: Fixture): Promise<void> => {
  await writeJson(path.join(fixture.projectRoot, ".build-published.json"), {
    site: "https://www.example.test",
    base: "/",
    built_root: path.join(fixture.projectRoot, "dist"),
    build_id: "fixture-build",
    built_at: "2026-06-11T00:00:00.000Z",
    routes: ["/"],
    csp: { header: PUBLISHED_CSP_HEADER, contributions_sha256: null },
  });
};

const servedCspFetch = (header: string | null = PUBLISHED_CSP_HEADER): ((url: string) => Promise<Response>) =>
  async () => new Response("", {
    status: 200,
    headers: header === null ? {} : { "content-security-policy": header },
  });

const seedGoLiveSmoke = async (fixture: Fixture): Promise<void> => {
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.go_live.config_sync_smoke = {
    durability_model: config.go_live.durability_model,
    workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
    smoke_target: "https://fixture-site.tamdoma.workers.dev/",
    observed_at: "2026-06-11T00:00:00.000Z",
  };
  await writeYaml(fixture.projectConfigPath, config);
};

const prepareLiveGoLiveFixture = async (fixture: Fixture): Promise<void> => {
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as {
    go_live: {
      durability_model: string;
      config_sync_smoke: {
        durability_model: string;
        workers_dev_post_go_live: string;
        smoke_target: string;
        observed_at: string;
      };
    };
    worker: { workers_dev_post_go_live: string };
  };
  config.go_live.durability_model = "api_preserved";
  config.go_live.config_sync_smoke = {
    durability_model: "api_preserved",
    workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
    smoke_target: "https://fixture-site.tamdoma.workers.dev/",
    observed_at: "2026-06-11T00:00:00.000Z",
  };
  await writeYaml(fixture.projectConfigPath, config);
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  await writePublishedBuildIdentity(fixture);
  // Same premise as commitFixtureProject: a deploy presumes a build.
  await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    const request = { method: init?.method ?? "GET", url: String(url) };
    if (request.url.startsWith("https://www.example.test/")) {
      return new Response("", { status: 200, headers: { "content-security-policy": PUBLISHED_CSP_HEADER } });
    }
    if (request.url.includes("/dns_records?")) {
      return new Response(JSON.stringify({
        success: true,
        result: [{ id: "dns-1", name: "www.example.test", type: "CNAME", content: "fixture-site.tamdoma.workers.dev", proxied: true, ttl: 120 }],
      }), { status: 200 });
    }
    if (request.url.endsWith("/workers/domains")) {
      const hostname = (JSON.parse(String(init?.body)) as { hostname: string }).hostname;
      return new Response(JSON.stringify({ success: true, result: { id: "domain-1", hostname } }), { status: 200 });
    }
    if (request.url.endsWith("/rulesets/phases/http_request_dynamic_redirect/entrypoint")) {
      return new Response(JSON.stringify({ success: true, result: { id: "redirect-1" } }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1000, message: request.url }] }), { status: 500 });
  });
};

const prepareConfirmedGoLiveConfig = async (fixture: Fixture, durabilityModel: "api_preserved" | "config_declared"): Promise<void> => {
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as {
    go_live: {
      durability_model: "api_preserved" | "config_declared";
      config_sync_smoke: {
        durability_model: "api_preserved" | "config_declared";
        workers_dev_post_go_live: string;
        smoke_target: string;
        observed_at: string;
      };
    };
    worker: { workers_dev_post_go_live: string };
  };
  config.go_live.durability_model = durabilityModel;
  config.go_live.config_sync_smoke = {
    durability_model: durabilityModel,
    workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
    smoke_target: "https://fixture-site.tamdoma.workers.dev/",
    observed_at: "2026-06-11T00:00:00.000Z",
  };
  await writeYaml(fixture.projectConfigPath, config);
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  await writePublishedBuildIdentity(fixture);
  // Same premise as commitFixtureProject: a deploy presumes a build. Kept
  // uncommitted (fixtures carry no .gitignore) — review_deploy/go_live do
  // not assert a clean tree; the file is untracked build output.
  await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
};

const installWranglerDeployFailure = async (): Promise<void> => {
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
    const cmd = (Array.isArray(input) ? input : input.cmd).map(String);
    return wranglerProc(wranglerAnswer({ cmd }, WRANGLER_STD_PIN, undefined, (recorded, spec) =>
      path.basename(spec.cmd.at(-1) ?? "").startsWith("wrangler.go-live.")
        ? { exit_code: 1, stdout: "", stderr: "attach rejected" }
        : recorded,
    ));
  }) as typeof Bun.spawn;
};

const installWranglerReplayStub = async (): Promise<void> => {
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
    const cmd = (Array.isArray(input) ? input : input.cmd).map(String);
    return wranglerProc(wranglerAnswer({ cmd }, WRANGLER_STD_PIN));
  }) as typeof Bun.spawn;
};

const createRollbackClient = (
  records: DnsRecord[],
  deletedRecordIds: string[],
  restoredRecords: DnsRecord[],
  attachStatus: "active" | "fail",
): CfRestClient => ({
  connectRepository: async () => {
    throw new Error("unexpected connectRepository");
  },
  listBuildTokens: async () => {
    throw new Error("unexpected listBuildTokens");
  },
  listWorkerScripts: async () => {
    throw new Error("unexpected listWorkerScripts");
  },
  listDeployments: async () => {
    throw new Error("unexpected listDeployments");
  },
  listWorkerDomains: async () => {
    throw new Error("unexpected listWorkerDomains");
  },
  createBuildTrigger: async () => {
    throw new Error("unexpected createBuildTrigger");
  },
  setTriggerBuildEnvironment: async () => {
    throw new Error("unexpected setTriggerBuildEnvironment");
  },
  setTriggerBuildVariables: async () => {
    throw new Error("unexpected setTriggerBuildVariables");
  },
  setTriggerBuildVariableEntries: async () => {
    throw new Error("unexpected setTriggerBuildVariableEntries");
  },
  deleteBuildTrigger: async () => {
    throw new Error("unexpected deleteBuildTrigger");
  },
  listD1Databases: async () => {
    throw new Error("unexpected listD1Databases");
  },
  listR2Buckets: async () => {
    throw new Error("unexpected listR2Buckets");
  },
  listKvNamespaces: async () => {
    throw new Error("unexpected listKvNamespaces");
  },
  listAccessApps: async () => {
    throw new Error("unexpected listAccessApps");
  },
  listAccessServiceTokens: async () => {
    throw new Error("unexpected listAccessServiceTokens");
  },
  createAccessServiceToken: async () => {
    throw new Error("unexpected createAccessServiceToken");
  },
  deleteAccessServiceToken: async () => {
    throw new Error("unexpected deleteAccessServiceToken");
  },
  createAccessApp: async () => {
    throw new Error("unexpected createAccessApp");
  },
  getAccessApp: async () => {
    throw new Error("unexpected getAccessApp");
  },
  deleteAccessApp: async () => {
    throw new Error("unexpected deleteAccessApp");
  },
  workerSettings: async () => {
    throw new Error("unexpected workerSettings");
  },
  zoneByName: async () => {
    throw new Error("unexpected zoneByName");
  },
  listEmailSendingSubdomains: async () => {
    throw new Error("unexpected listEmailSendingSubdomains");
  },
  accountSubscriptions: async () => {
    throw new Error("unexpected accountSubscriptions");
  },
  triggerBuild: async () => {
    throw new Error("unexpected triggerBuild");
  },
  buildStatus: async () => {
    throw new Error("unexpected buildStatus");
  },
  buildCommit: async () => {
    throw new Error("unexpected buildCommit");
  },
  dnsRecords: async () => records,
  deleteDnsRecord: async (_zoneId, recordId) => {
    deletedRecordIds.push(recordId);
    return recordId;
  },
  createDnsRecord: async (_zoneId, record) => {
    restoredRecords.push(record);
    return record;
  },
  listCertificatePacks: async () => ({ status: "available", hosts: ["www.example.test"] }),
  attachCustomDomain: async () => {
    if (attachStatus === "fail") throw new DeployHalt("CF_CUSTOM_DOMAIN_FAILED", "fixture attach failed", "connectors/custom-domain-attach");
    return "active";
  },
  createCanonicalRedirect: async () => "redirect-1",
});

const installDnsRecordsFetch = (recordsByHostname: Record<string, ProviderDnsRecord[]>, requests: CloudflareRequest[] = []): CloudflareRequest[] => {
  globalThis.fetch = fixtureFetch(async (url, init) => {
    const request = { method: init?.method ?? "GET", url: String(url) };
    requests.push(request);
    if (request.method === "GET" && request.url.includes("/dns_records?")) {
      const hostname = new URL(request.url).searchParams.get("name") ?? "";
      return new Response(JSON.stringify({ success: true, result: recordsByHostname[hostname] ?? [] }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1, message: "unexpected mutation" }] }), { status: 500 });
  }) as typeof fetch;
  return requests;
};

const streamFrom = (value: string): ReadableStream<Uint8Array> => new Blob([value]).stream();

const installLiveBringUpStubs = async (
  livenessResponse: () => Response,
  sitemapResponse: () => Response = () => new Response("<urlset><url><loc>https://www.example.test/</loc></url></urlset>", { status: 200 }),
  r2BucketNames: string[] = [],
  buildOptions: { recordedCommit?: string; onFirstBuildGet?: () => Promise<void> | void } = {},
): Promise<CloudflareRequest[]> => {
  const requests: CloudflareRequest[] = [];
  let triggerCreations = 0;
  let pinnedCommit: string | undefined;
  let buildGets = 0;
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
    const cmd = (Array.isArray(input) ? input : input.cmd).map(String);
    if ((cmd[0] ?? "").endsWith("wrangler")) return wranglerProc(wranglerAnswer({ cmd }, WRANGLER_STD_PIN));
    return {
      stdout: streamFrom("{}"), // unrecorded: non-wrangler argv (bun, git) keeps the typed answer
      stderr: streamFrom(""),
      exited: Promise.resolve(0),
    } as ReturnType<typeof Bun.spawn>;
  }) as typeof Bun.spawn;
  globalThis.fetch = fixtureFetch(async (url, init) => {
    const request = { method: init?.method ?? "GET", url: String(url), body: init?.body === undefined ? null : String(init.body) };
    requests.push(request);
    if (request.url === "https://fixture-site.tamdoma.workers.dev/") return livenessResponse();
    if (request.url === "https://fixture-site.tamdoma.workers.dev/sitemap.xml") return sitemapResponse();
    if (request.url === "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml") return new Response("", { status: 404 });
    if (request.url.endsWith("/r2/buckets")) {
      return new Response(JSON.stringify({ success: true, result: { buckets: r2BucketNames.map((name) => ({ name })) } }), { status: 200 });
    }
    if (request.url.endsWith("/workers/scripts")) {
      return new Response(JSON.stringify({ success: true, result: [{ id: "fixture-site", tag: "worker-tag-1" }] }), { status: 200 });
    }
    if (request.url.endsWith("/builds/repos/connections")) {
      return new Response(JSON.stringify({ success: true, result: { repo_connection_uuid: "repo-connection-1" } }), { status: 200 });
    }
    if (request.url.endsWith("/builds/triggers") && request.method === "POST") {
      triggerCreations += 1;
      const triggerUuid = triggerCreations === 1 ? "production-trigger-1" : "preview-trigger-1";
      return new Response(JSON.stringify({ success: true, result: { trigger_uuid: triggerUuid } }), { status: 200 });
    }
    if (request.url.includes("/builds/triggers/production-trigger-1/environment_variables") && request.method === "PATCH") {
      return new Response(JSON.stringify({ success: true, result: {} }), { status: 200 });
    }
    if (request.url.includes("/builds/triggers/production-trigger-1/environment_variables") && request.method === "GET") {
      return new Response(JSON.stringify({ success: true, result: { SITE: { value: "https://www.example.test", is_secret: false } } }), { status: 200 });
    }
    if (request.url.includes("/builds/triggers/preview-trigger-1/environment_variables") && request.method === "PATCH") {
      return new Response(JSON.stringify({ success: true, result: {} }), { status: 200 });
    }
    if (request.url.includes("/builds/triggers/preview-trigger-1/environment_variables") && request.method === "GET") {
      return new Response(JSON.stringify({ success: true, result: {} }), { status: 200 });
    }
    if (request.url.endsWith("/builds/triggers/production-trigger-1/builds")) {
      const pin = JSON.parse(request.body ?? "{}") as { commit_hash?: string };
      pinnedCommit = pin.commit_hash;
      return new Response(JSON.stringify({ success: true, result: { build_uuid: "build-1" } }), { status: 200 });
    }
    if (request.url.endsWith("/builds/builds/build-1")) {
      buildGets += 1;
      if (buildGets === 1) await buildOptions.onFirstBuildGet?.();
      const recorded = buildOptions.recordedCommit === undefined ? pinnedCommit : buildOptions.recordedCommit;
      return new Response(JSON.stringify({ success: true, result: { build_outcome: "success", status: "stopped", build_trigger_metadata: { commit_hash: recorded } } }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1, message: "unexpected request" }] }), { status: 500 });
  }) as typeof fetch;
  return requests;
};

const fixturePaths = (name: string): Fixture => {
  const root = mkdtempSync(path.join(tmpdir(), `dev-cf-workers-deploy-${name}-`));
  fixtureRoots.push(root);
  process.env.CLAUDE_PROJECT_DIR = root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(root, ".spec");
  resetRepoRootCache();
  symlinkSync(path.join(checkoutRoot, "node_modules"), path.join(root, "node_modules"), "dir");
  return {
    root,
    projectRoot: path.join(root, "project"),
    registryPath: path.join(root, ".spec", "shared", "infrastructure", "deploy-accounts.yaml"),
    projectConfigPath: path.join(root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    prepHandoffPath: path.join(root, "prep-handoff.json"),
    bringUpHandoffPath: path.join(root, "bring-up-handoff.json"),
    reviewDeployHandoffPath: path.join(root, "review-deploy-handoff.json"),
    goLiveHandoffPath: path.join(root, "go-live-handoff.json"),
    logsDir: path.join(root, "logs"),
  };
};

const materializeArtifactAuthorityProject = async (projectRoot: string): Promise<void> => {
  await cp(
    path.join(".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "artifact-authority-project"),
    projectRoot,
    { recursive: true },
  );
  await writeFile(
    path.join(projectRoot, "sitemap-finalizer.cjs"),
    await readFile(path.join(".claude", "skills", "dev-build-astro", "kit", "pattern-sitemap-finalizer.cjs")),
  );
};

const materializeConsumerBuild = async (projectRoot: string): Promise<void> => {
  const astroBin = path.join(projectRoot, "node_modules", ".bin", "astro");
  await mkdir(path.dirname(astroBin), { recursive: true });
  await mkdir(path.join(projectRoot, "src"), { recursive: true });
  await writeFile(path.join(projectRoot, "src", "index.ts"), "export const fixtureSite = 'fixture';\n");
  await writeFile(astroBin, `#!/usr/bin/env bun
const result = await Bun.build({ entrypoints: ["src/index.ts"], outdir: "dist" });
if (!result.success) process.exit(1);
`);
  await chmod(astroBin, 0o755);
  await writeFile(`${astroBin}.cmd`, "@bun \"%~dp0\\astro\" %*\r\n");
  await writeFile(path.join(projectRoot, "tsconfig.json"), JSON.stringify({
    compilerOptions: { noEmit: true, strict: true, target: "ESNext", types: [] },
    include: ["*.ts", "src/**/*.ts"],
  }));
  await writeFile(path.join(projectRoot, "package.json"), JSON.stringify({
    scripts: { build: "tsc && astro build" },
  }));
};

const writeDistPages = async (projectRoot: string, pages: Record<string, string>): Promise<void> => {
  for (const [name, html] of Object.entries(pages)) {
    const pagePath = path.join(projectRoot, "dist", name);
    await mkdir(path.dirname(pagePath), { recursive: true });
    await writeFile(pagePath, html);
  }
};

const fixtureRegistry = (): DeployAccountsRegistry => ({
  _schema_version: "1.0.0",
  accounts: [
    {
      label: "primary",
      cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
      cf_api_token_env: "CF_WORKERS_API_TOKEN",
      build_token_uuid_env: "CF_WORKERS_BUILD_TOKEN_UUID",
      github_owner: "tamdoma",
      github_provider_account_id: "123456",
      workers_dev_subdomain: "tamdoma",
      github_token_env: "GITHUB_REPO_TOKEN",
    },
  ],
});

const writeFixtureRegistry = async (registryPath: string): Promise<void> => {
  await writeYaml(registryPath, fixtureRegistry());
};

const writePrepFixtureHandoff = async (fixture: Fixture): Promise<void> => {
  await writeJson(fixture.prepHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h1",
    skill: "dev-cf-workers-deploy",
    objective: "emit Workers deploy config",
    inputs: {
      deploy_action: "prep",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      workspace: "website",
      account_label: "primary",
      repo_owner: "tamdoma",
      repo_name: "fixture-site",
      repo_id: "987654",
      worker_name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test", "example.test"],
      canonical_host: "www.example.test",
      dry_run: true,
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "prep.log")) },
  });
};

const writeBringUpFixtureHandoff = async (fixture: Fixture): Promise<void> => {
  await writeJson(fixture.bringUpHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h2",
    skill: "dev-cf-workers-deploy",
    objective: "bring up Workers deploy",
    inputs: {
      deploy_action: "bring_up",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      registry_path: repoRelativePath(fixture.registryPath),
      dry_run: true,
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "bring-up.log")) },
  });
};

const writeGoLiveFixtureHandoff = async (fixture: Fixture): Promise<void> => {
  await writeJson(fixture.goLiveHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h3",
    skill: "dev-cf-workers-deploy",
    objective: "go live on custom domain",
    inputs: {
      deploy_action: "go_live",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      registry_path: repoRelativePath(fixture.registryPath),
      confirm_cutover: true,
      dry_run: true,
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "go-live.log")) },
  });
};

const writeReviewDeployFixtureHandoff = async (fixture: Fixture): Promise<void> => {
  await writeJson(fixture.reviewDeployHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h4",
    skill: "dev-cf-workers-deploy",
    objective: "deploy the Lens review wrapper",
    inputs: {
      deploy_action: "review_deploy",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      registry_path: repoRelativePath(fixture.registryPath),
      affected_files: [],
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "review-deploy.log")) },
  });
};

const createFixture = async (name: string): Promise<Fixture> => {
  const fixture = fixturePaths(name);
  await rm(fixture.root, { recursive: true, force: true });
  await mkdir(fixture.root, { recursive: true });
  await symlink(path.join(checkoutRoot, "node_modules"), path.join(fixture.root, "node_modules"), "dir");
  await materializeArtifactAuthorityProject(fixture.projectRoot);
  const wranglerShimPath = path.join(fixture.projectRoot, "node_modules", ".bin", "wrangler");
  await mkdir(path.dirname(wranglerShimPath), { recursive: true });
  await writeFile(wranglerShimPath, `#!/bin/sh\nif [ "$1" = "--version" ]; then cat "${path.join(checkoutRoot, WRANGLER_STD_PIN)}"; else exit 0; fi\n`);
  await chmod(wranglerShimPath, 0o755);
  await writeFixtureRegistry(fixture.registryPath);
  await writePrepFixtureHandoff(fixture);
  await writeBringUpFixtureHandoff(fixture);
  await writeReviewDeployFixtureHandoff(fixture);
  await writeGoLiveFixtureHandoff(fixture);
  return fixture;
};

const prepareReviewDeployFixture = async (fixture: Fixture): Promise<void> => {
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  await writeYaml(fixture.projectConfigPath, {
    ...config,
    builds: { ...config.builds, production_trigger_uuid: "production-trigger-1" },
  });
  // The post-commit media-kit HEAD assert reads the committed tree: fixtures
  // need a real HEAD carrying the kit files that prep installed.
  await commitFixtureProject(fixture, "site");
  // commitFixtureProject leaves the uncommitted minimal build behind only
  // when it ran; a fixture prepared without a later commit seeds the same
  // build output so a deploy does not halt DIST_MISSING on it.
  await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
};

const reviewBuildClient = (status: "success" | "failed" = "success", events: string[] = []): CfRestClient => {
  let pinned = "";
  return {
    ...createRollbackClient([], [], [], "active"),
    triggerBuild: async (_triggerUuid: string, _branch: string, commitHash: string) => {
      pinned = commitHash;
      events.push("trigger-build");
      return "review-build-1";
    },
    buildStatus: async () => status,
    buildCommit: async () => pinned,
  };
};

const successfulCspProof = evaluatePolicyOccurrences([{
  source: "header",
  index: 0,
  policy: parsePolicy(`script-src ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN}; connect-src ${REVIEW_API_ORIGIN}`),
}]);

const successfulReviewProbe = async (): Promise<VerifiedReviewProbe> => ({
  status_code: 200,
  content_type: "text/html",
  runtime_count: 1,
  widget_count: 1,
  runtime_in_head: true,
  widget_in_body: true,
  csp_proof: { status: "verified", policies: successfulCspProof.policies, verdicts: successfulCspProof.verdicts },
});

const successfulReviewOffProbe = async (): Promise<ReviewAbsentProbe> => ({
  status_code: 200,
  content_type: "text/html",
  runtime_count: 0,
  widget_count: 0,
  runtime_in_head: false,
  widget_in_body: false,
  csp_proof: { status: "not-required" as const, reason: "review_absent" as const },
});

const reviewConfigCandidate = (): WranglerReviewConfigCandidate => ({
  name: "fixture-site",
  compatibility_date: "2026-06-11",
  main: "lens-review-worker.mjs",
  assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: true },
});

const successfulReviewDependencies = (events: string[] = []): ReviewDeployDependencies => ({
  createCfRestClient: () => reviewBuildClient("success", events),
  resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
  checkMediaRange: async (_projectRoot: string, commitSha: string) => ({ status: "none", commit_sha: commitSha }),
  commitExactFiles: async (input) => {
    events.push(`commit:${input.files.join(",")}`);
    return "review-commit-1";
  },
  pushProductionBranch: async () => {
    events.push("push");
    return true;
  },
  verifyRemoteProductionCommit: async () => {
    events.push("verify-remote");
    return true;
  },
  probeReviewWidget: async () => {
    events.push("probe");
    return await successfulReviewProbe();
  },
});

const expectReviewDeployFailureKeepsModeOn = async (
  fixture: Fixture,
  dependencies: ReviewDeployDependencies,
  errorCode: string,
): Promise<void> => {
  await prepareReviewDeployFixture(fixture);
  await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), dependencies)).rejects.toThrow(errorCode);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.review).toEqual({ mode: "on", wrapper_path: "lens-review-worker.mjs" });
  expect(existsSync(path.join(fixture.logsDir, "workers-review-deploy.json"))).toBe(false);
};

beforeEach(() => {
  process.env.CF_WORKERS_ACCOUNT_ID = "account-1";
  process.env.CF_WORKERS_API_TOKEN = "super-secret-workers-token";
  process.env.CF_WORKERS_BUILD_TOKEN_UUID = "build-token-1";
  process.env.GITHUB_REPO_TOKEN = "super-secret-github-token";
  globalThis.fetch = fixtureFetch(async () => {
    throw new Error("unexpected fetch in dry-run fixture");
  });
});

afterEach(async () => {
  process.env = { ...originalEnv };
  resetRepoRootCache();
  globalThis.fetch = originalFetch;
  Bun.spawn = originalSpawn;
  Bun.sleep = originalSleep;
  for (const root of fixtureRoots.splice(0)) {
    await rm(root, { recursive: true, force: true });
    expect(existsSync(root)).toBe(false);
  }
});

test("writeJsonAtomic preserves formatted JSON output", async () => {
  const fixture = await createFixture("json-atomic");
  const outputPath = path.join(fixture.root, "atomic.json");
  await writeJsonAtomic(outputPath, { name: "fixture" }, {
    type: "object",
    required: ["name"],
    properties: { name: { type: "string" } },
    additionalProperties: false,
  });
  expect(await readFile(outputPath, "utf8")).toBe("{\n  \"name\": \"fixture\"\n}\n");
});

test("writeYamlAtomic validates before replacing YAML", async () => {
  const fixture = await createFixture("yaml-atomic");
  const outputPath = path.join(fixture.root, "atomic.yaml");
  const schema = {
    type: "object",
    required: ["name"],
    properties: { name: { type: "string" } },
    additionalProperties: false,
  };
  await writeYamlAtomic(outputPath, { name: "fixture" }, schema);
  await expect(writeYamlAtomic(outputPath, { name: 7 }, schema)).rejects.toThrow("schema validation failed");
  expect(load(await readFile(outputPath, "utf8"))).toEqual({ name: "fixture" });
});

test("prep writes preview-safe wrangler config and project deploy config", async () => {
  const fixture = await createFixture("prep");
  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as Record<string, unknown>;
  const projectConfig = load(await readFile(fixture.projectConfigPath, "utf8"));
  expect(evidence.deploy_action).toBe("prep");
  expect(evidence.forbidden_routing_keys_present).toEqual([]);
  expect(Object.keys(wranglerConfig)).not.toContain("routes");
  expect(Object.keys(wranglerConfig)).not.toContain("custom_domains");
  expect(Object.keys(wranglerConfig)).not.toContain("workers_dev");
  expect(wranglerConfig.main).toBe("media-worker.mjs");
  expect((wranglerConfig.assets as { binding?: string }).binding).toBe("ASSETS");
  expect((wranglerConfig.assets as { run_worker_first?: unknown }).run_worker_first).toEqual(EXPECTED_MEDIA_PATTERNS);
  expect(validateWithSchema(projectDeploySchema, projectConfig)).toBe(true);
  expect(Object.keys(projectConfig as Record<string, unknown>).sort()).toEqual(["_schema_version", "account_label", "builds", "go_live", "repo", "worker"]);
  expect((projectConfig as { worker: { artifact_authority: object } }).worker.artifact_authority).toEqual({
    mode: "canonical_build_closure",
    finalizer_contract_version: "1.0.0",
  });
  expect(await readFile(fixture.projectConfigPath, "utf8")).toContain("account_label: primary");
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(true);
});

test("prep accepts a no-zone-yet handoff and writes zone_id null with empty custom_domains", async () => {
  const fixture = await createFixture("prep-no-zone-yet");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { zone_id: string | null; custom_domains: string[] } };
  handoff.inputs.zone_id = null;
  handoff.inputs.custom_domains = [];
  await writeJson(fixture.prepHandoffPath, handoff);

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect(evidence.deploy_action).toBe("prep");
  const projectConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(projectConfig.worker.zone_id).toBeNull();
  expect(projectConfig.worker.custom_domains).toEqual([]);
  expect(validateWithSchema(projectDeploySchema, projectConfig)).toBe(true);
  const persistedEvidence = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-prep.json"), "utf8")) as { zone_id_replaced?: string };
  expect(persistedEvidence.zone_id_replaced).toBeUndefined();
});

const writeGoLiveConfig = async (fixture: Fixture, workerOverrides: Record<string, unknown>): Promise<void> => {
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { worker: Record<string, unknown> };
  config.worker = { ...config.worker, ...workerOverrides };
  await writeYaml(fixture.projectConfigPath, config);
};

const applyGoLiveMode = async (fixture: Fixture, mode: "dry" | "unconfirmed" | "confirmed"): Promise<void> => {
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { confirm_cutover?: boolean; dry_run?: boolean } };
  if (mode === "unconfirmed") {
    handoff.inputs.confirm_cutover = false;
    delete handoff.inputs.dry_run;
  } else if (mode === "confirmed") {
    delete handoff.inputs.dry_run;
  }
  await writeJson(fixture.goLiveHandoffPath, handoff);
};

test("prep maps zone_id placeholders to null and records the replaced value", async () => {
  for (const [label, supplied, expected, replaced] of [
    ["empty", "", null, ""],
    ["unset", "UNSET_ZONE", null, "UNSET_ZONE"],
    ["real", "zone-1", "zone-1", undefined],
  ] as const) {
    const fixture = await createFixture(`prep-zone-${label}`);
    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { zone_id: string | null } };
    handoff.inputs.zone_id = supplied;
    await writeJson(fixture.prepHandoffPath, handoff);

    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const projectConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(projectConfig.worker.zone_id, `zone_id ${supplied}`).toBe(expected);
    const persistedEvidence = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-prep.json"), "utf8")) as { zone_id_replaced?: string };
    expect(persistedEvidence.zone_id_replaced, `zone_id_replaced for ${supplied}`).toBe(replaced);
    expect(validateWithSchema(deployLogSchema, persistedEvidence)).toBe(true);
  }
});

test("go_live halts INVALID_CONFIG naming the field before any DNS read in every mode", async () => {
  const badConfigs = [
    { label: "zone-null", worker: { zone_id: null }, member: "worker.zone_id" },
    { label: "zone-unset", worker: { zone_id: "UNSET_ZONE" }, member: "worker.zone_id" },
    { label: "domains-empty", worker: { custom_domains: [] }, member: "worker.custom_domains" },
  ];
  const modes = ["dry", "unconfirmed", "confirmed"] as const;
  for (const bad of badConfigs) {
    for (const mode of modes) {
      const fixture = await createFixture(`go-live-${bad.label}-${mode}`);
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await writeGoLiveConfig(fixture, bad.worker);
      await applyGoLiveMode(fixture, mode);
      const requests = installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
      let clientCreated = false;
      const client = createRollbackClient([], [], [], "active");

      const error = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => {
          clientCreated = true;
          return client;
        },
      }).then(
        () => { throw new Error(`go-live ${bad.label}/${mode} unexpectedly succeeded`); },
        (caught: unknown) => caught,
      );

      expect(error, `${bad.label}/${mode}`).toBeInstanceOf(DeployHalt);
      expect((error as DeployHalt).code, `${bad.label}/${mode}`).toBe("INVALID_CONFIG");
      expect((error as DeployHalt).context.member, `${bad.label}/${mode}`).toBe(bad.member);
      expect(clientCreated, `${bad.label}/${mode} created a Cloudflare client`).toBe(false);
      expect(requests.filter((request) => request.url.includes("/dns_records")), `${bad.label}/${mode} read DNS`).toEqual([]);
      expect(existsSync(path.join(fixture.logsDir, "workers-deploy-error.json")), `${bad.label}/${mode}`).toBe(true);
    }
  }
});

test("prep rerun preserves current enriched downstream-owned regions", async () => {
  const fixture = await createFixture("prep-preserves-current-enriched");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as Record<string, unknown>;
  const ownedRegions = {
    builds: {
      repo_connection_uuid: "repo-connection-1",
      production_trigger_uuid: "production-trigger-1",
      preview_trigger_uuid: "preview-trigger-1",
      build_token_uuid: "build-token-1",
      provisioned: true,
    },
    config_sync_smoke: {
      durability_model: "api_preserved",
      workers_dev_post_go_live: "keep_enabled",
      smoke_target: "https://fixture-site.tamdoma.workers.dev/",
      observed_at: "2026-06-11T00:00:00.000Z",
    },
    review: {
      mode: "off",
      wrapper_path: "lens-review-worker.mjs",
      build_evidence_path: "logs/review-build.json",
      probe_evidence_path: "logs/review-probe.json",
    },
  };
  await writeYaml(fixture.projectConfigPath, {
    ...config,
    builds: ownedRegions.builds,
    go_live: {
      ...(config.go_live as Record<string, unknown>),
      config_sync_smoke: ownedRegions.config_sync_smoke,
    },
    review: ownedRegions.review,
  });

  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const rerun = load(await readFile(fixture.projectConfigPath, "utf8")) as {
    builds: object;
    go_live: { config_sync_smoke?: object };
    review?: object;
  };
  expect(rerun.builds).toEqual(ownedRegions.builds);
  expect(rerun.go_live.config_sync_smoke).toEqual(ownedRegions.config_sync_smoke);
  expect(rerun.review).toEqual(ownedRegions.review);
});

test("prep rerun preserves earlier-version enriched downstream-owned regions", async () => {
  const fixture = await createFixture("prep-preserves-earlier-version-enriched");
  const ownedRegions = {
    builds: {
      repo_connection_uuid: "legacy-repo-connection",
      production_trigger_uuid: "legacy-production-trigger",
      preview_trigger_uuid: "legacy-preview-trigger",
      build_token_uuid: "legacy-build-token",
    },
    config_sync_smoke: {
      durability_model: "api_preserved",
      workers_dev_post_go_live: "keep_enabled",
      smoke_target: "https://legacy.tamdoma.workers.dev/",
      observed_at: "2025-06-11T00:00:00.000Z",
    },
    review: {
      mode: "on",
      wrapper_path: "legacy-review-worker.mjs",
      build_evidence_path: "logs/legacy-review-build.json",
      probe_evidence_path: "logs/legacy-review-probe.json",
    },
  };
  await writeYaml(fixture.projectConfigPath, {
    _schema_version: "1.0.0",
    builds: ownedRegions.builds,
    go_live: { config_sync_smoke: ownedRegions.config_sync_smoke },
    review: ownedRegions.review,
  });

  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const rerun = load(await readFile(fixture.projectConfigPath, "utf8")) as {
    _schema_version: string;
    builds: object;
    go_live: { durability_model: string; config_sync_smoke?: object };
    review?: object;
  };
  expect(rerun._schema_version).toBe("4.0.0");
  expect(rerun.builds).toEqual(ownedRegions.builds);
  expect(rerun.go_live).toEqual({
    durability_model: "config_declared",
    config_sync_smoke: ownedRegions.config_sync_smoke,
  });
  expect(rerun.review).toEqual(ownedRegions.review);
});

test("prep rejects malformed existing deploy YAML", async () => {
  const fixture = await createFixture("prep-rejects-malformed-yaml");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const wrapperPath = path.join(fixture.projectRoot, "lens-review-worker.mjs");
  const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  const wrapperBefore = await readFile(wrapperPath);
  const wranglerBefore = await readFile(wranglerPath);
  await writeFile(fixture.projectConfigPath, "builds: [\n");
  const configBefore = await readFile(fixture.projectConfigPath);

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    phase: "validation/preflight",
    context: { config_path: path.resolve(fixture.projectConfigPath) },
  });
  expect(await readFile(wrapperPath)).toEqual(wrapperBefore);
  expect(await readFile(wranglerPath)).toEqual(wranglerBefore);
  expect(await readFile(fixture.projectConfigPath)).toEqual(configBefore);
});

test("prep rejects malformed existing downstream-owned region", async () => {
  const fixture = await createFixture("prep-rejects-malformed-owned-region");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const wrapperPath = path.join(fixture.projectRoot, "lens-review-worker.mjs");
  const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  const wrapperBefore = await readFile(wrapperPath);
  const wranglerBefore = await readFile(wranglerPath);
  await writeYaml(fixture.projectConfigPath, {
    _schema_version: "1.0.0",
    builds: { repo_connection_uuid: 7 },
  });
  const configBefore = await readFile(fixture.projectConfigPath);

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    phase: "validation/preflight",
    context: {
      config_path: path.resolve(fixture.projectConfigPath),
      region: "builds",
    },
  });
  expect(await readFile(wrapperPath)).toEqual(wrapperBefore);
  expect(await readFile(wranglerPath)).toEqual(wranglerBefore);
  expect(await readFile(fixture.projectConfigPath)).toEqual(configBefore);
});

test("owned-region manifest matches lifecycle ownership and resolves every schema path", () => {
  expect(PROJECT_DEPLOY_OWNED_REGIONS).toEqual({
    builds: {
      path: ["builds"],
      presence: "required",
      owner: "bring_up",
      writers: ["bring_up"],
    },
    live_commit_sha: {
      path: ["live_commit_sha"],
      presence: "optional",
      owner: "bring_up",
      writers: ["bring_up", "go_live"],
    },
    live_commit_at: {
      path: ["live_commit_at"],
      presence: "optional",
      owner: "bring_up",
      writers: ["bring_up", "go_live"],
    },
    "go_live.config_sync_smoke": {
      path: ["go_live", "config_sync_smoke"],
      presence: "optional",
      owner: "bring_up",
      writers: ["bring_up"],
    },
    "go_live.completed_at": {
      path: ["go_live", "completed_at"],
      presence: "optional",
      owner: "bring_up",
      writers: ["bring_up", "go_live"],
    },
    review: {
      path: ["review"],
      presence: "optional",
      owner: "review_deploy",
      writers: ["review_deploy", "go_live", "prep"],
    },
    emdash_resources: {
      path: ["worker", "emdash", "resources"],
      presence: "optional",
      owner: "bring_up",
      writers: ["bring_up"],
    },
    emdash_location: {
      path: ["worker", "emdash", "location"],
      presence: "optional",
      owner: "prep",
      writers: ["prep"],
    },
    uploads: {
      path: ["worker", "uploads"],
      presence: "optional",
      owner: "prep",
      writers: ["prep"],
    },
  });
  for (const definition of Object.values(PROJECT_DEPLOY_OWNED_REGIONS)) {
    expect(resolveProjectDeploySchemaFragment(projectDeploySchema, definition.path)).toBeDefined();
  }
  expect(() => resolveProjectDeploySchemaFragment(projectDeploySchema, ["builds", "missing"])).toThrow(
    "project deploy owned-region schema path does not resolve: builds.missing",
  );
});

test("contracts reject incomplete provisioned builds and provisioned persistence keys", async () => {
  const result = await compileStrictTypeScriptFixture(`import type { PersistProjectDeployBuildResource, ProjectDeployConfig } from "${path.resolve(import.meta.dir, "../scripts/libraries/contracts")}";

declare const config: ProjectDeployConfig;
declare const persistBuildResource: PersistProjectDeployBuildResource;

// @ts-expect-error provisioned builds require every identifier.
const incompleteBuilds: ProjectDeployConfig["builds"] = {
  provisioned: true,
  repo_connection_uuid: "repo-connection-1",
  production_trigger_uuid: "production-trigger-1",
  preview_trigger_uuid: "preview-trigger-1",
};

// @ts-expect-error provisioned is a completion marker, not a string resource key.
void persistBuildResource("deploy.yaml", config, "provisioned", "true");
void incompleteBuilds;
`);

  expect(result).toEqual({ exitCode: 0, output: "" });
});

test("prep rejects an existing artifact missing required builds", async () => {
  const fixture = await createFixture("prep-rejects-missing-builds");
  await writeYaml(fixture.projectConfigPath, { _schema_version: "1.0.0" });

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    context: {
      config_path: path.resolve(fixture.projectConfigPath),
      region: "builds",
    },
  });
  expect(existsSync(path.join(fixture.projectRoot, "lens-review-worker.mjs"))).toBe(false);
  expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
});

test("prep accepts absent optional smoke and review regions", async () => {
  const fixture = await createFixture("prep-accepts-absent-optional-regions");
  await writeYaml(fixture.projectConfigPath, {
    _schema_version: "1.0.0",
    builds: {},
  });

  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.builds).toEqual({});
  expect(config.go_live).toEqual({ durability_model: "config_declared" });
  expect(config.review).toBeUndefined();
});

test("prep rejects each malformed optional owned region", async () => {
  const fixtures = [
    {
      region: "go_live.config_sync_smoke",
      validationToken: "durability_model",
      artifact: { builds: {}, go_live: { config_sync_smoke: { observed_at: 7 } } },
    },
    {
      region: "review",
      validationToken: "wrapper_path",
      artifact: { builds: {}, review: { mode: "on" } },
    },
  ];
  for (const entry of fixtures) {
    const fixture = await createFixture(`prep-rejects-malformed-${entry.region.replaceAll(".", "-")}`);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const wrapperPath = path.join(fixture.projectRoot, "lens-review-worker.mjs");
    const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
    const wrapperBefore = await readFile(wrapperPath);
    const wranglerBefore = await readFile(wranglerPath);
    await writeYaml(fixture.projectConfigPath, { _schema_version: "1.0.0", ...entry.artifact });
    const configBefore = await readFile(fixture.projectConfigPath);
    const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
      () => { throw new Error("expected malformed optional region halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error).toMatchObject({
      code: "INVALID_CONFIG",
      context: {
        config_path: path.resolve(fixture.projectConfigPath),
        region: entry.region,
      },
    });
    expect(error.context.validation_errors).toContain(entry.validationToken);
    expect(await readFile(wrapperPath)).toEqual(wrapperBefore);
    expect(await readFile(wranglerPath)).toEqual(wranglerBefore);
    expect(await readFile(fixture.projectConfigPath)).toEqual(configBefore);
  }
});

test("prep propagates non-ENOENT project config read failures", async () => {
  const fixture = await createFixture("prep-propagates-config-read-failure");
  await mkdir(fixture.projectConfigPath, { recursive: true });

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({ code: "EISDIR" });
  expect(existsSync(path.join(fixture.projectRoot, "lens-review-worker.mjs"))).toBe(false);
  expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
});

test("prep keeps artifact-authority precedence over malformed preservation input", async () => {
  const fixture = await createFixture("prep-artifact-authority-precedence");
  await mkdir(path.dirname(fixture.projectConfigPath), { recursive: true });
  await writeFile(fixture.projectConfigPath, "builds: [\n");
  await writeFile(path.join(fixture.projectRoot, "sitemap-finalizer.cjs"), "module.exports = () => {};\n");

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toThrow("SITEMAP_FINALIZER_STALE");
  expect(await readFile(fixture.projectConfigPath, "utf8")).toBe("builds: [\n");
  expect(existsSync(path.join(fixture.projectRoot, "lens-review-worker.mjs"))).toBe(false);
  expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
});

test("prep full-schema precheck protects target config writes", async () => {
  const fixture = await createFixture("prep-full-schema-precheck");
  const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  const wranglerBefore = "{\"sentinel\":true}\n";
  await writeFile(wranglerPath, wranglerBefore);
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { liveness_routes: string[] } };
  handoff.inputs.liveness_routes = ["bad"];
  await writeJson(fixture.prepHandoffPath, handoff);

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toThrow("schema validation failed");
  expect(await readFile(wranglerPath, "utf8")).toBe(wranglerBefore);
  expect(existsSync(fixture.projectConfigPath)).toBe(false);
});

test("prep installs the byte-equal kit review wrapper", async () => {
  const fixture = await createFixture("prep-review-wrapper");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const wrapperPath = path.join(fixture.projectRoot, "lens-review-worker.mjs");
  expect(existsSync(wrapperPath)).toBe(true);
  const contractPath = path.join(fixture.projectRoot, "review-csp-contract.ts");
  expect(existsSync(contractPath)).toBe(true);
  await expect(assertReviewWrapperMatchesKit(wrapperPath)).resolves.toBeUndefined();
  await writeFile(contractPath, "export {};\n");
  await expect(assertReviewWrapperMatchesKit(wrapperPath)).rejects.toThrow("REVIEW_WRAPPER_MISMATCH");
});

test("prep review files leave the consumer build output unchanged", async () => {
  const fixture = await createFixture("prep-review-consumer-build");
  await materializeConsumerBuild(fixture.projectRoot);
  const build = (): ReturnType<typeof Bun.spawnSync> => Bun.spawnSync([process.execPath, "run", "build"], {
    cwd: fixture.projectRoot,
    stdout: "pipe",
    stderr: "pipe",
  });

  const before = build();
  expect(before.exitCode, before.stderr.toString()).toBe(0);
  const outputBefore = await readFile(path.join(fixture.projectRoot, "dist", "index.js"));
  await rm(path.join(fixture.projectRoot, "dist"), { recursive: true });

  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  expect(existsSync(path.join(fixture.projectRoot, "lens-review-worker.mjs"))).toBe(true);
  expect(existsSync(path.join(fixture.projectRoot, "review-csp-contract.ts"))).toBe(true);
  const after = build();
  expect(after.exitCode, after.stderr.toString()).toBe(0);
  expect(await readFile(path.join(fixture.projectRoot, "dist", "index.js"))).toEqual(outputBefore);

  await writeFile(path.join(fixture.projectRoot, "review-csp-contract.ts"), "const incompatible: string = 1;\n");
  expect(build().exitCode).not.toBe(0);
}, 15_000);

test("pinned Wrangler bundles the copied review wrapper and CSP contract", async () => {
  const fixture = await createFixture("review-wrapper-bundle");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const version = (await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "data", "wrangler-version.txt"), "utf8")).trim();
  const configPath = path.join(fixture.projectRoot, "wrangler-bundle.jsonc");
  await writeFile(configPath, JSON.stringify({
    name: "lens-review-bundle-proof",
    main: "lens-review-worker.mjs",
    compatibility_date: "2025-01-01",
  }));
  const bundle = Bun.spawnSync([
    process.execPath,
    "x",
    `wrangler@${version}`,
    "deploy",
    "--dry-run",
    "--outdir",
    "dist",
    "--config",
    "wrangler-bundle.jsonc",
  ], { cwd: fixture.projectRoot, stdout: "pipe", stderr: "pipe" });
  expect(bundle.exitCode, bundle.stderr.toString()).toBe(0);
  const output = await readFile(path.join(fixture.projectRoot, "dist", "lens-review-worker.js"), "utf8");
  expect(output).toContain(REVIEW_API_ORIGIN);
  expect(output).toContain("'unsafe-inline'");

  await rm(path.join(fixture.projectRoot, "review-csp-contract.ts"));
  const unresolved = Bun.spawnSync([
    process.execPath,
    "x",
    `wrangler@${version}`,
    "deploy",
    "--dry-run",
    "--outdir",
    "missing-dist",
    "--config",
    "wrangler-bundle.jsonc",
  ], { cwd: fixture.projectRoot, stdout: "pipe", stderr: "pipe" });
  expect(unresolved.exitCode).not.toBe(0);
}, 120_000);

type InstalledReviewWorkerModule = {
  RUNTIME_URL: string;
  WIDGET_URL: string;
  reconcilePolicy: (policyText: string) => string;
  default: { fetch: (request: Request, env: { ASSETS: { fetch: (request: Request) => Promise<Response> } }) => Promise<Response> };
};

const importInstalledReviewWorker = async (name: string): Promise<InstalledReviewWorkerModule> => {
  const fixture = await createFixture(name);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const wrapperUrl = pathToFileURL(path.resolve(fixture.projectRoot, "lens-review-worker.mjs")).href;
  return await import(`${wrapperUrl}?fixture=${Date.now()}`) as InstalledReviewWorkerModule;
};

test("review wrapper bypasses non-HTML and injects both widget scripts exactly once", async () => {
  const globalWithRewriter = globalThis as typeof globalThis & { HTMLRewriter: typeof FixtureHtmlRewriter };
  const priorRewriter = globalWithRewriter.HTMLRewriter;
  globalWithRewriter.HTMLRewriter = FixtureHtmlRewriter;
  try {
    const workerModule = await importInstalledReviewWorker("wrapper-injection") as {
      default: { fetch: (request: Request, env: { ASSETS: { fetch: (request: Request) => Promise<Response> } }) => Promise<Response> };
    };
    const request = new Request("https://fixture.example/");
    const nonHtml = new Response("asset", { headers: { "content-type": "text/plain" } });
    expect(await workerModule.default.fetch(request, { ASSETS: { fetch: async () => nonHtml } })).toBe(nonHtml);

    const sourceHtml = '<html><head><script src="https://lens.tamdoma.ai/widget.js"></script></head><body>Site<!-- https://lens.tamdoma.ai/widget-runtime.js --><script src="https://lens.tamdoma.ai/widget-runtime.js"></script><script src="https://lens.tamdoma.ai/widget.js"></script></body></html>';
    const htmlResponse = await workerModule.default.fetch(request, {
      ASSETS: { fetch: async () => new Response(sourceHtml, {
        headers: {
          "content-type": "text/html",
          "content-security-policy": "script-src 'self',style-src 'self'",
        },
      }) },
    });
    const injected = await htmlResponse.text();
    const document = parse(injected);
    expect(document.querySelectorAll('script[src="https://lens.tamdoma.ai/widget-runtime.js"]')).toHaveLength(1);
    expect(document.querySelectorAll('head script[src="https://lens.tamdoma.ai/widget-runtime.js"]')).toHaveLength(1);
    expect(document.querySelectorAll('script[src="https://lens.tamdoma.ai/widget.js"]')).toHaveLength(1);
    expect(document.querySelectorAll('body script[src="https://lens.tamdoma.ai/widget.js"]')).toHaveLength(1);
    expect(htmlResponse.headers.get("content-security-policy")).toContain(",style-src");

    const repeatResponse = await workerModule.default.fetch(request, {
      ASSETS: { fetch: async () => new Response(injected, { headers: { "content-type": "text/html" } }) },
    });
    const repeated = parse(await repeatResponse.text());
    expect(repeated.querySelectorAll('head script[src="https://lens.tamdoma.ai/widget-runtime.js"]')).toHaveLength(1);
    expect(repeated.querySelectorAll('body script[src="https://lens.tamdoma.ai/widget.js"]')).toHaveLength(1);
  } finally {
    globalWithRewriter.HTMLRewriter = priorRewriter;
  }
});

test("review wrapper CSP literals and reconciliation stay in parity with the canonical contract", async () => {
  const workerModule = await importInstalledReviewWorker("wrapper-parity") as {
    RUNTIME_URL: string;
    WIDGET_URL: string;
    reconcilePolicy: (policyText: string) => string;
  };
  expect({
    runtime: workerModule.RUNTIME_URL,
    widget: workerModule.WIDGET_URL,
  }).toEqual({
    runtime: REVIEW_RUNTIME_URL,
    widget: REVIEW_WIDGET_URL,
  });

  for (const fixture of REVIEW_CSP_CASES) {
    const outputPolicies = fixture.inputPolicies.map(workerModule.reconcilePolicy);
    expect(outputPolicies, fixture.name).toEqual([...fixture.expectedOutputPolicies]);
    expect(outputPolicies.map(workerModule.reconcilePolicy), `${fixture.name} idempotence`).toEqual(outputPolicies);
    outputPolicies.forEach((policyText, policyIndex) => {
      const parsedInput = parsePolicy(fixture.inputPolicies[policyIndex]);
      const parsedOutput = parsePolicy(policyText);
      const changedIndexes = new Set(REVIEW_REQUEST_KINDS.flatMap((requestKind) => {
        return REVIEW_CSP_REQUIREMENTS[requestKind].directiveChains.flatMap((chain) => {
          const index = chain
            .map((name) => parsedInput.directives.findIndex((directive) => directive.name === name))
            .find((directiveIndex) => directiveIndex >= 0) ?? -1;
          return index >= 0 && parsedInput.directives[index]?.name !== "default-src" ? [index] : [];
        });
      }));
      parsedInput.directives.forEach((directive, directiveIndex) => {
        if (!changedIndexes.has(directiveIndex)) {
          expect(parsedOutput.directives[directiveIndex], `${fixture.name} directive ${directiveIndex}`).toEqual(directive);
        }
      });
      const evaluateOutput = () => REVIEW_REQUEST_KINDS.map((requestKind) => evaluate(parsedOutput, requestKind));
      if (fixture.expectedEvaluationSyntaxError) {
        expect(evaluateOutput, fixture.name).toThrow(ReviewCspSyntaxError);
      } else {
        const verdicts = evaluateOutput();
        expect(verdicts.map((verdict) => verdict.governing_directives), fixture.name)
          .toEqual(Object.values(fixture.expectedEffectiveDirectives[policyIndex]));
        expect(verdicts.every((verdict) => verdict.allowed), fixture.name).toBe(fixture.expectedOutputAllowed ?? true);
      }
    });
  }
});

test("review wrapper reconciles every enforced header and meta policy without touching report-only policy", async () => {
  const globalWithRewriter = globalThis as typeof globalThis & { HTMLRewriter: typeof FixtureHtmlRewriter };
  const priorRewriter = globalWithRewriter.HTMLRewriter;
  globalWithRewriter.HTMLRewriter = FixtureHtmlRewriter;
  try {
    const workerModule = await importInstalledReviewWorker("wrapper-policy") as {
      default: { fetch: (request: Request, env: { ASSETS: { fetch: (request: Request) => Promise<Response> } }) => Promise<Response> };
    };
    const multiPolicy = REVIEW_CSP_CASES.find((fixture) => fixture.name === "multiple-enforced-policies")!;
    const metaPolicy = REVIEW_CSP_CASES.find((fixture) => fixture.name === "meta-only-refusal")!;
    const defaultNonePolicy = REVIEW_CSP_CASES.find((fixture) => fixture.name === "default-only-none")!;
    const commaPolicy = REVIEW_CSP_CASES.find((fixture) => fixture.name === "comma-bearing-meta-source-path")!;
    const contentlessMeta = '<meta http-equiv="Content-Security-Policy">';
    const sourceHtml = `<html><head><meta http-equiv="refresh" content="0"><meta http-equiv="CONTENT-SECURITY-POLICY" content="${metaPolicy.inputPolicies[0]}"><meta http-equiv="Content-Security-Policy" content="${defaultNonePolicy.inputPolicies[0]}"><meta http-equiv="Content-Security-Policy" content="${commaPolicy.inputPolicies[0]}">${contentlessMeta}</head><body>Site</body></html>`;
    const response = await workerModule.default.fetch(new Request("https://fixture.example/"), {
      ASSETS: {
        fetch: async () => new Response(sourceHtml, {
          headers: {
            "content-type": "text/html",
            "content-security-policy": multiPolicy.inputPolicies.join(", "),
            "content-security-policy-report-only": "default-src 'none'",
          },
        }),
      },
    });
    expect(response.headers.get("content-security-policy")).toBe(multiPolicy.expectedOutputPolicies.join(", "));
    expect(response.headers.get("content-security-policy-report-only")).toBe("default-src 'none'");
    const responseHtml = await response.text();
    expect(responseHtml).toContain(contentlessMeta);
    const document = parse(responseHtml);
    const cspMeta = document.querySelectorAll("meta").filter((element) => element.getAttribute("http-equiv")?.toLowerCase() === "content-security-policy");
    expect(cspMeta.map((element) => element.getAttribute("content"))).toEqual([
      metaPolicy.expectedOutputPolicies[0],
      defaultNonePolicy.expectedOutputPolicies[0],
      commaPolicy.expectedOutputPolicies[0],
      undefined,
    ]);
    expect(document.querySelector('meta[http-equiv="refresh"]')?.getAttribute("content")).toBe("0");
  } finally {
    globalWithRewriter.HTMLRewriter = priorRewriter;
  }
});

test("review config adds only main and the named assets binding to the static shape", async () => {
  const fixture = await createFixture("review-config-shape");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const reviewConfig = wranglerReviewConfigFromProject({
    ...config,
    review: { mode: "on", wrapper_path: "lens-review-worker.mjs" },
  });
  expect(reviewConfig).toEqual({
    name: "fixture-site",
    compatibility_date: "2026-06-11",
    main: "lens-review-worker.mjs",
    assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: true },
  });
  expect(Object.keys(reviewConfig).sort()).toEqual(["assets", "compatibility_date", "main", "name"]);
});

test("review config assertion accepts the behavior triple and rejects malformed worker-first values", () => {
  const projectRoot = path.resolve("fixture-project");
  const wrapperPath = path.join(projectRoot, "lens-review-worker.mjs");
  const valid = reviewConfigCandidate();
  expect(() => assertReviewConfig(valid, wrapperPath, projectRoot)).not.toThrow();
  for (const runWorkerFirst of [false, ["/api/*"], undefined]) {
    const candidate: WranglerReviewConfigCandidate = {
      ...valid,
      assets: { ...valid.assets, run_worker_first: runWorkerFirst },
    };
    expect(() => assertReviewConfig(candidate, wrapperPath, projectRoot)).toThrow("INVALID_CONFIG");
  }
});

test("review config assertion rejects wrong binding and resolved main with diagnostic context", () => {
  const projectRoot = path.resolve("fixture-project");
  const wrapperPath = path.join(projectRoot, "lens-review-worker.mjs");
  const valid = reviewConfigCandidate();
  expect(() => assertReviewConfig({ ...valid, assets: { ...valid.assets, binding: "STATIC" } }, wrapperPath, projectRoot))
    .toThrow("assets.binding");
  try {
    assertReviewConfig({ ...valid, main: "other-worker.mjs" }, wrapperPath, projectRoot);
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect(error).toMatchObject({ code: "INVALID_CONFIG", phase: "validation/preflight", context: { member: "main", observed_value: "other-worker.mjs" } });
    return;
  }
  throw new Error("expected review config assertion to halt");
});

test("static review-off assertion accepts only the media worker config and rejects every deviation", () => {
  const valid: Parameters<typeof assertStaticReviewOffConfig>[0] = {
    name: "fixture-site",
    compatibility_date: "2026-06-11",
    main: "media-worker.mjs",
    assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: [...EXPECTED_MEDIA_PATTERNS] },
  };
  expect(() => assertStaticReviewOffConfig(valid)).not.toThrow();
  expect(() => assertStaticReviewOffConfig({ ...valid, main: "lens-review-worker.mjs" })).toThrow("REVIEW_MODE_ACTIVE");
  expect(() => assertStaticReviewOffConfig({ ...valid, main: undefined as never })).toThrow("REVIEW_MODE_ACTIVE");
  expect(() => assertStaticReviewOffConfig({ ...valid, assets: { ...valid.assets, binding: undefined as never } })).toThrow("REVIEW_MODE_ACTIVE");
  expect(() => assertStaticReviewOffConfig({ ...valid, assets: { ...valid.assets, run_worker_first: true } })).toThrow("REVIEW_MODE_ACTIVE");
  expect(() => assertStaticReviewOffConfig({
    ...valid,
    assets: { ...valid.assets, run_worker_first: EXPECTED_MEDIA_PATTERNS.slice(2) },
  })).toThrow("REVIEW_MODE_ACTIVE");
  expect(() => assertStaticReviewOffConfig({
    ...valid,
    assets: { ...valid.assets, run_worker_first: [...EXPECTED_MEDIA_PATTERNS, "/video/*"] },
  })).toThrow("REVIEW_MODE_ACTIVE");
  expect(() => assertStaticReviewOffConfig({
    ...valid,
    assets: { ...valid.assets, run_worker_first: ["/*.mp4", ...EXPECTED_MEDIA_PATTERNS] },
  })).toThrow("REVIEW_MODE_ACTIVE");
});

test("exact-file review commits never stage undeclared paths and reject project escapes", async () => {
  const calls: string[][] = [];
  const git = async (args: string[]) => {
    calls.push(args);
    if (args[0] === "status") return { exit_code: 0, stdout: " M wrangler.jsonc\n", stderr: "" };
    if (args[0] === "rev-parse") return { exit_code: 0, stdout: "commit-123\n", stderr: "" };
    return { exit_code: 0, stdout: "", stderr: "" };
  };
  const commit = await commitExactFiles({
    project_root: "website",
    files: ["wrangler.jsonc", "src/pages/index.astro"],
    message: "review refresh",
    dry_run: false,
    git,
  });
  expect(commit).toBe("commit-123");
  expect(calls.find((args) => args[0] === "add")).toEqual([
    "add", "--", "wrangler.jsonc", "src/pages/index.astro",
  ]);
  expect(calls.some((args) => args.includes("-A"))).toBe(false);
  await expect(commitExactFiles({
    project_root: "website",
    files: ["../outside.txt"],
    message: "invalid",
    dry_run: false,
    git,
  })).rejects.toThrow("SOURCE_COMMIT_FAILED");
});

test("review remote verification rejects a production branch that does not carry the expected commit", async () => {
  await expect(verifyRemoteProductionCommit({
    project_root: ".",
    production_branch: "main",
    remote: { mode: "configured", name: "origin" },
    expected_commit: "expected-head",
    dry_run: false,
    git: async (args) => args[0] === "ls-remote"
      ? { exit_code: 0, stdout: "stale-head\trefs/heads/main\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "unexpected git command" },
  })).rejects.toThrow("REMOTE_COMMIT_MISMATCH");
});

test("configured transport preserves non-fast-forward refusal and both helper dry runs", async () => {
  const calls: string[][] = [];
  const git = async (args: string[]) => {
    calls.push(args);
    if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
    if (args[0] === "ls-remote") return { exit_code: 0, stdout: "remote-head\trefs/heads/main\n", stderr: "" };
    return { exit_code: 1, stdout: "", stderr: "not an ancestor" };
  };
  await expect(pushProductionBranch({
    project_root: ".",
    production_branch: "main",
    remote: { mode: "configured", name: "origin" },
    dry_run: false,
    git,
  })).rejects.toThrow("remote production branch diverged");
  const callsAfterRefusal = calls.length;
  await expect(pushProductionBranch({
    project_root: ".",
    production_branch: "main",
    remote: { mode: "configured", name: "origin" },
    dry_run: true,
    git,
  })).resolves.toBe(false);
  await expect(verifyRemoteProductionCommit({
    project_root: ".",
    production_branch: "main",
    remote: { mode: "configured", name: "origin" },
    expected_commit: "local-head",
    dry_run: true,
    git,
  })).resolves.toBe(false);
  expect(calls).toHaveLength(callsAfterRefusal);
});

test("review widget probe accepts exactly-once scripts in their canonical elements", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response(
    '<html><head><script src="https://lens.tamdoma.ai/widget-runtime.js"></script></head><body><script src="https://lens.tamdoma.ai/widget.js"></script></body></html>',
    { status: 200, headers: { "content-type": "text/html" } },
  )) as typeof fetch;
  await expect(probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present")).resolves.toMatchObject({
    runtime_count: 1,
    widget_count: 1,
    runtime_in_head: true,
    widget_in_body: true,
  });
});

test("review widget probe rejects deceptive URL text and wrong script placement", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  globalThis.fetch = fixtureFetch(async () => new Response(
    '<html><head><!-- https://lens.tamdoma.ai/widget-runtime.js --><script src="https://lens.tamdoma.ai/widget.js"></script></head><body>https://lens.tamdoma.ai/widget.js<script src="https://lens.tamdoma.ai/widget-runtime.js"></script></body></html>',
    { status: 200, headers: { "content-type": "text/html" } },
  )) as typeof fetch;
  await expect(probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present")).rejects.toThrow("REVIEW_WIDGET_PROBE_FAILED");
});

test("review widget probe prioritizes observed CSP refusal over placement failure", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  globalThis.fetch = fixtureFetch(async () => new Response(
    "<html><head></head><body></body></html>",
    {
      status: 200,
      headers: { "content-type": "text/html", "content-security-policy": "default-src 'none'" },
    },
  ));
  try {
    await probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("REVIEW_CSP_REFUSED");
    expect((error as DeployHalt).context.policies).toBeString();
    expect((error as DeployHalt).context.failing_request_kinds).toBe(JSON.stringify(REVIEW_REQUEST_KINDS));
    expect(JSON.parse((error as DeployHalt).context.failing_verdicts as string)[0]).toMatchObject({
      source: "header",
      index: 0,
      governing_directives: ["default-src"],
      required_source: REVIEW_SCRIPT_ORIGIN,
      allowed: false,
    });
    return;
  }
  throw new Error("combined placement and CSP failure should prioritize CSP refusal");
});

test("review widget probe refuses an image-blocking enforced policy naming image-element", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  globalThis.fetch = fixtureFetch(async () => new Response(
    `<html><head><script src="${REVIEW_RUNTIME_URL}"></script></head><body><script src="${REVIEW_WIDGET_URL}"></script></body></html>`,
    {
      status: 200,
      headers: { "content-type": "text/html", "content-security-policy": "img-src 'none'" },
    },
  ));
  try {
    await probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("REVIEW_CSP_REFUSED");
    // One element by construction: nothing else in this policy can fail.
    expect((error as DeployHalt).context.failing_request_kinds).toBe('["image-element"]');
    return;
  }
  throw new Error("a policy refusing image loads from the Lens API origin should have halted the review probe");
});

test("review widget probe classifies restrictive CSP only after response eligibility", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  const responses = [
    { status: 503, contentType: "text/html" },
    { status: 200, contentType: "application/json" },
  ];
  for (const fixture of responses) {
    globalThis.fetch = fixtureFetch(async () => new Response("{}", {
      status: fixture.status,
      headers: { "content-type": fixture.contentType, "content-security-policy": "default-src 'none'" },
    }));
    try {
      await probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present");
    } catch (error) {
      expect(error).toBeInstanceOf(DeployHalt);
      expect((error as DeployHalt).code, `${fixture.status} ${fixture.contentType}`).toBe("REVIEW_WIDGET_PROBE_FAILED");
      continue;
    }
    throw new Error(`${fixture.status} ${fixture.contentType} should fail response eligibility`);
  }
});

test("review widget probe retries transient observations before succeeding", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  let calls = 0;
  globalThis.fetch = fixtureFetch(async () => {
    calls += 1;
    const body = calls < 3
      ? '<html><head></head><body>not ready</body></html>'
      : '<html><head><script src="https://lens.tamdoma.ai/widget-runtime.js"></script></head><body><script src="https://lens.tamdoma.ai/widget.js"></script></body></html>';
    return new Response(body, { status: 200, headers: { "content-type": "text/html" } });
  }) as typeof fetch;
  await expect(probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present")).resolves.toMatchObject({ runtime_count: 1, widget_count: 1 });
  expect(calls).toBe(3);
});

test("review widget probe evaluates every header and meta policy from the shared cases", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  const scripts = `<script src="${REVIEW_RUNTIME_URL}"></script></head><body><script src="${REVIEW_WIDGET_URL}"></script>`;
  for (const fixture of REVIEW_CSP_CASES.filter((candidate) => candidate.connector !== undefined)) {
    const headerCount = fixture.connector!.headerPolicyCount;
    const headerPolicies = fixture.inputPolicies.slice(0, headerCount);
    const metaPolicies = fixture.inputPolicies.slice(headerCount);
    const metas = metaPolicies.map((policy) => `<meta http-equiv="Content-Security-Policy" content="${policy}">`).join("");
    globalThis.fetch = fixtureFetch(async () => new Response(`<html><head>${metas}${scripts}</body></html>`, {
      status: 200,
      headers: {
        "content-type": "text/html",
        ...(headerPolicies.length === 0 ? {} : { "content-security-policy": headerPolicies.join(", ") }),
        ...(fixture.reportOnlyPolicies === undefined ? {} : { "content-security-policy-report-only": fixture.reportOnlyPolicies.join(", ") }),
      },
    }));
    if (fixture.connector!.expectedAllowed) {
      const evidence = await probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present");
      expect(evidence.csp_proof.status, fixture.name).toBe("verified");
    } else {
      try {
        await probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present");
      } catch (error) {
        expect(error, fixture.name).toBeInstanceOf(DeployHalt);
        expect((error as DeployHalt).code, fixture.name).toBe("REVIEW_CSP_REFUSED");
        if (fixture.connector!.expectedSyntaxError) {
          expect((error as DeployHalt).context.error, fixture.name).toBeString();
        } else {
          expect((error as DeployHalt).context.failing_request_kinds, fixture.name).toBeString();
        }
        continue;
      }
      throw new Error(`${fixture.name} should have refused the required Lens request`);
    }
  }
});

test("review widget probe classifies malformed enforced policy as CSP refusal", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  globalThis.fetch = fixtureFetch(async () => new Response(
    `<html><head><script src="${REVIEW_RUNTIME_URL}"></script></head><body><script src="${REVIEW_WIDGET_URL}"></script></body></html>`,
    {
      status: 200,
      headers: { "content-type": "text/html", "content-security-policy": "script@src 'self'" },
    },
  ));
  try {
    await probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("REVIEW_CSP_REFUSED");
    expect((error as DeployHalt).context.error).toContain("directive name is malformed");
    return;
  }
  throw new Error("malformed enforced policy should have halted review proof");
});

test("review widget probe discards restrictive review-off policies", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response("<html><head></head><body></body></html>", {
    status: 200,
    headers: { "content-type": "text/html", "content-security-policy": "default-src 'none'" },
  }));
  await expect(probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "absent")).resolves.toMatchObject({
    csp_proof: { status: "not-required", reason: "review_absent" },
  });
});

test("review widget probe skips content-less CSP meta elements", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response(
    `<html><head><meta http-equiv="Content-Security-Policy"><script src="${REVIEW_RUNTIME_URL}"></script></head><body><script src="${REVIEW_WIDGET_URL}"></script></body></html>`,
    { status: 200, headers: { "content-type": "text/html" } },
  ));
  await expect(probeReviewWidget("https://fixture-site.tamdoma.workers.dev/", "present")).resolves.toMatchObject({
    csp_proof: { status: "verified", policies: [], verdicts: [] },
  });
});

test("review_deploy handoff schema requires declared affected files", () => {
  const valid = validateWithSchema(deployHandoffSchema, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h5",
    inputs: {
      deploy_action: "review_deploy",
      project_root: "website",
      project_config_path: ".spec/workspaces/website/infrastructure/deploy.yaml",
      registry_path: ".spec/shared/infrastructure/deploy-accounts.yaml",
      affected_files: [],
    },
    outputs: { log_path: ".spec/workspaces/website/logs/review-deploy.log" },
  });
  const invalid = validateWithSchema(deployHandoffSchema, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h6",
    inputs: {
      deploy_action: "review_deploy",
      project_root: "website",
      project_config_path: ".spec/workspaces/website/infrastructure/deploy.yaml",
      registry_path: ".spec/shared/infrastructure/deploy-accounts.yaml",
    },
    outputs: { log_path: ".spec/workspaces/website/logs/review-deploy.log" },
  });
  expect(valid).toBe(true);
  expect(invalid).toBe(false);
});

test("review_deploy config-only first enable commits the wrapper config and persists evidence", async () => {
  const fixture = await createFixture("review-deploy-config-only");
  await prepareReviewDeployFixture(fixture);
  const events: string[] = [];
  seedDeployDispatchContext("review-deploy-config-only", fixture.reviewDeployHandoffPath, path.join(fixture.logsDir, "review-deploy.log"));
  const evidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), successfulReviewDependencies(events));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(events).toEqual([
    "commit:wrangler.jsonc,lens-review-worker.mjs,review-csp-contract.ts,media-range.mjs,media-worker.mjs",
    "push",
    "verify-remote",
    "trigger-build",
    "probe",
  ]);
  expect(evidence.affected_files).toEqual(["lens-review-worker.mjs", "review-csp-contract.ts", "media-range.mjs", "media-worker.mjs"]);
  expect(evidence.remote_commit_verified).toBe(true);
  expect(config.review?.mode).toBe("on");
  expect(config.review?.build_evidence_path).toBe(path.resolve(fixture.logsDir, "workers-review-deploy.json"));
  expect(config.review?.probe_evidence_path).toBe(path.resolve(fixture.logsDir, "workers-review-deploy.json"));
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  const persisted = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-review-deploy.json"), "utf8"));
  expect(persisted.widget_probe.csp_proof.policies).toHaveLength(1);
  // Each kind is evaluated exactly once per policy, whatever the kind count.
  expect(persisted.widget_probe.csp_proof.verdicts).toHaveLength(REVIEW_REQUEST_KINDS.length);
  expect(persisted.widget_probe.csp_proof.verdicts.map((verdict: { request_kind: string }) => verdict.request_kind))
    .toEqual([...REVIEW_REQUEST_KINDS]);
  expect(validateWithSchema(deployLogSchema, persisted)).toBe(true);
  await expectDoneFacts(path.join(fixture.logsDir, "review-deploy.log"), "workers-review-deploy.json");
});

test("review_deploy assertion failure preserves deployment inputs and performs no outward action", async () => {
  const fixture = await createFixture("review-deploy-invalid-rendering");
  await prepareReviewDeployFixture(fixture);
  const wranglerConfigPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  const projectConfigBefore = await readFile(fixture.projectConfigPath, "utf8");
  const wranglerConfigBefore = await readFile(wranglerConfigPath, "utf8");
  const events: string[] = [];
  const rejectReviewConfig: typeof assertReviewConfig = () => {
    throw new DeployHalt("INVALID_CONFIG", "fixture malformed review config", "validation/preflight");
  };

  await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
    ...successfulReviewDependencies(events),
    assertReviewConfig: rejectReviewConfig,
  })).rejects.toThrow("INVALID_CONFIG");

  expect(await readFile(fixture.projectConfigPath, "utf8")).toBe(projectConfigBefore);
  expect(await readFile(wranglerConfigPath, "utf8")).toBe(wranglerConfigBefore);
  expect(events).toEqual([]);
  const deployError: { error_code: string; build_uuid?: string } = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(deployError.error_code).toBe("INVALID_CONFIG");
  expect(deployError.build_uuid).toBeUndefined();
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("review_deploy dry run records no fabricated CSP observations and performs no probe fetch", async () => {
  const fixture = await createFixture("review-deploy-dry-run-csp");
  await prepareReviewDeployFixture(fixture);
  const handoff = JSON.parse(await readFile(fixture.reviewDeployHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  handoff.inputs.dry_run = true;
  await writeJson(fixture.reviewDeployHandoffPath, handoff);
  const evidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
    ...successfulReviewDependencies(),
    probeReviewWidget: async () => { throw new Error("dry run invoked the review probe"); },
  });
  expect(evidence.widget_probe.csp_proof).toEqual({ status: "not-required", reason: "dry_run" });
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("review evidence types and schema reject impossible proof combinations", async () => {
  expect(REVIEW_EVIDENCE_TYPE_ASSERTIONS).toEqual([false, false, false, false, false, false]);
  const fixture = await createFixture("review-evidence-closed-unions");
  await prepareReviewDeployFixture(fixture);
  const live = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), successfulReviewDependencies());
  if (live.dry_run) throw new Error("live fixture unexpectedly produced dry-run evidence");
  const dryProbe: DryRunReviewProbe = {
    status_code: 0,
    content_type: "dry_run",
    runtime_count: 0,
    widget_count: 0,
    runtime_in_head: false,
    widget_in_body: false,
    csp_proof: { status: "not-required", reason: "dry_run" },
  };
  const absentProbe = await successfulReviewOffProbe();
  const dry = { ...live, dry_run: true, widget_probe: dryProbe };
  const reviewOff = {
    _schema_version: "3.0.0",
    _deploy_run_id: "review-off-schema",
    deploy_action: "review_off",
    dry_run: false,
    worker_name: "fixture-site",
    wrangler_config_path: "wrangler.jsonc",
    commit_sha: "commit",
    remote_commit_verified: true,
    build_uuid: "build",
    build_status: "success",
    static_config_proof: { main: "media-worker.mjs", run_worker_first: [...EXPECTED_MEDIA_PATTERNS] },
    media: { status: "none", commit_sha: "commit" },
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    widget_probe: absentProbe,
    iso_timestamp: "2026-08-07T00:00:00.000Z",
  };
  expect(validateWithSchema(deployLogSchema, live)).toBe(true);
  expect(validateWithSchema(deployLogSchema, dry)).toBe(true);
  expect(validateWithSchema(deployLogSchema, reviewOff)).toBe(true);
  for (const invalid of [
    { ...live, widget_probe: absentProbe },
    { ...live, widget_probe: dryProbe },
    { ...dry, widget_probe: live.widget_probe },
    { ...dry, widget_probe: absentProbe },
    { ...reviewOff, widget_probe: live.widget_probe },
    { ...reviewOff, widget_probe: dryProbe },
  ]) {
    expect(validateWithSchema(deployLogSchema, invalid)).toBe(false);
  }
});

test("review CSP verdict schema binds request kinds to canonical directive chains", async () => {
  const fixture = await createFixture("review-verdict-closed-union");
  await prepareReviewDeployFixture(fixture);
  const evidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), successfulReviewDependencies());
  if (evidence.dry_run) throw new Error("live fixture unexpectedly produced dry-run evidence");
  const [scriptVerdict, ...remainingVerdicts] = evidence.widget_probe.csp_proof.verdicts;
  if (scriptVerdict === undefined) throw new Error("fixture did not produce a script verdict");
  const inlineStyleVerdict = evidence.widget_probe.csp_proof.verdicts.find((verdict) =>
    verdict.request_kind === "inline-style");
  if (inlineStyleVerdict === undefined) throw new Error("fixture did not produce an inline-style verdict");
  const invalidVerdicts = [
    { ...scriptVerdict, governing_directives: ["img-src"] },
    { ...scriptVerdict, governing_directives: ["connect-src"] },
    { ...inlineStyleVerdict, governing_directives: ["style-src-attr", "style-src-elem"] },
    { ...inlineStyleVerdict, governing_directives: ["style-src"] },
  ];
  for (const invalidVerdict of invalidVerdicts) {
    const invalid = {
      ...evidence,
      widget_probe: {
        ...evidence.widget_probe,
        csp_proof: {
          ...evidence.widget_probe.csp_proof,
          verdicts: [invalidVerdict, ...remainingVerdicts.filter((verdict) =>
            verdict.request_kind !== invalidVerdict.request_kind)],
        },
      },
    };
    expect(validateWithSchema(deployLogSchema, invalid)).toBe(false);
  }

  // An image-element proof governed by img-src, by default-src and by no
  // directive validates; the same verdict governed by connect-src is rejected.
  const imageProof = evaluatePolicyOccurrences([
    { source: "header", index: 0, policy: parsePolicy(`img-src ${REVIEW_API_ORIGIN}`) },
    { source: "header", index: 1, policy: parsePolicy(`default-src ${REVIEW_API_ORIGIN}`) },
    { source: "header", index: 2, policy: parsePolicy("base-uri 'self'") },
  ]);
  const imageVerdicts = imageProof.verdicts.filter((verdict) => verdict.request_kind === "image-element");
  expect(imageVerdicts.map((verdict) => verdict.governing_directives)).toEqual([["img-src"], ["default-src"], [null]]);
  const imageEvidence = {
    ...evidence,
    widget_probe: {
      ...evidence.widget_probe,
      csp_proof: { status: "verified" as const, policies: imageProof.policies, verdicts: imageVerdicts },
    },
  };
  expect(validateWithSchema(deployLogSchema, imageEvidence)).toBe(true);
  const connectGoverned = {
    ...imageEvidence,
    widget_probe: {
      ...imageEvidence.widget_probe,
      csp_proof: {
        ...imageEvidence.widget_probe.csp_proof,
        verdicts: [{ ...imageVerdicts[0], governing_directives: ["connect-src"] }],
      },
    },
  };
  expect(validateWithSchema(deployLogSchema, connectGoverned)).toBe(false);
});

test("review_deploy build failure leaves conservative review-on state without evidence pointers", async () => {
  const fixture = await createFixture("review-deploy-build-failure");
  await expectReviewDeployFailureKeepsModeOn(fixture, {
    ...successfulReviewDependencies(),
    createCfRestClient: () => reviewBuildClient("failed"),
  }, "BUILD_POLL_FAILED");
  const deployError: { build_uuid?: string } = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(deployError.build_uuid).toBe("review-build-1");
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("review_deploy widget failure leaves conservative review-on state without evidence pointers", async () => {
  const fixture = await createFixture("review-deploy-widget-failure");
  await expectReviewDeployFailureKeepsModeOn(fixture, {
    ...successfulReviewDependencies(),
    probeReviewWidget: async () => { throw new DeployHalt("REVIEW_WIDGET_PROBE_FAILED", "missing widget", "validation/review-widget"); },
  }, "REVIEW_WIDGET_PROBE_FAILED");
});

test("review_deploy persists REVIEW_CSP_REFUSED as a schema-valid deploy error", async () => {
  const fixture = await createFixture("review-deploy-csp-refused");
  await expectReviewDeployFailureKeepsModeOn(fixture, {
    ...successfulReviewDependencies(),
    probeReviewWidget: async () => {
      throw new DeployHalt("REVIEW_CSP_REFUSED", "policy refused stylesheet-element", "validation/review-csp", {
        policies: "[]",
        failing_request_kinds: '["stylesheet-element"]',
        failing_verdicts: '[{"source":"header","index":0,"request_kind":"stylesheet-element","governing_directives":["style-src"],"required_source":"https://styles.example","allowed":false}]',
      });
    },
  }, "REVIEW_CSP_REFUSED");
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(deployError).toMatchObject({
    _schema_version: "1.2.0",
    error_code: "REVIEW_CSP_REFUSED",
    context: {
      policies: "[]",
      failing_request_kinds: '["stylesheet-element"]',
      failing_verdicts: '[{"source":"header","index":0,"request_kind":"stylesheet-element","governing_directives":["style-src"],"required_source":"https://styles.example","allowed":false}]',
    },
  });
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("review_deploy uses a configured origin without GitHub credentials", async () => {
  const fixture = await createFixture("review-deploy-configured-origin");
  await prepareReviewDeployFixture(fixture);
  delete process.env.GITHUB_REPO_TOKEN;
  const events: string[] = [];
  const evidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), successfulReviewDependencies(events));
  expect(evidence.build_status).toBe("success");
  expect(events).toContain("trigger-build");
});

test("review_deploy pins its build to the committed review sha", async () => {
  const fixture = await createFixture("review-deploy-pinned-build");
  await prepareReviewDeployFixture(fixture);
  const pinned: Array<string | undefined> = [];
  const client = {
    ...reviewBuildClient("success"),
    triggerBuild: async (_triggerUuid: string, _branch: string, commitHash?: string) => {
      pinned.push(commitHash);
      return "review-build-1";
    },
    buildCommit: async () => "review-commit-1",
  } as CfRestClient;

  await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
    ...successfulReviewDependencies(),
    createCfRestClient: () => client,
  });

  expect(pinned).toEqual(["review-commit-1"]);
});

test("review_deploy halts BUILD_COMMIT_MISMATCH when the build record carries a different commit", async () => {
  const fixture = await createFixture("review-deploy-commit-mismatch");
  await prepareReviewDeployFixture(fixture);
  const client = {
    ...reviewBuildClient("success"),
    buildCommit: async () => "0000000000000000000000000000000000000000",
  } as CfRestClient;

  const error = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
    ...successfulReviewDependencies(),
    createCfRestClient: () => client,
  }).then(
    () => { throw new Error("expected BUILD_COMMIT_MISMATCH"); },
    (reason) => reason as DeployHalt,
  );

  expect(error.code).toBe("BUILD_COMMIT_MISMATCH");
  expect(error.context).toMatchObject({ build_uuid: "review-build-1", expected: "review-commit-1", recorded: "0000000000000000000000000000000000000000" });
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.review?.mode).toBe("on");
  expect(existsSync(path.join(fixture.logsDir, "workers-review-deploy.json"))).toBe(false);
});

test("review_deploy rejects remote production commit divergence", async () => {
  const fixture = await createFixture("review-deploy-remote-divergence");
  await expectReviewDeployFailureKeepsModeOn(fixture, {
    ...successfulReviewDependencies(),
    verifyRemoteProductionCommit: async () => {
      throw new DeployHalt("REMOTE_COMMIT_MISMATCH", "remote head differs", "validation/source-commit");
    },
  }, "REMOTE_COMMIT_MISMATCH");
});

test("prep persists optional build poll budget", async () => {
  const fixture = await createFixture("poll-budget");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { build_poll_budget_seconds?: number } };
  handoff.inputs.build_poll_budget_seconds = 1800;
  await writeJson(fixture.prepHandoffPath, handoff);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { worker: { build_poll_budget_seconds?: number } };
  expect(config.worker.build_poll_budget_seconds).toBe(1800);
});

test("prep persists optional liveness routes", async () => {
  const fixture = await createFixture("liveness-routes");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { liveness_routes?: string[] } };
  handoff.inputs.liveness_routes = ["/v/a", "/v/b"];
  await writeJson(fixture.prepHandoffPath, handoff);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { worker: { liveness_routes?: string[] } };
  expect(config.worker.liveness_routes).toEqual(["/v/a", "/v/b"]);
});

test("prep anchors the local build root to project_root and derives assets.directory from repo_subdirectory", async () => {
  const fixture = await createFixture("prep-subfolder");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
  handoff.inputs.repo_subdirectory = "website";
  handoff.inputs.output_dir = "website/dist";
  await writeJson(fixture.prepHandoffPath, handoff);

  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.worker.repo_subdirectory).toBe("website");
  const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as { assets: { directory: string } };
  expect(wranglerConfig.assets.directory).toBe("dist");
  expect(existsSync(path.join(fixture.projectRoot, "lens-review-worker.mjs"))).toBe(true);
});

test("bring_up wires both build triggers with worker.repo_subdirectory", async () => {
  const fixture = await createFixture("bring-up-subfolder-trigger");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  const prepHandoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
  prepHandoff.inputs.repo_subdirectory = "website";
  prepHandoff.inputs.output_dir = "website/dist";
  await writeJson(fixture.prepHandoffPath, prepHandoff);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const bringUpHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete bringUpHandoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, bringUpHandoff);
  const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);

  await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

  const triggerPosts = requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers"));
  expect(triggerPosts).toHaveLength(2);
  for (const request of triggerPosts) {
    expect(JSON.parse(request.body as string)).toMatchObject({ root_directory: "website" });
  }
});

test("prep halts INVALID_CONFIG when output_dir escapes repo_subdirectory", async () => {
  const fixture = await createFixture("prep-subfolder-escape");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
  handoff.inputs.repo_subdirectory = "website";
  handoff.inputs.output_dir = "dist";
  await writeJson(fixture.prepHandoffPath, handoff);

  const escapeError = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => Promise.reject(new Error("expected INVALID_CONFIG")),
    (error: unknown) => error as DeployHalt,
  );
  expect(escapeError.code).toBe("INVALID_CONFIG");
  expect(escapeError.phase).toBe("validation/preflight");
  expect(escapeError.message).toContain("repo clone root");
  expect(escapeError.context).toMatchObject({
    output_dir: "dist",
    repo_subdirectory: "website",
    expected_output_dir: "website/dist",
  });
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    error_message: string;
    context?: { expected_output_dir?: string };
  };
  expect(deployError.error_code).toBe("INVALID_CONFIG");
  expect(deployError.error_message).toContain("repo clone root");
  expect(deployError.context?.expected_output_dir).toBe("website/dist");
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("prep escape halt offers no suggested output_dir for a non-joinable value", async () => {
  const fixture = await createFixture("prep-subfolder-escape-no-suggestion");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
  handoff.inputs.repo_subdirectory = "website";
  handoff.inputs.output_dir = "../shared-dist";
  await writeJson(fixture.prepHandoffPath, handoff);

  const escapeError = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => Promise.reject(new Error("expected INVALID_CONFIG")),
    (error: unknown) => error as DeployHalt,
  );
  expect(escapeError.code).toBe("INVALID_CONFIG");
  expect(escapeError.phase).toBe("validation/preflight");
  expect(escapeError.message).toContain("repo clone root");
  expect(escapeError.context).toMatchObject({
    output_dir: "../shared-dist",
    repo_subdirectory: "website",
  });
  expect("expected_output_dir" in escapeError.context).toBe(false);
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    context?: { expected_output_dir?: string };
  };
  expect(deployError.error_code).toBe("INVALID_CONFIG");
  expect(deployError.context?.expected_output_dir).toBeUndefined();
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("prep halts INVALID_CONFIG on invalid repo_subdirectory values", async () => {
  for (const [index, repoSubdirectory] of ["", "/abs", "../x"].entries()) {
    const fixture = await createFixture("prep-subfolder-invalid-" + index);
    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string } };
    handoff.inputs.repo_subdirectory = repoSubdirectory;
    await writeJson(fixture.prepHandoffPath, handoff);

    await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
      code: "INVALID_CONFIG",
      phase: "validation/preflight",
    });
  }
});

test("prep defaults an omitted repo_subdirectory to the repo root", async () => {
  const fixture = await createFixture("prep-subfolder-default");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string } };
  delete handoff.inputs.repo_subdirectory;
  await writeJson(fixture.prepHandoffPath, handoff);

  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.worker.repo_subdirectory).toBe("/");
});

// headers-single-writer criterion 4: prep never writes public/_headers. It
// checks <dist_root>/_headers equals <project_root>/public/_headers byte for
// byte and halts HEADERS_STALE naming both paths on a miss; equal files pass.
test("prep with dist_root and a byte-equal public/_headers succeeds without writing it", async () => {
  const fixture = await createFixture("prep-headers");
  const distRoot = path.join(fixture.root, "published-dist");
  await cp(path.join(checkoutRoot, ".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "published-dist"), distRoot, { recursive: true });
  const built = await readFile(path.join(distRoot, "_headers"), "utf8");
  await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "public", "_headers"), built);
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
  handoff.inputs.dist_root = repoRelativePath(distRoot);
  await writeJson(fixture.prepHandoffPath, handoff);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const headers = await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8");
  expect(headers).toBe(built);
});

test("prep halts HEADERS_STALE naming both paths when public/_headers diverges from the built file", async () => {
  const fixture = await createFixture("prep-headers-merge");
  const divergent = [
    "/*",
    "  Content-Security-Policy: default-src 'none'",
    "",
    "/static/*",
    "  Cache-Control: public, max-age=31536000",
    "",
  ].join("\n");
  await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "public", "_headers"), divergent);
  const distRoot = path.join(fixture.root, "published-dist");
  await cp(path.join(checkoutRoot, ".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "published-dist"), distRoot, { recursive: true });
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
  handoff.inputs.dist_root = repoRelativePath(distRoot);
  await writeJson(fixture.prepHandoffPath, handoff);

  const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => { throw new Error("expected HEADERS_STALE halt"); },
    (reason) => reason as DeployHalt,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect(error.code).toBe("HEADERS_STALE");
  expect(error.phase).toBe("prep/emit-deploy-config");
  expect(JSON.stringify(error.context)).toContain("published-dist");
  expect(JSON.stringify(error.context)).toContain("_headers");
  expect(await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8")).toBe(divergent);
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("HEADERS_STALE");
});

test("prep halts HEADERS_STALE naming both paths when public/_headers is missing but dist_root has one", async () => {
  const fixture = await createFixture("prep-headers-missing-source");
  const distRoot = path.join(fixture.root, "published-dist");
  await cp(path.join(checkoutRoot, ".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "published-dist"), distRoot, { recursive: true });
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
  handoff.inputs.dist_root = repoRelativePath(distRoot);
  await writeJson(fixture.prepHandoffPath, handoff);

  const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => { throw new Error("expected HEADERS_STALE halt"); },
    (reason) => reason as DeployHalt,
  );
  expect(error.code).toBe("HEADERS_STALE");
  expect(error.phase).toBe("prep/emit-deploy-config");
  expect(JSON.stringify(error.context)).toContain("published-dist");
  expect(JSON.stringify(error.context)).toContain("_headers");
  expect(existsSync(path.join(fixture.projectRoot, "public", "_headers"))).toBe(false);
});

test("prep without dist_root writes no _headers file and runs no headers check", async () => {
  const fixture = await createFixture("prep-headers-absent");
  const warn = spyOn(console, "warn").mockImplementation(() => {});
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  expect(existsSync(path.join(fixture.projectRoot, "public", "_headers"))).toBe(false);
  expect(warn.mock.calls.flat().filter((arg) => typeof arg === "string" && arg.includes("csp_headers_absent"))).toHaveLength(0);
});

test("prep with dist_root but no built _headers halts HEADERS_STALE naming both paths", async () => {
  const fixture = await createFixture("prep-headers-empty-dist");
  const distRoot = path.join(fixture.root, "published");
  await mkdir(distRoot, { recursive: true });
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
  handoff.inputs.dist_root = repoRelativePath(distRoot);
  await writeJson(fixture.prepHandoffPath, handoff);

  const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => { throw new Error("expected HEADERS_STALE halt"); },
    (reason) => reason as DeployHalt,
  );
  expect(error.code).toBe("HEADERS_STALE");
  expect(error.phase).toBe("prep/emit-deploy-config");
  expect(JSON.stringify(error.context)).toContain("published");
  expect(JSON.stringify(error.context)).toContain("_headers");
  expect(existsSync(path.join(fixture.projectRoot, "public", "_headers"))).toBe(false);
});

test("liveness defaults to root route for workers.dev and canonical host origins", async () => {
  const requests: string[] = [];
  globalThis.fetch = fixtureFetch(async (url: Parameters<typeof fetch>[0]) => {
    requests.push(String(url));
    return new Response("<html></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
  });
  const workersDev = await checkLiveness("https://fixture-site.tamdoma.workers.dev/", ["/"], "validation/workers-dev-liveness");
  const canonical = await checkLiveness("https://www.example.test", ["/"], "validation/custom-domain-liveness");
  expect(requests).toEqual(["https://fixture-site.tamdoma.workers.dev/", "https://www.example.test/"]);
  expect(workersDev.skipped).toBe(false);
  expect(canonical.skipped).toBe(false);
  if (!workersDev.skipped) {
    expect(workersDev.url).toBe("https://fixture-site.tamdoma.workers.dev/");
    expect(workersDev.status_code).toBe(200);
    expect(workersDev.routes).toEqual([{ path: "/", status_code: 200, attempts: 1, duration_seconds: expect.any(Number) }]);
  }
  if (!canonical.skipped) expect(canonical.url).toBe("https://www.example.test/");
});

test("liveness passes declared routes when root returns 404", async () => {
  const requests: string[] = [];
  globalThis.fetch = fixtureFetch(async (url: Parameters<typeof fetch>[0]) => {
    requests.push(String(url));
    return new Response("<html></html>", { status: String(url).endsWith("/") ? 404 : 200, headers: { "content-type": "text/html" } });
  });
  const evidence = await checkLiveness("https://fixture-site.tamdoma.workers.dev/", ["/v/a", "/v/b"], "validation/workers-dev-liveness");
  expect(requests).toEqual(["https://fixture-site.tamdoma.workers.dev/v/a", "https://fixture-site.tamdoma.workers.dev/v/b"]);
  expect(evidence.skipped).toBe(false);
  if (!evidence.skipped) {
    expect(evidence.url).toBe("https://fixture-site.tamdoma.workers.dev/v/a");
    expect(evidence.status_code).toBe(200);
    expect(evidence.attempts).toBe(1);
    expect(evidence.routes).toEqual([
      { path: "/v/a", status_code: 200, attempts: 1, duration_seconds: expect.any(Number) },
      { path: "/v/b", status_code: 200, attempts: 1, duration_seconds: expect.any(Number) },
    ]);
  }
});

test("liveness halts on the first failing route with path context", async () => {
  const requests: string[] = [];
  globalThis.fetch = fixtureFetch(async (url: Parameters<typeof fetch>[0]) => {
    requests.push(String(url));
    return new Response("<html></html>", { status: String(url).endsWith("/v/b") ? 404 : 200, headers: { "content-type": "text/html" } });
  });
  try {
    await checkLiveness("https://fixture-site.tamdoma.workers.dev/", ["/v/a", "/v/b", "/v/c"], "validation/workers-dev-liveness");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("LIVENESS_HTTP_ERROR");
    expect((error as DeployHalt).context.path).toBe("/v/b");
    expect(requests).toEqual(["https://fixture-site.tamdoma.workers.dev/v/a", "https://fixture-site.tamdoma.workers.dev/v/b"]);
    return;
  }
  throw new Error("expected liveness halt");
});

test("sitemap verifier accepts the flat root and records expanded evidence", async () => {
  const requests: string[] = [];
  globalThis.fetch = fixtureFetch(async (input: FetchInput) => {
    const url = String(input);
    requests.push(url);
    return url.endsWith("/sitemap.xml")
      ? new Response("<urlset><url><loc>https://www.example.test/</loc></url><url><loc>https://www.example.test/about</loc></url></urlset>", { status: 200 })
      : new Response("", { status: 404 });
  });
  await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host")).resolves.toEqual({
    skipped: false,
    shape: "flat",
    resolved_url: "https://fixture-site.tamdoma.workers.dev/sitemap.xml",
    expected_host: "www.example.test",
    chunk_count: 0,
    leaf_entry_count: 2,
    status: "ok",
  });
  expect(requests.sort()).toEqual([
    "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml",
    "https://fixture-site.tamdoma.workers.dev/sitemap.xml",
  ]);
});

test("prep proves custom build scripts without rewriting them", async () => {
  const fixture = await createFixture("custom-build-script");
  await writeJson(path.join(fixture.projectRoot, "package.json"), { scripts: { build: "astro check && astro build" } });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { worker: { build_command: string; artifact_authority: object } };
  expect(config.worker.build_command).toBe("bun run build");
  expect(config.worker.artifact_authority).toEqual({ mode: "canonical_build_closure", finalizer_contract_version: "1.0.0" });
});

test("prep refuses to stamp artifact authority for a stale finalizer or non-Astro package script", async () => {
  const staleFixture = await createFixture("stale-finalizer");
  await writeFile(path.join(staleFixture.projectRoot, "sitemap-finalizer.cjs"), "module.exports = () => {};\n");
  await expect(runPrep(repoRelativePath(staleFixture.prepHandoffPath))).rejects.toThrow("SITEMAP_FINALIZER_STALE");
  expect(existsSync(staleFixture.projectConfigPath)).toBe(false);

  const scriptFixture = await createFixture("non-astro-build");
  await writeJson(path.join(scriptFixture.projectRoot, "package.json"), { scripts: { build: "vite build" } });
  await expect(runPrep(repoRelativePath(scriptFixture.prepHandoffPath))).rejects.toThrow("resolved package script must invoke `astro build`");
  expect(existsSync(scriptFixture.projectConfigPath)).toBe(false);
});

test("prep maps missing and malformed package manifests to typed preflight failures", async () => {
  const missingFixture = await createFixture("missing-package-manifest");
  const missingPackagePath = path.join(missingFixture.projectRoot, "package.json");
  await rm(missingPackagePath);
  await expect(runPrep(repoRelativePath(missingFixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    phase: "validation/preflight",
    context: {
      build_root: path.resolve(missingFixture.projectRoot),
      package_path: path.resolve(missingPackagePath),
    },
  });
  expect(existsSync(missingFixture.projectConfigPath)).toBe(false);
  expect(existsSync(path.join(missingFixture.logsDir, "workers-deploy-error.json"))).toBe(true);

  const malformedFixture = await createFixture("malformed-package-manifest");
  const malformedPackagePath = path.join(malformedFixture.projectRoot, "package.json");
  await writeFile(malformedPackagePath, "{\n");
  await expect(runPrep(repoRelativePath(malformedFixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    phase: "validation/preflight",
    context: {
      build_root: path.resolve(malformedFixture.projectRoot),
      package_path: path.resolve(malformedPackagePath),
    },
  });
  expect(existsSync(malformedFixture.projectConfigPath)).toBe(false);
  expect(existsSync(path.join(malformedFixture.logsDir, "workers-deploy-error.json"))).toBe(true);
});

const setPrepDistRoot = async (fixture: Fixture): Promise<void> => {
  await writeDistPages(fixture.projectRoot, { "_headers": "/\n  X-Frame-Options: DENY\n" });
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
  handoff.inputs.dist_root = repoRelativePath(path.join(fixture.projectRoot, "dist"));
  await writeJson(fixture.prepHandoffPath, handoff);
};

const expectPrepRegistryHalt = async (
  fixture: Fixture,
  context: Record<string, string>,
): Promise<void> => {
  await setPrepDistRoot(fixture);
  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    context,
  });
  const errorFilePath = path.join(fixture.logsDir, "workers-deploy-error.json");
  expect(existsSync(errorFilePath)).toBe(true);
  const deployError = JSON.parse(await readFile(errorFilePath, "utf8")) as { error_code: string; context?: Record<string, unknown> };
  expect(deployError.error_code).toBe("INVALID_CONFIG");
  expect(deployError.context?.registry_path).toBe(fixture.registryPath);
  expect(existsSync(fixture.projectConfigPath)).toBe(false);
  expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
  expect(existsSync(path.join(fixture.projectRoot, "public", "_headers"))).toBe(false);
};

test("prep halts INVALID_CONFIG when the deploy registry is missing", async () => {
  const fixture = await createFixture("prep-missing-registry");
  await rm(fixture.registryPath);
  await expectPrepRegistryHalt(fixture, { registry_path: fixture.registryPath });
});

test("prep halts INVALID_CONFIG when the deploy registry is not valid YAML", async () => {
  const fixture = await createFixture("prep-malformed-registry");
  await writeFile(fixture.registryPath, "{[");
  await expectPrepRegistryHalt(fixture, { registry_path: fixture.registryPath });
});

test("prep halts INVALID_CONFIG when the deploy registry entry is unusable", async () => {
  const schemaFixture = await createFixture("prep-registry-missing-subdomain");
  const { workers_dev_subdomain, ...incompleteAccount } = fixtureRegistry().accounts[0];
  void workers_dev_subdomain;
  await writeYaml(schemaFixture.registryPath, { _schema_version: "1.0.0", accounts: [incompleteAccount] });
  await expectPrepRegistryHalt(schemaFixture, { registry_path: schemaFixture.registryPath });

  const labelFixture = await createFixture("prep-registry-label-missing");
  await writeYaml(labelFixture.registryPath, {
    _schema_version: "1.0.0",
    accounts: [{ ...fixtureRegistry().accounts[0], label: "other" }],
  });
  await expectPrepRegistryHalt(labelFixture, {
    registry_path: labelFixture.registryPath,
    account_label: "primary",
  });
});

test("prep halts INVALID_CONFIG when workers_dev_url does not match the registry account", async () => {
  const fixture = await createFixture("prep-workers-dev-url-mismatch");
  const registryBytes = await readFile(fixture.registryPath, "utf8");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { workers_dev_url?: string } };
  handoff.inputs.workers_dev_url = "https://fixture-site.other.workers.dev/";
  await writeJson(fixture.prepHandoffPath, handoff);

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    context: {
      registry_path: fixture.registryPath,
      workers_dev_url: "https://fixture-site.other.workers.dev/",
      observed_host: "fixture-site.other.workers.dev",
      expected_host: "fixture-site.tamdoma.workers.dev",
    },
  });
  expect(existsSync(fixture.projectConfigPath)).toBe(false);
  expect(await readFile(fixture.registryPath, "utf8")).toBe(registryBytes);

  const matchingFixture = await createFixture("prep-workers-dev-url-match");
  const evidence = await runPrep(repoRelativePath(matchingFixture.prepHandoffPath));
  expect(evidence.worker_name).toBe("fixture-site");
  expect(existsSync(matchingFixture.projectConfigPath)).toBe(true);
});

test("bring_up halts INVALID_CONFIG on a schema-broken registry and replaces the error file", async () => {
  const fixture = await createFixture("bring-up-broken-registry");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const errorFilePath = path.join(fixture.logsDir, "workers-deploy-error.json");
  await writeJson(errorFilePath, { _schema_version: "1.2.0", error_code: "SENTINEL_STALE_ERROR", error_message: "older halt", phase: "validation/preflight", _deploy_run_id: "old", iso_timestamp: new Date().toISOString() });
  const { workers_dev_subdomain, ...incompleteAccount } = fixtureRegistry().accounts[0];
  void workers_dev_subdomain;
  await writeYaml(fixture.registryPath, { _schema_version: "1.0.0", accounts: [incompleteAccount] });

  await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    phase: "validation/preflight",
    context: { registry_path: fixture.registryPath },
  });
  const deployError = JSON.parse(await readFile(errorFilePath, "utf8")) as { error_code: string };
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  expect(deployError.error_code).toBe("INVALID_CONFIG");
});

test("a successful prep clears the error file a halted run left", async () => {
  const fixture = await createFixture("prep-clears-stale-error");
  const packagePath = path.join(fixture.projectRoot, "package.json");
  const packageBytes = await readFile(packagePath, "utf8");
  await rm(packagePath);
  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({ code: "INVALID_CONFIG" });
  const errorFilePath = path.join(fixture.logsDir, "workers-deploy-error.json");
  expect(existsSync(errorFilePath)).toBe(true);

  await writeFile(packagePath, packageBytes);
  seedDeployDispatchContext("prep-clears-stale-error", fixture.prepHandoffPath, path.join(fixture.logsDir, "prep.log"));
  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect(existsSync(errorFilePath)).toBe(false);
  await expectDoneFacts(path.join(fixture.logsDir, "prep.log"), "workers-prep.json");
});

test("a halted prep rerun replaces the DONE log with a FAILED log beside the new error file", async () => {
  const fixture = await createFixture("prep-halted-rerun");
  const packagePath = path.join(fixture.projectRoot, "package.json");
  const logPath = path.join(fixture.logsDir, "prep.log");
  seedDeployDispatchContext("prep-halted-rerun", fixture.prepHandoffPath, logPath);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  await rm(packagePath);
  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({ code: "INVALID_CONFIG" });

  await expectFailedFacts(logPath, "INVALID_CONFIG");
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("INVALID_CONFIG");
});

test("a non-halt prep error leaves no log and removes an earlier DONE log", async () => {
  const fixture = await createFixture("prep-non-halt");
  const logPath = path.join(fixture.logsDir, "prep.log");
  await mkdir(fixture.logsDir, { recursive: true });
  await writeFile(logPath, "DONE\nLog: stale\n");
  await mkdir(fixture.projectConfigPath, { recursive: true });

  const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => { throw new Error("expected non-halt prep error"); },
    (caught: unknown) => caught,
  );

  expect(error).not.toBeInstanceOf(DeployHalt);
  expect(existsSync(logPath)).toBe(false);
});

test("a valid handoff sent to the wrong deploy action removes the earlier DONE log and writes nothing", async () => {
  const fixture = await createFixture("wrong-action");
  const logPath = path.join(fixture.logsDir, "go-live.log");
  await mkdir(fixture.logsDir, { recursive: true });
  await writeFile(logPath, "DONE\nLog: stale\n");

  await expect(runPrep(repoRelativePath(fixture.goLiveHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });

  expect(existsSync(logPath)).toBe(false);
});

test("a malformed handoff file removes nothing at its declared log_path", async () => {
  const fixture = await createFixture("malformed-handoff");
  const logPath = path.join(fixture.logsDir, "prep.log");
  await mkdir(fixture.logsDir, { recursive: true });
  await writeFile(logPath, "DONE\nLog: stale\n");
  await writeFile(fixture.prepHandoffPath, "{ not valid json");

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toThrow();

  expect(await readFile(logPath, "utf8")).toBe("DONE\nLog: stale\n");
});

test("detectAllNoindexDist reports all-noindex only when every built page opts out", async () => {
  const fixture = await createFixture("detect-all-noindex");
  await expect(detectAllNoindexDist(path.join(fixture.projectRoot, "dist"), "test/noindex")).resolves.toEqual({ status: "missing", allNoindex: false, pageCount: 0 });

  await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
  await expect(detectAllNoindexDist(fixture.projectRoot, "test/noindex")).resolves.toEqual({ status: "empty", allNoindex: false, pageCount: 0 });

  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex, nofollow"></head></html>',
    "nested/POST.HTML": '<html><head><meta name="robots" content="NOINDEX"><meta name="robots" content="max-snippet:-1"></head></html>',
    "about.html": '<html><head><title>no robots meta</title><meta name="viewport" content="width=device-width"><meta name="ROBOTS" content="NoIndex"></head></html>',
  });
  await expect(detectAllNoindexDist(fixture.projectRoot, "test/noindex")).resolves.toEqual({ status: "scanned", allNoindex: true, pageCount: 3 });
});

test("detectAllNoindexDist reports not all-noindex when any built page stays indexable", async () => {
  const cases: Record<string, string>[] = [
    { "index.html": "<html><head></head></html>" },
    { "index.html": '<html><head><meta name="robots" content="index, follow"></head></html>' },
    { "index.html": '<html><head><meta name="robots" content="nofollow, nosnippet"></head></html>' },
    {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
      "docs/guide.html": '<html><head><meta name="robots" content="noindex"></head></html>',
      "about.html": "<html><head></head></html>",
    },
  ];
  for (const [index, pages] of cases.entries()) {
    const fixture = await createFixture("detect-indexable-" + index);
    await writeDistPages(fixture.projectRoot, pages);
    await expect(detectAllNoindexDist(fixture.projectRoot, "test/noindex")).resolves.toEqual({ status: "scanned", allNoindex: false, pageCount: Object.keys(pages).length });
  }
});

test("detectAllNoindexDist halts INVALID_CONFIG in the passed phase when a built page cannot be read", async () => {
  const fixture = await createFixture("detect-read-error");
  const pagePath = path.join(fixture.projectRoot, "dist", "index.html");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await chmod(pagePath, 0o000);
  await expect(detectAllNoindexDist(fixture.projectRoot, "test/noindex")).rejects.toMatchObject({
    code: "INVALID_CONFIG",
    phase: "test/noindex",
    context: { path: pagePath },
  });
});

test("prep skips the finalizer pair only for an all-noindex dist and records sitemap_skip", async () => {
  const fixture = await createFixture("prep-all-noindex");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    "nested/about.html": '<html><head><meta name="robots" content="noindex, nofollow"></head></html>',
  });
  await writeFile(path.join(fixture.projectRoot, "sitemap-finalizer.cjs"), "module.exports = () => {};\n");

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect(evidence.sitemap_skip).toEqual({ reason: "all_noindex", page_count: 2 });
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.worker.artifact_authority).toEqual({ mode: "canonical_build_closure" });
  expect("finalizer_contract_version" in config.worker.artifact_authority).toBe(false);
  expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);

  const scriptFixture = await createFixture("prep-all-noindex-non-astro");
  await writeDistPages(scriptFixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await writeJson(path.join(scriptFixture.projectRoot, "package.json"), { scripts: { build: "vite build" } });
  await expect(runPrep(repoRelativePath(scriptFixture.prepHandoffPath))).rejects.toThrow("resolved package script must invoke `astro build`");
  expect(existsSync(scriptFixture.projectConfigPath)).toBe(false);
});

test("prep still enforces the finalizer pair for an indexable or empty dist", async () => {
  const indexable = await createFixture("prep-indexable-stale");
  await writeDistPages(indexable.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    "about.html": '<html><head><meta name="robots" content="index, follow"></head></html>',
  });
  await writeFile(path.join(indexable.projectRoot, "sitemap-finalizer.cjs"), "module.exports = () => {};\n");
  await expect(runPrep(repoRelativePath(indexable.prepHandoffPath))).rejects.toThrow("INVALID_CONFIG: SITEMAP_FINALIZER_STALE");
  expect(existsSync(indexable.projectConfigPath)).toBe(false);

  const empty = await createFixture("prep-empty-dist-stale");
  await mkdir(path.join(empty.projectRoot, "dist"), { recursive: true });
  await writeFile(path.join(empty.projectRoot, "sitemap-finalizer.cjs"), "module.exports = () => {};\n");
  await expect(runPrep(repoRelativePath(empty.prepHandoffPath))).rejects.toThrow("INVALID_CONFIG: SITEMAP_FINALIZER_STALE");
  expect(existsSync(empty.projectConfigPath)).toBe(false);

  const emptyValid = await createFixture("prep-empty-dist-pair");
  await mkdir(path.join(emptyValid.projectRoot, "dist"), { recursive: true });
  const emptyEvidence = await runPrep(repoRelativePath(emptyValid.prepHandoffPath));
  expect(emptyEvidence.dist_scan).toEqual({ status: "empty", page_count: 0 });
  expect(emptyEvidence.sitemap_skip).toBeUndefined();
});

// noindex-dist-root: the scan must read the same base assetsDirectoryFor
// gives the deploy (project_root + output_dir resolved through
// repo_subdirectory), a missing build folder is a named bring-up failure, and
// zero HTML pages stays distinct from an indexable page.
const NOINDEX_ASTRO_PAGE = `---\ntitle: "T"\n---\n<html><head><meta name="robots" content="noindex"><title>T</title></head><body><h1>T</h1></body></html>`;

const writeNoindexAstroConfig = async (projectRoot: string): Promise<void> => {
  await writeFile(path.join(projectRoot, "astro.config.mjs"), `import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

export default defineConfig({
  output: 'static',
  outDir: 'dist',
  integrations: [
    {
      name: 'sitemap-finalizer',
      hooks: {
        'astro:build:done': ({ dir }) => {
          const hasSitemap = fs.existsSync(path.join(fileURLToPath(dir), 'sitemap.xml')) || fs.existsSync(path.join(fileURLToPath(dir), 'sitemap-index.xml'));
          if (hasSitemap) finalizeSitemapOutput(fileURLToPath(dir));
        },
      },
    },
  ],
});
`);
};

const writeNoindexAstroPages = async (projectRoot: string): Promise<void> => {
  const pagesDir = path.join(projectRoot, "src", "pages");
  await mkdir(pagesDir, { recursive: true });
  await writeFile(path.join(pagesDir, "index.astro"), NOINDEX_ASTRO_PAGE);
  await writeFile(path.join(pagesDir, "about.astro"), NOINDEX_ASTRO_PAGE.replace('<h1>T</h1>', '<p>A</p>'));
};

const buildAstroSite = (projectRoot: string): void => {
  const build = Bun.spawnSync([process.execPath, "run", "build"], {
    cwd: projectRoot,
    stdout: "pipe",
    stderr: "pipe",
  });
  expect(build.exitCode, build.stderr.toString()).toBe(0);
};

const setSubfolderHandoff = async (handoffPath: string): Promise<void> => {
  const handoff = JSON.parse(await readFile(handoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
  handoff.inputs.repo_subdirectory = "website";
  handoff.inputs.output_dir = "website/dist";
  await writeJson(handoffPath, handoff);
};

const liveBringUp = async (fixture: Fixture): Promise<{ evidence: Awaited<ReturnType<typeof runBringUp>>; requests: CloudflareRequest[] }> => {
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);
  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));
  return { evidence, requests };
};

test("noindex scan root: prep records all_noindex for a real astro build in a subfolder and at the root", async () => {
  for (const layout of ["subfolder", "root"] as const) {
    const fixture = await createFixture(`scan-root-prep-${layout}`);
    await writeNoindexAstroConfig(fixture.projectRoot);
    await writeNoindexAstroPages(fixture.projectRoot);
    buildAstroSite(fixture.projectRoot);
    expect(existsSync(path.join(fixture.projectRoot, "dist", "index.html"))).toBe(true);
    if (layout === "subfolder") await setSubfolderHandoff(fixture.prepHandoffPath);

    const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

    expect(evidence.sitemap_skip).toEqual({ reason: "all_noindex", page_count: 2 });
    expect(evidence.dist_scan).toEqual({ status: "scanned", page_count: 2 });
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(config.worker.artifact_authority).toEqual({ mode: "canonical_build_closure" });
    if (layout === "subfolder") {
      const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as { assets: { directory: string } };
      expect(wranglerConfig.assets.directory).toBe("dist");
    }
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  }
}, 30_000);

test("noindex scan root: bring_up skips the served sitemap check for a subfolder project's all-noindex build", async () => {
  const fixture = await createFixture("scan-root-bring-up-subfolder-noindex");
  await writeNoindexAstroConfig(fixture.projectRoot);
  await writeNoindexAstroPages(fixture.projectRoot);
  buildAstroSite(fixture.projectRoot);
  await setSubfolderHandoff(fixture.prepHandoffPath);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const { evidence, requests } = await liveBringUp(fixture);

  expect(evidence.sitemap_verification).toEqual({ skipped: true, reason: "all_noindex" });
  expect(evidence.dist_scan).toEqual({ status: "scanned", page_count: 2 });
  expect(requests.filter((request) => request.url.includes("sitemap"))).toHaveLength(0);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("noindex scan root: a subfolder project with an indexable page keeps the finalizer pair and the served sitemap check", async () => {
  const fixture = await createFixture("scan-root-subfolder-indexable");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    "about/index.html": "<html><head></head><body><p>A</p></body></html>",
  });
  await setSubfolderHandoff(fixture.prepHandoffPath);

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect(evidence.sitemap_skip).toBeUndefined();
  expect(evidence.dist_scan).toEqual({ status: "scanned", page_count: 2 });
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.worker.artifact_authority?.mode).toBe("canonical_build_closure");
  expect(typeof (config.worker.artifact_authority as { finalizer_contract_version?: string }).finalizer_contract_version).toBe("string");

  const { evidence: bringUp, requests } = await liveBringUp(fixture);

  expect(bringUp.sitemap_verification).toMatchObject({ skipped: false, status: "ok" });
  expect(requests.some((request) => request.url.includes("sitemap"))).toBe(true);
  expect(validateWithSchema(deployLogSchema, bringUp)).toBe(true);
});

test("noindex scan root: prep records a missing build folder as not scanned and still enforces the finalizer pair", async () => {
  const fixture = await createFixture("scan-root-prep-missing-dist");

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect(evidence.dist_scan).toEqual({ status: "missing", page_count: 0 });
  expect(evidence.sitemap_skip).toBeUndefined();
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);

  const stale = await createFixture("scan-root-prep-missing-dist-stale");
  await writeFile(path.join(stale.projectRoot, "sitemap-finalizer.cjs"), "module.exports = () => {};\n");
  await expect(runPrep(repoRelativePath(stale.prepHandoffPath))).rejects.toThrow("INVALID_CONFIG: SITEMAP_FINALIZER_STALE");
  expect(existsSync(stale.projectConfigPath)).toBe(false);
});

test("noindex scan root: bring_up halts FORM_DELIVERY_DIST_MISSING before the sitemap gate when the build folder is absent", async () => {
  const fixture = await createFixture("scan-root-bring-up-missing");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  // The committed fixture carries the seeded build output; remove it so the
  // website workspace's earlier form-delivery gate reports the missing build.
  await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);

  const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)).then(
    () => { throw new Error("expected FORM_DELIVERY_DIST_MISSING halt"); },
    (reason) => reason as DeployHalt,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect(error.code).toBe("FORM_DELIVERY_DIST_MISSING");
  expect(error.phase).toBe("phases/bring-up");
  expect(error.context).toMatchObject({ build_path: "./dist" });
});

test("noindex scan root: bring_up reports an existing build folder with zero HTML pages as empty and still verifies the sitemap", async () => {
  const fixture = await createFixture("scan-root-bring-up-empty");
  await mkdir(path.join(fixture.projectRoot, "dist"), { recursive: true });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const { evidence, requests } = await liveBringUp(fixture);

  expect(evidence.dist_scan).toEqual({ status: "empty", page_count: 0 });
  expect(evidence.sitemap_verification).toMatchObject({ skipped: false, status: "ok" });
  expect(requests.some((request) => request.url.includes("sitemap"))).toBe(true);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("bring_up skips the live sitemap check for an all-noindex dist", async () => {
  const fixture = await createFixture("bring-up-all-noindex");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  const requests = await installLiveBringUpStubs(
    () => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }),
    () => new Response("", { status: 404 }),
  );
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);

  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

  expect(evidence.sitemap_verification).toEqual({ skipped: true, reason: "all_noindex" });
  expect(requests.filter((request) => request.url.includes("sitemap"))).toHaveLength(0);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("bring_up keeps the live sitemap check when a built page stays indexable", async () => {
  const fixture = await createFixture("bring-up-indexable-dist");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    "about.html": "<html><head></head></html>",
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  await installLiveBringUpStubs(
    () => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }),
    () => new Response("", { status: 404 }),
  );
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);

  await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote))).rejects.toThrow("SITEMAP_MISSING");
});

test("bring_up dry run records the dry_run skip without reading the dist", async () => {
  const fixture = await createFixture("bring-up-dry-noindex");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await chmod(path.join(fixture.projectRoot, "dist", "index.html"), 0o000);

  seedDeployDispatchContext("bring-up-dry-noindex", fixture.bringUpHandoffPath, path.join(fixture.logsDir, "bring-up.log"));
  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

  expect(evidence.sitemap_verification).toEqual({ skipped: true, reason: "dry_run" });
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  await expectDoneFacts(path.join(fixture.logsDir, "bring-up.log"), "workers-bring-up.json");
});

test("sitemap verifier resolves an index and fetches chunks from the deployed origin", async () => {
  const requests: string[] = [];
  globalThis.fetch = fixtureFetch(async (input: FetchInput) => {
    const url = String(input);
    requests.push(url);
    const pathname = new URL(url).pathname;
    if (pathname === "/sitemap.xml") return new Response("", { status: 404 });
    if (pathname === "/sitemap-index.xml") return new Response("<sitemapindex><sitemap><loc>https://www.example.test/sitemap-0.xml</loc></sitemap><sitemap><loc>https://www.example.test/sitemap-1.xml</loc></sitemap></sitemapindex>", { status: 200 });
    if (pathname === "/sitemap-0.xml") return new Response("<urlset><url><loc>https://www.example.test/</loc></url></urlset>", { status: 200 });
    return new Response("<urlset><url><loc>https://www.example.test/about</loc></url></urlset>", { status: 200 });
  });
  await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host")).resolves.toEqual({
    skipped: false,
    shape: "index",
    resolved_url: "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml",
    expected_host: "www.example.test",
    chunk_count: 2,
    leaf_entry_count: 2,
    status: "ok",
  });
  expect(requests).toContain("https://fixture-site.tamdoma.workers.dev/sitemap-0.xml");
  expect(requests).toContain("https://fixture-site.tamdoma.workers.dev/sitemap-1.xml");
});

test("sitemap verifier classifies root topology and does not retry 404", async () => {
  const fixtures: Array<{ flat: number; index: number; code: DeployHalt["code"] }> = [
    { flat: 404, index: 404, code: "SITEMAP_MISSING" },
    { flat: 200, index: 200, code: "SITEMAP_MULTIPLE_ARTIFACTS" },
  ];
  for (const fixture of fixtures) {
    const requests: string[] = [];
    globalThis.fetch = fixtureFetch(async (input: FetchInput) => {
      const url = String(input);
      requests.push(url);
      return new Response("<urlset><url><loc>https://www.example.test/</loc></url></urlset>", {
        status: url.endsWith("/sitemap.xml") ? fixture.flat : fixture.index,
      });
    });
    try {
      await verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host");
    } catch (error) {
      expect(error).toBeInstanceOf(DeployHalt);
      expect((error as DeployHalt).code).toBe(fixture.code);
      expect(requests).toHaveLength(2);
      continue;
    }
    throw new Error("expected sitemap topology halt");
  }
});

test("sitemap root alias resolves to the other root", async () => {
  const flatBody = "<urlset><url><loc>https://www.example.test/</loc></url><url><loc>https://www.example.test/about</loc></url></urlset>";
  const indexBody = "<sitemapindex><sitemap><loc>https://www.example.test/sitemap-0.xml</loc></sitemap></sitemapindex>";
  const chunkBody = "<urlset><url><loc>https://www.example.test/</loc></url></urlset>";
  const cases: Array<{ status: number; direction: "index_to_flat" | "flat_to_index"; location: string }> = [];
  for (const status of [301, 302, 303, 307, 308]) {
    cases.push(
      { status, direction: "index_to_flat", location: status === 301 ? "/sitemap.xml" : "https://fixture-site.tamdoma.workers.dev/sitemap.xml" },
      { status, direction: "flat_to_index", location: "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml" },
    );
  }
  for (const fixture of cases) {
    const requests: string[] = [];
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
      const url = String(input);
      requests.push(url);
      expect(init?.redirect).toBe("manual");
      if (url.endsWith("/sitemap-0.xml")) return new Response(chunkBody, { status: 200 });
      if (url.endsWith("/sitemap-index.xml")) {
        return fixture.direction === "index_to_flat"
          ? new Response("", { status: fixture.status, headers: { location: fixture.location } })
          : new Response(indexBody, { status: 200 });
      }
      return fixture.direction === "flat_to_index"
        ? new Response("", { status: fixture.status, headers: { location: fixture.location } })
        : new Response(flatBody, { status: 200 });
    });
    const evidence = await verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host");
    if (fixture.direction === "index_to_flat") {
      expect(evidence).toEqual({
        skipped: false,
        shape: "flat",
        resolved_url: "https://fixture-site.tamdoma.workers.dev/sitemap.xml",
        expected_host: "www.example.test",
        chunk_count: 0,
        leaf_entry_count: 2,
        status: "ok",
      });
      expect(requests.sort()).toEqual([
        "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml",
        "https://fixture-site.tamdoma.workers.dev/sitemap.xml",
      ]);
    } else {
      expect(evidence).toEqual({
        skipped: false,
        shape: "index",
        resolved_url: "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml",
        expected_host: "www.example.test",
        chunk_count: 1,
        leaf_entry_count: 1,
        status: "ok",
      });
      expect(requests.filter((url) => url.endsWith("/sitemap.xml") || url.endsWith("/sitemap-index.xml")).sort()).toEqual([
        "https://fixture-site.tamdoma.workers.dev/sitemap-index.xml",
        "https://fixture-site.tamdoma.workers.dev/sitemap.xml",
      ]);
    }
  }
});

test("sitemap root alias rejects non-target redirects", async () => {
  const flatBody = "<urlset><url><loc>https://www.example.test/</loc></url></urlset>";
  const root = (status: number, location?: string): { status: number; location: string | null } => ({ status, location: location ?? null });
  const cases: Array<{ name: string; flat: { status: number; location: string | null }; index: { status: number; location: string | null } }> = [
    { name: "missing location", flat: root(200), index: root(301) },
    { name: "unparseable location", flat: root(200), index: root(301, "http://[") },
    { name: "different path", flat: root(200), index: root(301, "/other.xml") },
    { name: "added query", flat: root(200), index: root(301, "/sitemap.xml?x=1") },
    { name: "other host", flat: root(200), index: root(301, "https://other.example/sitemap.xml") },
    { name: "self redirect", flat: root(404), index: root(301, "/sitemap-index.xml") },
    { name: "mutual redirect", flat: root(301, "/sitemap-index.xml"), index: root(301, "/sitemap.xml") },
    { name: "target not 200", flat: root(404), index: root(301, "/sitemap.xml") },
  ];
  for (const fixture of cases) {
    const requests: string[] = [];
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
      const url = String(input);
      requests.push(url);
      expect(init?.redirect).toBe("manual");
      const side = url.endsWith("/sitemap.xml") ? fixture.flat : fixture.index;
      return new Response(side.status === 200 ? flatBody : "", {
        status: side.status,
        headers: side.location === null ? {} : { location: side.location },
      });
    });
    try {
      await verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host");
    } catch (error) {
      expect(error).toBeInstanceOf(DeployHalt);
      const halt = error as DeployHalt;
      expect(halt.code, fixture.name).toBe("SITEMAP_HTTP_ERROR");
      expect(halt.context, fixture.name).toMatchObject({
        flat_status: fixture.flat.status,
        index_status: fixture.index.status,
        flat_location: fixture.flat.location,
        index_location: fixture.index.location,
      });
      expect(requests, fixture.name).toHaveLength(2);
      continue;
    }
    throw new Error(`expected SITEMAP_HTTP_ERROR for ${fixture.name}`);
  }
});

test("sitemap chunk redirect halts and two 200 roots stay multiple", async () => {
  const flatBody = "<urlset><url><loc>https://www.example.test/</loc></url></urlset>";
  const indexBody = "<sitemapindex><sitemap><loc>https://www.example.test/sitemap-0.xml</loc></sitemap></sitemapindex>";
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
    const url = String(input);
    expect(init?.redirect).toBe("manual");
    if (url.endsWith("/sitemap.xml")) return new Response("", { status: 404 });
    if (url.endsWith("/sitemap-index.xml")) return new Response(indexBody, { status: 200 });
    return new Response("", { status: 301, headers: { location: "/sitemap-1.xml" } });
  });
  let chunkHalt: DeployHalt | undefined;
  try {
    await verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host");
  } catch (error) {
    chunkHalt = error as DeployHalt;
  }
  expect(chunkHalt?.code).toBe("SITEMAP_HTTP_ERROR");
  expect(chunkHalt?.context).toMatchObject({
    chunk_url: "https://fixture-site.tamdoma.workers.dev/sitemap-0.xml",
    status_code: 301,
    location: "/sitemap-1.xml",
  });

  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
    const url = String(input);
    expect(init?.redirect).toBe("manual");
    if (url.endsWith("/sitemap.xml")) return new Response(flatBody, { status: 200 });
    if (url.endsWith("/sitemap-index.xml")) return new Response(indexBody, { status: 200 });
    return new Response("", { status: 404 });
  });
  await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host"))
    .rejects.toThrow("SITEMAP_MULTIPLE_ARTIFACTS");
});

test("sitemap verifier separates malformed, empty, and host mismatch conditions", async () => {
  const fixtures: Array<{ body: string; code: string }> = [
    { body: "", code: "SITEMAP_EMPTY" },
    { body: "<urlset>", code: "SITEMAP_MALFORMED" },
    { body: "<urlset><url><loc>https://www.example.test/</loc></urlset>", code: "SITEMAP_MALFORMED" },
    { body: '<urlset><url><loc>https://www.example.test/</loc></url></urlset><sitemapindex><sitemap><loc>https://www.example.test/sitemap-0.xml</loc></sitemap></sitemapindex>', code: "SITEMAP_MALFORMED" },
    { body: "<urlset><url><loc>/relative</loc></url></urlset>", code: "SITEMAP_MALFORMED" },
    { body: "<urlset><url><loc>https://fixture-site.tamdoma.workers.dev/</loc></url></urlset>", code: "SITEMAP_HOST_MISMATCH" },
  ];
  for (const fixture of fixtures) {
    globalThis.fetch = fixtureFetch(async (input: FetchInput) => String(input).endsWith("/sitemap.xml")
      ? new Response(fixture.body, { status: 200 })
      : new Response("", { status: 404 }));
    await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host"))
      .rejects.toThrow(fixture.code);
  }
});

test("sitemap verifier validates index and leaf hosts and chunk retrieval", async () => {
  const fixtures: Array<{ indexLoc: string; chunkStatus: number; chunkBody: string; code: string }> = [
    { indexLoc: "https://wrong.example/sitemap-0.xml", chunkStatus: 200, chunkBody: "", code: "SITEMAP_HOST_MISMATCH" },
    { indexLoc: "https://www.example.test/sitemap-0.xml", chunkStatus: 200, chunkBody: "<urlset><url><loc>https://wrong.example/</loc></url></urlset>", code: "SITEMAP_HOST_MISMATCH" },
    { indexLoc: "https://www.example.test/sitemap-0.xml", chunkStatus: 200, chunkBody: "<urlset><url><loc>https://www.example.test/</loc></urlset>", code: "SITEMAP_MALFORMED" },
    { indexLoc: "https://www.example.test/sitemap-0.xml", chunkStatus: 404, chunkBody: "", code: "SITEMAP_HTTP_ERROR" },
  ];
  for (const fixture of fixtures) {
    globalThis.fetch = fixtureFetch(async (input: FetchInput) => {
      const pathname = new URL(String(input)).pathname;
      if (pathname === "/sitemap.xml") return new Response("", { status: 404 });
      if (pathname === "/sitemap-index.xml") return new Response(`<sitemapindex><sitemap><loc>${fixture.indexLoc}</loc></sitemap></sitemapindex>`, { status: 200 });
      return new Response(fixture.chunkBody, { status: fixture.chunkStatus });
    });
    await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host"))
      .rejects.toThrow(fixture.code);
  }
});

test("sitemap verifier retries transient HTTP and transport failures with distinct halt codes", async () => {
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  let flatHttpAttempts = 0;
  globalThis.fetch = fixtureFetch(async (input: FetchInput) => {
    if (String(input).endsWith("/sitemap.xml")) {
      flatHttpAttempts += 1;
      return new Response("", { status: 500 });
    }
    return new Response("<sitemapindex><sitemap><loc>https://www.example.test/sitemap-0.xml</loc></sitemap></sitemapindex>", { status: 200 });
  });
  await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host"))
    .rejects.toThrow("SITEMAP_HTTP_ERROR");
  expect(flatHttpAttempts).toBe(3);

  let flatTransportAttempts = 0;
  globalThis.fetch = fixtureFetch(async (input: FetchInput) => {
    if (String(input).endsWith("/sitemap.xml")) {
      flatTransportAttempts += 1;
      throw new Error("fixture transport failure");
    }
    return new Response("", { status: 404 });
  });
  await expect(verifyDeployedSitemap("https://fixture-site.tamdoma.workers.dev/", "www.example.test", "validation/sitemap-host"))
    .rejects.toThrow("SITEMAP_FETCH_FAILED");
  expect(flatTransportAttempts).toBe(3);
});

test("bring_up liveness and go_live readiness consume configured liveness routes", async () => {
  const source = await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "scripts", "deploy-core.ts"), "utf8");
  expect(source).toContain('await checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness")');
  expect(source).toContain('await client.setTriggerBuildEnvironment(productionTriggerUuid, `https://${config.worker.canonical_host}`, buildEnvValues)');
  expect(source).toContain('await verifyDeployedSitemap(config.worker.workers_dev_url, config.worker.canonical_host, "validation/sitemap-host")');
  expect(source).toContain('route_paths: config.worker.liveness_routes ?? ["/"]');
});

test("bring_up dry run writes build evidence with redacted wrangler invocation surface", async () => {
  const fixture = await createFixture("bring-up");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const prepDeployYaml = await readFile(fixture.projectConfigPath, "utf8");
  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));
  const bringUpDeployYaml = await readFile(fixture.projectConfigPath, "utf8");
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { builds: ProjectDeployConfig["builds"] };
  const topLevelGoLiveMarker = "\ngo_live:\n";
  const prepBuildsIndex = prepDeployYaml.indexOf("builds:");
  const prepGoLiveIndex = prepDeployYaml.lastIndexOf(topLevelGoLiveMarker) + 1;
  const bringUpGoLiveIndex = bringUpDeployYaml.lastIndexOf(topLevelGoLiveMarker) + 1;
  expect(evidence.deploy_action).toBe("bring_up");
  expect(evidence.dry_run).toBe(true);
  expect(evidence.production_trigger_uuid).toBe("dry-run-deploy-production");
  expect(evidence.preview_trigger_uuid).toBe("dry-run-deploy-preview-branches");
  expect(evidence.sitemap_verification).toEqual({ skipped: true, reason: "dry_run" });
  expect(bringUpDeployYaml.slice(0, prepBuildsIndex)).toBe(prepDeployYaml.slice(0, prepBuildsIndex));
  expect(bringUpDeployYaml.slice(bringUpGoLiveIndex)).toBe(prepDeployYaml.slice(prepGoLiveIndex));
  expect(config.builds).toEqual({
    repo_connection_uuid: "dry-run-repo-connection",
    build_token_uuid: "build-token-1",
    production_trigger_uuid: "dry-run-deploy-production",
    preview_trigger_uuid: "dry-run-deploy-preview-branches",
    provisioned: true,
  });
  expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  expect(evidence.wrangler_invocations[0].args).toEqual(["deploy", "--config", path.resolve(fixture.projectRoot, "wrangler.jsonc")]);
  expect(JSON.stringify(evidence)).not.toContain("super-secret-workers-token");
});

test("bring_up records recovery resources when liveness fails after Builds wiring", async () => {
  const fixture = await createFixture("bring-up-liveness-failure");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  const requests = await installLiveBringUpStubs(() => new Response("nope", { status: 500, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);
  await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote))).rejects.toThrow("LIVENESS_HTTP_ERROR");
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { builds: ProjectDeployConfig["builds"] };
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    recovery: Record<string, string>;
  };
  expect(config.builds).toEqual({
    repo_connection_uuid: "repo-connection-1",
    build_token_uuid: "build-token-1",
    production_trigger_uuid: "production-trigger-1",
    preview_trigger_uuid: "preview-trigger-1",
    provisioned: true,
  });
  expect(deployError.error_code).toBe("LIVENESS_HTTP_ERROR");
  expect(deployError.recovery).toEqual({
    readback_status: "not_attempted_recorded_state_primary",
    worker_tag: "worker-tag-1",
    repo_connection_uuid: "repo-connection-1",
    build_token_uuid: "build-token-1",
    production_trigger_uuid: "production-trigger-1",
    preview_trigger_uuid: "preview-trigger-1",
    first_build_uuid: "build-1",
  });
  const serializedError = JSON.stringify(deployError);
  expect(serializedError).toContain("build-token-1");
  expect(serializedError).not.toContain("super-secret-workers-token");
  expect(serializedError).not.toContain("super-secret-github-token");
  expect(requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers"))).toHaveLength(2);
});

test("project config schema rejects provisioned builds missing every identifier", async () => {
  const fixture = await createFixture("provisioned-builds-missing-identifiers");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  await writeYaml(fixture.projectConfigPath, { ...config, builds: { provisioned: true } });
  let externalCalls = 0;
  let spawnCalls = 0;
  Bun.spawn = ((..._args: Parameters<typeof Bun.spawn>): ReturnType<typeof Bun.spawn> => {
    spawnCalls += 1;
    throw new Error("unexpected spawned process");
  }) as typeof Bun.spawn;
  globalThis.fetch = fixtureFetch(async () => {
    externalCalls += 1;
    throw new Error("unexpected external mutation");
  });

  const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath)).then(
    () => { throw new Error("expected invalid config halt"); },
    (reason) => reason as DeployHalt,
  );

  expect(error).toBeInstanceOf(DeployHalt);
  expect(error).toMatchObject({
    code: "INVALID_CONFIG",
    phase: "validation/preflight",
    context: { config_path: path.resolve(fixture.projectConfigPath) },
  });
  for (const key of ["repo_connection_uuid", "production_trigger_uuid", "preview_trigger_uuid", "build_token_uuid"]) {
    expect(error.context.validation_errors).toContain(key);
  }
  expect(spawnCalls).toBe(0);
  expect(externalCalls).toBe(0);
});

test("bring_up resumes partial builds and stamps provisioned completion", async () => {
  const fixture = await createFixture("bring-up-partial-provisioning");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  await writeYaml(fixture.projectConfigPath, {
    ...config,
    builds: { repo_connection_uuid: "repo-connection-1" },
  });
  const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);

  await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

  const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(persisted.builds).toEqual({
    repo_connection_uuid: "repo-connection-1",
    build_token_uuid: "build-token-1",
    production_trigger_uuid: "production-trigger-1",
    preview_trigger_uuid: "preview-trigger-1",
    provisioned: true,
  });
  expect(requests.filter((request) => request.url.endsWith("/builds/repos/connections"))).toHaveLength(0);
  expect(requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers"))).toHaveLength(2);
});

test("bring_up stamps a complete legacy build set without recreating resources", async () => {
  const fixture = await createFixture("bring-up-stamps-legacy-complete");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const legacyBuilds = {
    repo_connection_uuid: "repo-connection-1",
    build_token_uuid: "build-token-1",
    production_trigger_uuid: "production-trigger-1",
    preview_trigger_uuid: "preview-trigger-1",
  };
  await writeYaml(fixture.projectConfigPath, { ...config, builds: legacyBuilds });
  await commitFixtureProject(fixture, "site");
  const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);

  await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

  const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(persisted.builds).toEqual({ ...legacyBuilds, provisioned: true });
  expect(requests.filter((request) => request.url.endsWith("/builds/repos/connections"))).toHaveLength(0);
  expect(requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers"))).toHaveLength(0);
});

test("bring_up leaves an already-provisioned config byte-identical", async () => {
  const fixture = await createFixture("bring-up-provisioned-idempotence");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  await writeYaml(fixture.projectConfigPath, {
    ...config,
    builds: {
      repo_connection_uuid: "dry-run-repo-connection",
      build_token_uuid: "build-token-1",
      production_trigger_uuid: "dry-run-deploy-production",
      preview_trigger_uuid: "dry-run-deploy-preview-branches",
      provisioned: true,
    },
  });
  const before = await readFile(fixture.projectConfigPath);

  await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

  expect(await readFile(fixture.projectConfigPath)).toEqual(before);
});

test("bring_up persists provisioned completion before the first build trigger", async () => {
  const fixture = await createFixture("bring-up-marker-before-trigger");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);
  const fetchStub = globalThis.fetch;
  let markerObservedAtTrigger = false;
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
    if (String(input).endsWith("/builds/triggers/production-trigger-1/builds")) {
      const configAtTrigger = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      markerObservedAtTrigger = configAtTrigger.builds.provisioned === true;
    }
    return await fetchStub(input, init);
  }) as typeof fetch;

  await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

  expect(markerObservedAtTrigger).toBe(true);
});

test("bring_up reuses recorded Builds resources without duplicate trigger POSTs", async () => {
  const fixture = await createFixture("bring-up-rerun");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);
  const firstEvidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));
  const triggerPostCount = (): number =>
    requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers")).length;
  const productionPatchRequests = (): CloudflareRequest[] =>
    requests.filter((request) => request.method === "PATCH" && request.url.endsWith("/builds/triggers/production-trigger-1/environment_variables"));
  expect(firstEvidence.production_trigger_uuid).toBe("production-trigger-1");
  expect(firstEvidence.preview_trigger_uuid).toBe("preview-trigger-1");
  expect(triggerPostCount()).toBe(2);
  expect(productionPatchRequests()).toHaveLength(1);
  const secondEvidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));
  expect(secondEvidence.production_trigger_uuid).toBe("production-trigger-1");
  expect(secondEvidence.preview_trigger_uuid).toBe("preview-trigger-1");
  expect(triggerPostCount()).toBe(2);
  expect(productionPatchRequests()).toHaveLength(2);
  expect(productionPatchRequests().map((request) => JSON.parse(request.body ?? "{}"))).toEqual([
    { SITE: { value: "https://www.example.test", is_secret: false } },
    { SITE: { value: "https://www.example.test", is_secret: false } },
  ]);
  expect(requests.filter((request) => request.method === "PATCH" && request.url.includes("preview-trigger-1"))).toHaveLength(0);
});

test("bring_up live liveness produces config-sync smoke evidence", async () => {
  const fixture = await createFixture("bring-up-smoke");
  await writeDistPages(fixture.projectRoot, {
    "index.html": "<html><head></head></html>",
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, handoff);
  await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);
  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as {
    go_live: {
      durability_model: string;
      config_sync_smoke: {
        durability_model: string;
        workers_dev_post_go_live: string;
        smoke_target: string;
        observed_at: string;
      };
    };
    worker: { workers_dev_post_go_live: string };
  };
  expect(evidence.liveness_check.skipped).toBe(false);
  expect(evidence.sitemap_verification).toEqual({
    skipped: false,
    shape: "flat",
    resolved_url: "https://fixture-site.tamdoma.workers.dev/sitemap.xml",
    expected_host: "www.example.test",
    chunk_count: 0,
    leaf_entry_count: 1,
    status: "ok",
  });
  if (!evidence.liveness_check.skipped) expect(config.go_live.config_sync_smoke.smoke_target).toBe(evidence.liveness_check.url);
  expect(config.go_live.config_sync_smoke).toEqual({
    durability_model: config.go_live.durability_model,
    workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
    smoke_target: "https://fixture-site.tamdoma.workers.dev/",
    observed_at: evidence.iso_timestamp,
  });
  expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
});

test("prep bring_up and greenfield go_live complete without hand-authored config-sync fixture", async () => {
  const fixture = await createFixture("greenfield-no-smoke-fixture");
  await writeDistPages(fixture.projectRoot, {
    "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await commitFixtureProject(fixture, "site");
  const bringUpHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete bringUpHandoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, bringUpHandoff);
  await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  await installUploadSpawnStub();
  const remote = await bareRemoteFor(fixture);
  await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));
  await installWranglerReplayStub();
  const goLiveHandoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete goLiveHandoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, goLiveHandoff);
  await writePublishedBuildIdentity(fixture);
  const client = createRollbackClient([], [], [], "active");

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), { createCfRestClient: () => client, fetchServedCsp: servedCspFetch() });

  expect(evidence.deploy_action).toBe("go_live");
  expect(evidence.cutover_summary.deleted_records).toEqual([]);
  expect(evidence.custom_domain_readiness?.skipped).toBe(false);
  expect(evidence.csp_served_policy).toMatchObject({ skipped: false, expected_policy: PUBLISHED_CSP_HEADER });
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live dry run previews domain actions", async () => {
  const fixture = await createFixture("go-live-dry-run");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await seedGoLiveSmoke(fixture);
  await writePublishedBuildIdentity(fixture);
  installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
  seedDeployDispatchContext("go-live-dry-run", fixture.goLiveHandoffPath, path.join(fixture.logsDir, "go-live.log"));
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));
  expect(evidence.deploy_action).toBe("go_live");
  expect(evidence.durability_model).toBe("config_declared");
  expect(evidence.dns_preview.map((entry) => entry.hostname)).toEqual(["www.example.test", "example.test"]);
  expect(evidence.cutover_summary.deleted_records).toEqual([]);
  expect(evidence.custom_domain_results.every((entry) => entry.status === "dry_run_config_declared")).toBe(true);
  expect(evidence.liveness_check.skipped).toBe(true);
  expect(evidence.csp_served_policy).toEqual({ skipped: true, reason: "dry_run" });
  expect(evidence.custom_domain_readiness?.skipped).toBe(true);
  await expectDoneFacts(path.join(fixture.logsDir, "go-live.log"), "workers-go-live.json");
});

test("go_live dry run emits occupied plan without mutation or durable snapshot", async () => {
  const fixture = await createFixture("go-live-dry-run-occupied");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await seedGoLiveSmoke(fixture);
  await writePublishedBuildIdentity(fixture);
  const occupiedRecord: DnsRecord = {
    id: "old-a",
    name: "www.example.test",
    type: "A",
    content: "203.0.113.10",
    proxied: true,
    ttl: 300,
  };
  const txtRecord: DnsRecord = {
    id: "txt-1",
    name: "www.example.test",
    type: "TXT",
    content: "verification",
    proxied: false,
    ttl: 120,
  };
  const requests = installDnsRecordsFetch({ "www.example.test": [occupiedRecord, txtRecord], "example.test": [] });

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));

  expect(evidence.cutover_summary.deleted_records).toEqual([occupiedRecord]);
  expect(evidence.cutover_summary.preserved_records).toEqual([txtRecord]);
  expect(evidence.custom_domain_results.every((entry) => entry.status === "dry_run_config_declared")).toBe(true);
  expect(existsSync(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"))).toBe(false);
  expect(requests.every((request) => request.method === "GET" && request.url.includes("/dns_records?"))).toBe(true);
  expect(JSON.stringify(evidence)).not.toContain("account-1");
  expect(JSON.stringify(evidence)).not.toContain("super-secret-workers-token");
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live unconfirmed live preview emits occupied plan without mutation", async () => {
  const fixture = await createFixture("go-live-unconfirmed-preview");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await seedGoLiveSmoke(fixture);
  await writePublishedBuildIdentity(fixture);
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { confirm_cutover: boolean; dry_run?: boolean } };
  handoff.inputs.confirm_cutover = false;
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  const requests = installDnsRecordsFetch({
    "www.example.test": [{ id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 }],
    "example.test": [],
  });

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));

  expect(evidence.cutover_summary.deleted_records.map((record) => record.id)).toEqual(["old-a"]);
  expect(evidence.custom_domain_results.every((entry) => entry.status === "planned_cutover_not_confirmed")).toBe(true);
  expect(evidence.csp_served_policy).toEqual({ skipped: true, reason: "cutover_not_confirmed" });
  expect(existsSync(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"))).toBe(false);
  expect(requests.every((request) => request.method === "GET" && request.url.includes("/dns_records?"))).toBe(true);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live performs no DNS mutation when the review-off widget probe fails", async () => {
  const fixture = await createFixture("go-live-review-off-before-dns");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await commitFixtureProject(fixture, "site");
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.review = {
    mode: "on",
    wrapper_path: "lens-review-worker.mjs",
    build_evidence_path: "review-build.json",
    probe_evidence_path: "review-probe.json",
  };
  await writeYaml(fixture.projectConfigPath, config);
  const deletedRecordIds: string[] = [];
  const client: CfRestClient = {
    ...createRollbackClient([
      { id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 },
    ], deletedRecordIds, [], "active"),
    triggerBuild: async () => "review-off-build",
    buildStatus: async () => "success",
    buildCommit: async () => "review-off-commit",
  };

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
    commitExactFiles: async () => "review-off-commit",
    pushProductionBranch: async () => true,
    verifyRemoteProductionCommit: async () => true,
    probeReviewWidget: async () => {
      throw new DeployHalt("REVIEW_WIDGET_PROBE_FAILED", "widget remains", "validation/review-widget");
    },
  })).rejects.toThrow("REVIEW_MODE_ACTIVE");

  expect(deletedRecordIds).toEqual([]);
  expect(existsSync(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"))).toBe(false);
});

test("go_live preserves the review-off build identifier when the build fails", async () => {
  const fixture = await createFixture("go-live-review-off-build-failure");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await commitFixtureProject(fixture, "site");
  const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8"));
  config.builds.production_trigger_uuid = "production-trigger-1";
  config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
  await writeYaml(fixture.projectConfigPath, config);
  const client: CfRestClient = {
    ...createRollbackClient([], [], [], "active"),
    triggerBuild: async () => "review-off-build",
    buildStatus: async () => "failed",
    buildCommit: async () => "review-off-commit",
  };

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
    commitExactFiles: async () => "review-off-commit",
    pushProductionBranch: async () => true,
    verifyRemoteProductionCommit: async () => true,
  })).rejects.toThrow("REVIEW_MODE_ACTIVE");

  const deployError: { build_uuid?: string } = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(deployError.build_uuid).toBe("review-off-build");
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("review-off pins its build to the committed review-off sha and halts BUILD_COMMIT_MISMATCH on a different record", async () => {
  for (const recorded of ["pin", "0000000000000000000000000000000000000000"] as const) {
    const fixture = await createFixture(`review-off-${recorded === "pin" ? "pinned-build" : "commit-mismatch"}`);
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await commitFixtureProject(fixture, "site");
    const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8"));
    config.builds.production_trigger_uuid = "production-trigger-1";
    config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    await writeYaml(fixture.projectConfigPath, config);
    const pinned: Array<string | undefined> = [];
    const client = {
      ...createRollbackClient([
        { id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 },
      ], [], [], "active"),
      triggerBuild: async (_triggerUuid: string, _branch: string, commitHash?: string) => {
        pinned.push(commitHash);
        return "review-off-build";
      },
      buildStatus: async () => "success",
      buildCommit: async () => recorded === "pin" ? "review-off-commit" : recorded,
      deleteDnsRecord: async () => { throw new Error("fixture DNS mutation reached"); },
    } as CfRestClient;

    const error = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      commitExactFiles: async () => "review-off-commit",
      pushProductionBranch: async () => true,
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      verifyRemoteProductionCommit: async () => true,
      probeReviewWidget: successfulReviewOffProbe,
      checkMediaRange: async () => ({ status: "none", commit_sha: "review-off-commit" }),
    }).then(
      () => { throw new Error("expected fixture DNS mutation or BUILD_COMMIT_MISMATCH"); },
      (reason) => reason as Error,
    );

    expect(pinned).toEqual(["review-off-commit"]);
    if (recorded === "pin") {
      expect(error.message).toBe("fixture DNS mutation reached");
    } else {
      expect(error).toBeInstanceOf(DeployHalt);
      const haltError = error as DeployHalt;
      expect(haltError.code).toBe("BUILD_COMMIT_MISMATCH");
      expect(haltError.context).toMatchObject({ build_uuid: "review-off-build", expected: "review-off-commit", recorded });
      expect(existsSync(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"))).toBe(false);
    }
  }
});

test("go_live persists dedicated review-off proof before the first DNS mutation", async () => {
  const fixture = await createFixture("go-live-review-off-proof");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await commitFixtureProject(fixture, "site");
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.builds.production_trigger_uuid = "production-trigger-1";
  config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
  await writeYaml(fixture.projectConfigPath, config);
  const client: CfRestClient = {
    ...createRollbackClient([
      { id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 },
    ], [], [], "active"),
    triggerBuild: async () => "review-off-build",
    buildStatus: async () => "success",
    buildCommit: async () => "review-off-commit",
    deleteDnsRecord: async () => { throw new Error("fixture DNS mutation reached"); },
  };
  delete process.env.GITHUB_REPO_TOKEN;
  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
    commitExactFiles: async () => "review-off-commit",
    pushProductionBranch: async () => true,
    resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
    verifyRemoteProductionCommit: async () => true,
    probeReviewWidget: successfulReviewOffProbe,
    checkMediaRange: async () => ({ status: "none", commit_sha: "review-off-commit" }),
  })).rejects.toThrow("fixture DNS mutation reached");
  const proof = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-review-off.json"), "utf8")) as {
    media?: unknown;
    static_config_proof?: unknown;
  };
  const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const wranglerConfig: { main?: string; assets: { binding?: string; run_worker_first?: boolean | string[] } } = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8"));
  expect(validateWithSchema(deployLogSchema, proof)).toBe(true);
  expect(proof.media).toEqual({ status: "none", commit_sha: "review-off-commit" });
  expect(proof.static_config_proof).toEqual({ main: "media-worker.mjs", run_worker_first: EXPECTED_MEDIA_PATTERNS });
  expect(wranglerConfig.main).toBe("media-worker.mjs");
  expect(wranglerConfig.assets.binding).toBe("ASSETS");
  expect(wranglerConfig.assets.run_worker_first).toEqual(EXPECTED_MEDIA_PATTERNS);
  expect(persisted.review?.mode).toBe("off");
  expect(persisted.review?.build_evidence_path).toBe(path.resolve(fixture.logsDir, "workers-review-off.json"));
});

test("go_live config-declared failure after DNS deletion restores exact occupied records", async () => {
  const fixture = await createFixture("go-live-config-declared-restore");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await installWranglerDeployFailure();
  const occupiedRecord: DnsRecord = {
    id: "old-a",
    name: "www.example.test",
    type: "A",
    content: "203.0.113.10",
    proxied: true,
    ttl: 300,
  };
  const txtRecord: DnsRecord = {
    id: "txt-1",
    name: "www.example.test",
    type: "TXT",
    content: "verification",
    proxied: false,
    ttl: 120,
  };
  const deletedRecordIds: string[] = [];
  const restoredRecords: DnsRecord[] = [];
  const client = createRollbackClient([occupiedRecord, txtRecord], deletedRecordIds, restoredRecords, "active");

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), { createCfRestClient: () => client })).rejects.toThrow("WRANGLER_DEPLOY_FAILED");

  const snapshot = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"), "utf8")) as { deleted_records: DnsRecord[] };
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    wrangler_invocations: Array<{ args: string[]; exit_code: number; stdout: string; stderr: string }>;
  };
  const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as Record<string, unknown>;
  const tempWranglerConfigPath = deployError.wrangler_invocations[0].args[2];
  expect(snapshot.deleted_records).toEqual([occupiedRecord]);
  expect(deletedRecordIds).toEqual(["old-a"]);
  expect(restoredRecords).toEqual([occupiedRecord]);
  expect(Object.keys(wranglerConfig)).not.toContain("custom_domains");
  expect(path.dirname(tempWranglerConfigPath)).toBe(path.resolve(fixture.projectRoot));
  expect(path.extname(tempWranglerConfigPath)).toBe(".jsonc");
  expect(existsSync(tempWranglerConfigPath)).toBe(false);
  expect(deployError.wrangler_invocations).toHaveLength(1);
  expect(deployError.wrangler_invocations[0]).toMatchObject({ exit_code: 1, stdout: "", stderr: "attach rejected" });
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  expect(JSON.stringify(snapshot)).not.toContain("account-1");
  expect(JSON.stringify(snapshot)).not.toContain("super-secret-workers-token");
  expect(JSON.stringify(deployError)).not.toContain("account-1");
  expect(JSON.stringify(deployError)).not.toContain("super-secret-workers-token");
});

test("go_live records the attach halt even when the DNS restore fails", async () => {
  const fixture = await createFixture("go-live-config-declared-restore-fails");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await installWranglerDeployFailure();
  const logPath = path.join(fixture.logsDir, "go-live.log");
  seedDeployDispatchContext("go-live-restore-fails", fixture.goLiveHandoffPath, logPath);

  const occupiedRecord: DnsRecord = {
    id: "old-a",
    name: "www.example.test",
    type: "A",
    content: "203.0.113.10",
    proxied: true,
    ttl: 300,
  };
  const deletedRecordIds: string[] = [];
  const restoreError = new DeployHalt("CF_API_RATE_LIMIT_EXCEEDED", "DNS restore rate-limited", "connectors/dns-record-mutate", { status: 429 });
  const createDnsRecord = mock(async () => { throw restoreError; });
  const client: CfRestClient = {
    ...createRollbackClient([occupiedRecord], deletedRecordIds, [], "active"),
    createDnsRecord,
  };

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
  })).rejects.toBe(restoreError);

  expect(deletedRecordIds).toEqual([occupiedRecord.id]);
  expect(createDnsRecord).toHaveBeenCalledWith("zone-1", occupiedRecord);
  await expectFailedFacts(logPath, "WRANGLER_DEPLOY_FAILED");
  const deployError: { error_code: string; phase: string } = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(deployError).toMatchObject({ error_code: "WRANGLER_DEPLOY_FAILED", phase: "connectors/custom-domain-attach" });
});

test("go_live config-declared success persists durable go-live wrangler config after temp deploy", async () => {
  const fixture = await createFixture("go-live-config-declared-success");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await installWranglerReplayStub();
  const deletedRecordIds: string[] = [];
  const restoredRecords: DnsRecord[] = [];
  const client = createRollbackClient([], deletedRecordIds, restoredRecords, "active");

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), { createCfRestClient: () => client, fetchServedCsp: servedCspFetch() });

  const wranglerConfigPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  const wranglerConfig = JSON.parse(await readFile(wranglerConfigPath, "utf8")) as {
    routes: Array<{ pattern: string; custom_domain: boolean }>;
    workers_dev: boolean;
    assets: Record<string, unknown>;
  };
  const tempWranglerConfigPath = evidence.wrangler_invocations?.[0].args[2] ?? "";
  expect(evidence.wrangler_invocations).toHaveLength(1);
  expect(path.dirname(tempWranglerConfigPath)).toBe(path.resolve(fixture.projectRoot));
  expect(path.extname(tempWranglerConfigPath)).toBe(".jsonc");
  expect(tempWranglerConfigPath).not.toBe(wranglerConfigPath);
  expect(existsSync(tempWranglerConfigPath)).toBe(false);
  expect(wranglerConfig.routes).toEqual([
    { pattern: "www.example.test", custom_domain: true },
    { pattern: "example.test", custom_domain: true },
  ]);
  expect(wranglerConfig.workers_dev).toBe(false);
  expect((wranglerConfig as { main?: string }).main).toBe("media-worker.mjs");
  expect(wranglerConfig.assets.run_worker_first).toEqual(EXPECTED_MEDIA_PATTERNS);
  expect(deletedRecordIds).toEqual([]);
  expect(restoredRecords).toEqual([]);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live config-declared readiness failure retains the deploy invocation", async () => {
  const fixture = await createFixture("go-live-config-declared-readiness-failure");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await installWranglerReplayStub();
  const client = createRollbackClient([], [], [], "active");

  await expect(runGoLive(
    repoRelativePath(fixture.goLiveHandoffPath),
    readinessDependencies({
      resolver_entries: [
        { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
        { resolver_id: "google", a: [], aaaa: [], working: false },
        { resolver_id: "quad9", a: [], aaaa: [], error: "DoH fetch failed", working: false },
        { resolver_id: "system", a: [], aaaa: [], local: true, working: false },
      ],
    }),
    { createCfRestClient: () => client },
  )).rejects.toThrow("CUSTOM_DOMAIN_DNS_FAILED");

  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    wrangler_invocations: Array<{ args: string[] }>;
  };
  const tempWranglerConfigPath = deployError.wrangler_invocations[0].args[2];
  expect(deployError.wrangler_invocations).toHaveLength(1);
  expect(existsSync(tempWranglerConfigPath)).toBe(false);
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("go_live api-preserved failure after DNS deletion restores exact occupied records", async () => {
  const fixture = await createFixture("go-live-api-preserved-restore");
  await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
  const occupiedRecord: DnsRecord = {
    id: "old-cname",
    name: "www.example.test",
    type: "CNAME",
    content: "legacy.example.net",
    proxied: false,
    ttl: 600,
  };
  const correctRecord: DnsRecord = {
    id: "worker-cname",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 1,
  };
  const deletedRecordIds: string[] = [];
  const restoredRecords: DnsRecord[] = [];
  const client = createRollbackClient([occupiedRecord, correctRecord], deletedRecordIds, restoredRecords, "fail");

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), { createCfRestClient: () => client })).rejects.toThrow("CF_CUSTOM_DOMAIN_FAILED");

  const snapshot = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"), "utf8")) as { deleted_records: DnsRecord[] };
  expect(snapshot.deleted_records).toEqual([occupiedRecord]);
  expect(deletedRecordIds).toEqual(["old-cname"]);
  expect(restoredRecords).toEqual([occupiedRecord]);
});

test("go_live authoritative DNS detects placeholder web records while ignoring TXT records", async () => {
  const client = createRollbackClient([
    { id: "placeholder-a", name: "www.example.test", type: "A", content: "192.0.2.1", proxied: true, ttl: 300 },
    { id: "verification", name: "www.example.test", type: "TXT", content: "verification", proxied: false, ttl: 120 },
  ], [], [], "active");
  const observation = await createGoLiveReadinessDependencies(client).authoritativeDns({
    hostname: "www.example.test",
    expected_target: "fixture-site.tamdoma.workers.dev",
    zone_id: "zone-1",
    route_paths: ["/"],
    dry_run: false,
  });

  expect(observation).toEqual({
    hostname: "www.example.test",
    expected_target: "fixture-site.tamdoma.workers.dev",
    observed_target: "192.0.2.1",
    matches_expected: true,
    placeholder_backed: true,
  });
});

test("go_live authoritative DNS keeps mixed placeholder and Worker targets on the convergence lane", async () => {
  const client = createRollbackClient([
    { id: "placeholder-a", name: "www.example.test", type: "A", content: "192.0.2.1", proxied: true, ttl: 300 },
    { id: "worker-cname", name: "www.example.test", type: "CNAME", content: "fixture-site.tamdoma.workers.dev", proxied: true, ttl: 300 },
  ], [], [], "active");
  const observation = await createGoLiveReadinessDependencies(client).authoritativeDns({
    hostname: "www.example.test",
    expected_target: "fixture-site.tamdoma.workers.dev",
    zone_id: "zone-1",
    route_paths: ["/"],
    dry_run: false,
  });

  expect(observation.matches_expected).toBe(true);
  expect(observation.placeholder_backed).toBe(false);
});

test("go_live cutover preserves placeholders while deleting mixed conflicts", async () => {
  const fixture = await createFixture("go-live-placeholder-conflict-preview");
  const mixedRecords: DnsRecord[] = [
    { id: "placeholder-a", name: "www.example.test", type: "A", content: "192.0.2.1", proxied: true, ttl: 300 },
    { id: "legacy-aaaa", name: "www.example.test", type: "AAAA", content: "2001:db8::1", proxied: true, ttl: 300 },
  ];
  const observation = await createGoLiveReadinessDependencies(
    createRollbackClient(mixedRecords, [], [], "active"),
  ).authoritativeDns({
    hostname: "www.example.test",
    expected_target: "fixture-site.tamdoma.workers.dev",
    zone_id: "zone-1",
    route_paths: ["/"],
    dry_run: false,
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await seedGoLiveSmoke(fixture);
  await writePublishedBuildIdentity(fixture);
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { confirm_cutover: boolean; dry_run?: boolean } };
  handoff.inputs.confirm_cutover = false;
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  installDnsRecordsFetch({
    "www.example.test": mixedRecords,
    "example.test": [],
  });

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));

  expect(observation.matches_expected).toBe(false);
  expect(observation.placeholder_backed).toBe(false);
  expect(evidence.cutover_summary.preserved_records.map((record) => record.id)).toContain("placeholder-a");
  expect(evidence.cutover_summary.deleted_records.map((record) => record.id)).toEqual(["legacy-aaaa"]);
});

test("go_live trims decorated provider records before evidence and snapshot validation", async () => {
  const fixture = await createFixture("go-live-decorated-dns-records");
  await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
  installDnsRecordsFetch({
    "www.example.test": [{
      id: "legacy-a",
      name: "www.example.test",
      type: "A",
      content: "203.0.113.10",
      proxied: true,
      ttl: 300,
      meta: { source: "provider" },
      created_on: "2026-07-11T00:00:00Z",
    }],
    "example.test": [],
  });
  const connector = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  const rollbackClient = createRollbackClient([], [], [], "active");
  const client: CfRestClient = { ...rollbackClient, dnsRecords: connector.dnsRecords };

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), { createCfRestClient: () => client, fetchServedCsp: servedCspFetch() });
  const snapshot = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-go-live-precutover-snapshot.json"), "utf8"));
  const expectedRecord = {
    id: "legacy-a",
    name: "www.example.test",
    type: "A",
    content: "203.0.113.10",
    proxied: true,
    ttl: 300,
  };

  expect(evidence.dns_preview[0].deleted_records).toEqual([expectedRecord]);
  expect(evidence.cutover_summary.deleted_records).toEqual([expectedRecord]);
  expect(snapshot.deleted_records).toEqual([expectedRecord]);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  expect(validateWithSchema(precutoverSnapshotSchema, snapshot)).toBe(true);
});

test("placeholder records stay informational when quorum is met", () => {
  const readiness = classifyReadiness({
    skipped: false,
    verdict: "ready",
    authoritative_dns: {
      hostname: "www.example.test",
      expected_target: "fixture-site.tamdoma.workers.dev",
      observed_target: "192.0.2.1",
      matches_expected: true,
      placeholder_backed: true,
    },
    resolvers: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "quad9", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
    ],
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: true,
      certificate: { subject: "www.example.test", san: ["www.example.test"], issuer: "Fixture CA" },
    }],
    verified_address: "203.0.113.10",
    sni: { subject: "www.example.test", san: ["www.example.test"], issuer: "Fixture CA", covers_host: true },
    routes: [{ path: "/", status: 200 }],
    cert_pack_status: { status: "not_checked", reason: "not_terminal_certificate_branch" },
  });

  expect(readiness.skipped).toBe(false);
  if (!readiness.skipped) expect(readiness.verdict).toBe("ready");
});

test("placeholder records stay informational while certificate failure still collects cert-pack evidence", async () => {
  const fixture = await createFixture("go-live-placeholder-cert-pack");
  const certPackCalls = { count: 0 };
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "quad9", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
    ],
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: false,
      error: "certificate rejected",
      certificate: { subject: "other.test", san: ["other.test"], issuer: "Fixture CA" },
    }],
    placeholder_backed: true,
    cert_pack_status: { status: "missing", hosts: [] },
    cert_pack_calls: certPackCalls,
  }))).rejects.toThrow("CUSTOM_DOMAIN_CERTIFICATE_FAILED");

  expect(certPackCalls.count).toBe(1);
  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("placeholder records stay informational and quorum is still required", async () => {
  const fixture = await createFixture("go-live-placeholder-quorum-required");
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: [], aaaa: [], working: false },
      { resolver_id: "quad9", a: [], aaaa: [], error: "DoH fetch failed", working: false },
      { resolver_id: "system", a: [], aaaa: [], local: true, working: false },
    ],
    placeholder_backed: true,
  }))).rejects.toThrow("CUSTOM_DOMAIN_DNS_FAILED");
});

test("custom domain readiness classifies dns before certificate remediation", () => {
  const readiness = classifyReadiness({
    skipped: false,
    verdict: "ready",
    authoritative_dns: {
      hostname: "www.example.test",
      expected_target: "fixture-site.tamdoma.workers.dev",
      observed_target: "fixture-site.tamdoma.workers.dev",
      matches_expected: true,
      placeholder_backed: false,
    },
    resolvers: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: [], aaaa: [], working: false },
      { resolver_id: "quad9", a: [], aaaa: [], error: "DoH fetch failed", working: false },
      { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
    ],
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: false,
      error: "certificate rejected",
      certificate: { subject: "other.test", san: ["other.test"], issuer: "Fixture CA" },
    }],
    verified_address: null,
    sni: {
      subject: "other.test",
      san: ["other.test"],
      issuer: "Fixture CA",
      covers_host: false,
    },
    routes: [{ path: "/", status: 200 }],
    cert_pack_status: { status: "not_checked", reason: "not_terminal_certificate_branch" },
  });
  expect(readiness.skipped).toBe(false);
  if (!readiness.skipped) expect(readiness.verdict).toBe("dns");
});

test("custom domain readiness reports cert-pack permission only on terminal certificate branch", () => {
  const readiness = classifyReadiness({
    skipped: false,
    verdict: "ready",
    authoritative_dns: {
      hostname: "www.example.test",
      expected_target: "fixture-site.tamdoma.workers.dev",
      observed_target: "fixture-site.tamdoma.workers.dev",
      matches_expected: true,
      placeholder_backed: false,
    },
    resolvers: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "quad9", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
    ],
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: false,
      error: "certificate rejected",
      certificate: { subject: "workers.dev", san: ["*.workers.dev"], issuer: "Fixture CA" },
    }],
    verified_address: null,
    sni: {
      subject: "workers.dev",
      san: ["*.workers.dev"],
      issuer: "Fixture CA",
      covers_host: false,
    },
    routes: [{ path: "/", status: 200 }],
    cert_pack_status: { status: "permission_missing" },
  });
  expect(readiness.skipped).toBe(false);
  if (!readiness.skipped) expect(readiness.verdict).toBe("cert_pack_scope_unavailable");
});

test("custom domain readiness treats empty answers as no observation without error", () => {
  const readiness = classifyReadiness({
    skipped: false,
    verdict: "ready",
    authoritative_dns: {
      hostname: "www.example.test",
      expected_target: "fixture-site.tamdoma.workers.dev",
      observed_target: "fixture-site.tamdoma.workers.dev",
      matches_expected: true,
      placeholder_backed: false,
    },
    resolvers: [
      {
        resolver_id: "cloudflare",
        a: ["203.0.113.10"],
        aaaa: [],
        working: true,
      },
      {
        resolver_id: "google",
        a: [],
        aaaa: [],
        working: false,
      },
      {
        resolver_id: "quad9",
        a: ["203.0.113.10"],
        aaaa: [],
        working: true,
      },
      {
        resolver_id: "system",
        a: [],
        aaaa: [],
        local: true,
        working: false,
      },
    ],
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: true,
      certificate: { subject: "www.example.test", san: ["www.example.test"], issuer: "Fixture CA" },
    }],
    verified_address: "203.0.113.10",
    sni: {
      subject: "www.example.test",
      san: ["www.example.test"],
      issuer: "Fixture CA",
      covers_host: true,
    },
    routes: [{ path: "/", status: 200 }],
    cert_pack_status: { status: "not_checked", reason: "not_terminal_certificate_branch" },
  });
  expect(readiness.skipped).toBe(false);
  if (!readiness.skipped) expect(readiness.verdict).toBe("ready");
});

test("custom domain readiness classifies authoritative DNS mismatch", () => {
  const readiness = classifyReadiness({
    skipped: false,
    verdict: "ready",
    authoritative_dns: {
      hostname: "www.example.test",
      expected_target: "fixture-site.tamdoma.workers.dev",
      observed_target: "other.tamdoma.workers.dev",
      matches_expected: false,
      placeholder_backed: false,
    },
    resolvers: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "quad9", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
    ],
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: true,
      certificate: { subject: "www.example.test", san: ["www.example.test"], issuer: "Fixture CA" },
    }],
    verified_address: "203.0.113.10",
    sni: {
      subject: "www.example.test",
      san: ["www.example.test"],
      issuer: "Fixture CA",
      covers_host: true,
    },
    routes: [{ path: "/", status: 200 }],
    cert_pack_status: { status: "not_checked", reason: "not_terminal_certificate_branch" },
  });
  expect(readiness.skipped).toBe(false);
  if (!readiness.skipped) expect(readiness.verdict).toBe("authoritative_dns_mismatch");
});

test("custom domain public address resolver collects A and AAAA answers with error evidence", async () => {
  const fetcher = async (input: FetchInput): Promise<Response> => {
    const url = new URL(String(input));
    const host = url.hostname;
    const type = url.searchParams.get("type") ?? "";
    const isA = type === "1" || type.toUpperCase() === "A";
    const isAaaa = type === "28" || type.toUpperCase() === "AAAA";
    if (host.includes("cloudflare-dns")) {
      if (isA) return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 1, data: "203.0.113.10" }] }), { status: 200 });
      if (isAaaa) return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 28, data: "2001:db8::1" }] }), { status: 200 });
      return new Response(JSON.stringify({ Status: 0, Answer: [] }), { status: 200 });
    }
    if (host.includes("dns.google")) {
      return new Response(JSON.stringify({ Status: 0, Answer: [] }), { status: 200 });
    }
    if (host.includes("quad9")) {
      throw new Error("DoH fetch failed");
    }
    return new Response(JSON.stringify({ Status: 0, Answer: [] }), { status: 200 });
  };
  const systemResolve4 = async (hostname: string): Promise<string[]> => {
    expect(hostname).toBe("www.example.test");
    return ["198.51.100.1"];
  };
  const systemResolve6 = async (hostname: string): Promise<string[]> => {
    expect(hostname).toBe("www.example.test");
    return [];
  };
  const systemResolver = Object.assign(
    async (hostname: string): Promise<{ a: string[]; aaaa: string[] }> => ({
      a: await systemResolve4(hostname),
      aaaa: await systemResolve6(hostname),
    }),
    { resolve4: systemResolve4, resolve6: systemResolve6 },
  );
  const resolvePublicAddresses = createPublicAddressResolver(fetcher, systemResolver);
  const resolvers = await resolvePublicAddresses({
    hostname: "www.example.test",
    expected_target: "fixture-site.tamdoma.workers.dev",
    zone_id: "zone-1",
    route_paths: ["/"],
    dry_run: false,
  });
  expect(resolvers.map((entry) => entry.resolver_id)).toEqual(["cloudflare", "google", "quad9", "system"]);
  const byId = Object.fromEntries(resolvers.map((entry) => [entry.resolver_id, entry]));
  expect(byId["cloudflare"].a).toEqual(["203.0.113.10"]);
  expect(byId["cloudflare"].aaaa).toEqual(["2001:db8::1"]);
  expect(byId["cloudflare"].error).toBeUndefined();
  expect(byId["google"].a).toEqual([]);
  expect(byId["google"].aaaa).toEqual([]);
  expect(byId["google"].error).toBeUndefined();
  expect(byId["quad9"].error).toMatch(/fetch failed/i);
  expect(byId["quad9"].a).toEqual([]);
  expect(byId["quad9"].aaaa).toEqual([]);
  expect(byId["system"].a).toEqual(["198.51.100.1"]);
  expect(byId["system"].aaaa).toEqual([]);
  expect(byId["system"].local).toBe(true);
  for (const entry of resolvers) expect(typeof entry.working).toBe("boolean");
});

test("public address resolver reports no error for NXDOMAIN", async () => {
  const fetcher = async (input: FetchInput): Promise<Response> => {
    const url = new URL(String(input));
    const host = url.hostname;
    if (host.includes("cloudflare-dns") || host.includes("dns.google") || host.includes("quad9")) {
      return new Response(JSON.stringify({ Status: 3 }), { status: 200 });
    }
    return new Response(JSON.stringify({ Status: 0, Answer: [] }), { status: 200 });
  };
  const systemResolver = async (): Promise<{ a: string[]; aaaa: string[] }> => ({ a: [], aaaa: [] });
  const resolvePublicAddresses = createPublicAddressResolver(fetcher, systemResolver);
  const resolvers = await resolvePublicAddresses({
    hostname: "www.example.test",
    expected_target: "fixture-site.tamdoma.workers.dev",
    zone_id: "zone-1",
    route_paths: ["/"],
    dry_run: false,
  });
  for (const entry of resolvers) {
    if (entry.resolver_id === "system") continue;
    expect(entry.a).toEqual([]);
    expect(entry.aaaa).toEqual([]);
    expect(entry.error).toBeUndefined();
    expect(entry.local).toBeUndefined();
  }
});

test("go_live readiness halt writes structured failure evidence exactly once", async () => {
  const fixture = await createFixture("go-live-readiness-failure");
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: [], aaaa: [], working: false },
      { resolver_id: "quad9", a: [], aaaa: [], error: "DoH fetch failed", working: false },
      { resolver_id: "system", a: [], aaaa: [], local: true, working: false },
    ],
  }))).rejects.toThrow("CUSTOM_DOMAIN_DNS_FAILED");
  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    custom_domain_readiness: { skipped: false; verdict: string };
  };
  expect(errorPayload.error_code).toBe("CUSTOM_DOMAIN_DNS_FAILED");
  expect(errorPayload.custom_domain_readiness.verdict).toBe("dns");
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("go_live success records SNI evidence and derives legacy liveness from the canonical route", async () => {
  const fixture = await createFixture("go-live-readiness-success");
  await prepareLiveGoLiveFixture(fixture);
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies());

  expect(evidence.liveness_check).toMatchObject({
    skipped: false,
    attempts: 1,
    status_code: 200,
    url: "https://www.example.test/",
  });
  expect(evidence.custom_domain_readiness?.skipped).toBe(false);
  if (evidence.custom_domain_readiness?.skipped === false) {
    const readiness = evidence.custom_domain_readiness;
    expect(readiness.verdict).toBe("ready");
    expect(readiness.sni).toEqual({
      subject: "www.example.test",
      san: ["www.example.test"],
      issuer: "Fixture CA",
      covers_host: true,
    });
    expect(readiness.routes).toEqual([{ path: "/", status: 200 }]);
    expect(readiness.verified_address).toBe("203.0.113.10");
    expect(readiness.probes).toHaveLength(1);
    expect(readiness.probes[0]).toMatchObject({ address: "203.0.113.10", reachable: true, verified: true });
    expect(readiness.resolvers).toHaveLength(4);
    for (const entry of readiness.resolvers) {
      expect(entry.a).toBeDefined();
      expect(entry.aaaa).toBeDefined();
      expect(typeof entry.working).toBe("boolean");
    }
  }
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live readiness consumes configured liveness routes without probing omitted root", async () => {
  const fixture = await createFixture("go-live-readiness-configured-routes");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { liveness_routes?: string[] } };
  handoff.inputs.liveness_routes = ["/health", "/landing"];
  await writeJson(fixture.prepHandoffPath, handoff);
  await prepareLiveGoLiveFixture(fixture);
  const routeCalls: string[] = [];
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    route_calls: routeCalls,
    route_statuses: { "/health": 200, "/landing": 200 },
  }));

  expect(routeCalls).toEqual(["/health", "/landing"]);
  expect(evidence.liveness_check).toMatchObject({
    skipped: false,
    attempts: 1,
    status_code: 200,
    url: "https://www.example.test/health",
  });
  expect(evidence.liveness_check.skipped).toBe(false);
  if (!evidence.liveness_check.skipped) {
    expect(evidence.liveness_check.routes).toEqual([
      { path: "/health", status_code: 200, attempts: 1, duration_seconds: 0 },
      { path: "/landing", status_code: 200, attempts: 1, duration_seconds: 0 },
    ]);
  }
  expect(evidence.custom_domain_readiness?.skipped).toBe(false);
  if (evidence.custom_domain_readiness?.skipped === false) {
    expect(evidence.custom_domain_readiness.routes).toEqual([
      { path: "/health", status: 200 },
      { path: "/landing", status: 200 },
    ]);
  }
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live verifies the served CSP of the published build identity on every liveness route", async () => {
  const fixture = await createFixture("go-live-csp-served-match");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { liveness_routes?: string[] } };
  handoff.inputs.liveness_routes = ["/", "/about"];
  await writeJson(fixture.prepHandoffPath, handoff);
  await prepareLiveGoLiveFixture(fixture);
  const fetchedUrls: string[] = [];
  const fetchServedCsp = async (url: string): Promise<Response> => {
    fetchedUrls.push(url);
    return new Response("", { status: 200, headers: { "content-security-policy": "default-src 'self'; script-src 'self' https:; style-src 'self' 'unsafe-inline'" } });
  };

  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: (account, dryRun) => createCfRestClient(account, dryRun),
    fetchServedCsp,
  });

  expect(fetchedUrls).toEqual(["https://www.example.test/", "https://www.example.test/about"]);
  expect(evidence.csp_served_policy).toEqual({
    skipped: false,
    expected_policy: PUBLISHED_CSP_HEADER,
    routes: [
      { path: "/", url: "https://www.example.test/", status_code: 200, served_policy: PUBLISHED_CSP_HEADER, matches: true },
      { path: "/about", url: "https://www.example.test/about", status_code: 200, served_policy: PUBLISHED_CSP_HEADER, matches: true },
    ],
  });
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live halts when the served CSP differs from the published build identity", async () => {
  const fixture = await createFixture("go-live-csp-mismatch");
  await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
  const client = createRollbackClient([], [], [], "active");

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
    fetchServedCsp: servedCspFetch("default-src 'none'"),
  })).rejects.toMatchObject({ code: "GO_LIVE_CSP_MISMATCH" });

  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    context: { route: string; expected_policy: string; served_policy: string };
  };
  expect(deployError.error_code).toBe("GO_LIVE_CSP_MISMATCH");
  expect(deployError.context.route).toBe("/");
  expect(deployError.context.expected_policy).toBe(PUBLISHED_CSP_HEADER);
  expect(deployError.context.served_policy).toBe("default-src 'none'");
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
});

test("go_live halts when the published build identity is missing", async () => {
  const fixture = await createFixture("go-live-csp-identity-missing");
  await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
  await rm(path.join(fixture.projectRoot, ".build-published.json"), { force: true });
  const client = createRollbackClient([], [], [], "active");
  let fetches = 0;

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
    fetchServedCsp: async (url) => {
      fetches += 1;
      return new Response("", { status: 200 });
    },
  })).rejects.toMatchObject({ code: "GO_LIVE_CSP_IDENTITY_MISSING" });

  expect(fetches).toBe(0);
});

test("go_live dry run records the served-CSP check as skipped without fetching", async () => {
  const fixture = await createFixture("go-live-csp-dry-run-skip");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await seedGoLiveSmoke(fixture);
  await writePublishedBuildIdentity(fixture);
  installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
  let fetches = 0;
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), undefined, {
    createCfRestClient: (account, dryRun) => createCfRestClient(account, dryRun),
    fetchServedCsp: async () => {
      fetches += 1;
      return new Response("", { status: 200 });
    },
  });
  expect(evidence.csp_served_policy).toEqual({ skipped: true, reason: "dry_run" });
  expect(fetches).toBe(0);
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("go_live verified-address certificate miss halts after cert-pack introspection", async () => {
  const fixture = await createFixture("go-live-cert-unready");
  const certPackCalls = { count: 0 };
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: false,
      error: "certificate rejected",
      certificate: { subject: "other.test", san: ["other.test"], issuer: "Fixture CA" },
    }],
    cert_pack_status: { status: "missing", hosts: [] },
    cert_pack_calls: certPackCalls,
  }))).rejects.toThrow("CUSTOM_DOMAIN_CERTIFICATE_FAILED");

  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    custom_domain_readiness: { skipped: false; verdict: string; cert_pack_status: { status: string } };
  };
  expect(certPackCalls.count).toBe(1);
  expect(errorPayload.error_code).toBe("CUSTOM_DOMAIN_CERTIFICATE_FAILED");
  expect(errorPayload.custom_domain_readiness.verdict).toBe("certificate");
  expect(errorPayload.custom_domain_readiness.cert_pack_status.status).toBe("missing");
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("go_live all-empty resolver observations do not unlock cert-pack introspection", async () => {
  const fixture = await createFixture("go-live-empty-resolver-pending");
  const certPackCalls = { count: 0 };
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: [], aaaa: [], working: false },
      { resolver_id: "google", a: [], aaaa: [], working: false },
      { resolver_id: "quad9", a: [], aaaa: [], working: false },
      { resolver_id: "system", a: [], aaaa: [], local: true, working: false },
    ],
    probes: [],
    cert_pack_calls: certPackCalls,
  }))).rejects.toThrow("CUSTOM_DOMAIN_DNS_FAILED");

  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    custom_domain_readiness: { skipped: false; verdict: string; cert_pack_status: { status: string } };
  };
  expect(certPackCalls.count).toBe(0);
  expect(errorPayload.error_code).toBe("CUSTOM_DOMAIN_DNS_FAILED");
  expect(errorPayload.custom_domain_readiness.verdict).toBe("dns");
  expect(errorPayload.custom_domain_readiness.cert_pack_status.status).toBe("not_checked");
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("go_live cert-pack scope-limited token halts with permission evidence, not certificate verdict", async () => {
  const fixture = await createFixture("go-live-cert-pack-scope");
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    probes: [{
      address: "203.0.113.10",
      reachable: true,
      verified: false,
      error: "certificate rejected",
      certificate: { subject: "other.test", san: ["other.test"], issuer: "Fixture CA" },
    }],
    cert_pack_status: { status: "permission_missing" },
  }))).rejects.toThrow("CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE");

  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    custom_domain_readiness: { skipped: false; verdict: string; cert_pack_status: { status: string } };
  };
  expect(errorPayload.error_code).toBe("CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE");
  expect(errorPayload.custom_domain_readiness.verdict).toBe("cert_pack_scope_unavailable");
  expect(errorPayload.custom_domain_readiness.cert_pack_status.status).toBe("permission_missing");
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("go_live http failure uses the canonical route result for liveness and readiness", async () => {
  const fixture = await createFixture("go-live-http-failure");
  await prepareLiveGoLiveFixture(fixture);

  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({ route_status: 503 }))).rejects.toThrow("CUSTOM_DOMAIN_HTTP_FAILED");

  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    custom_domain_readiness: { skipped: false; verdict: string; routes: Array<{ path: string; status: number }> };
  };
  expect(errorPayload.error_code).toBe("CUSTOM_DOMAIN_HTTP_FAILED");
  expect(errorPayload.custom_domain_readiness.verdict).toBe("http");
  expect(errorPayload.custom_domain_readiness.routes).toEqual([{ path: "/", status: 503 }]);
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("public resolution passes with stale local resolver when public quorum is healthy", async () => {
  const fixture = await createFixture("go-live-stale-local-passes");
  await prepareLiveGoLiveFixture(fixture);
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "quad9", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "system", a: [], aaaa: [], error: "stale local resolver", local: true, working: false },
    ],
  }));
  expect(evidence.custom_domain_readiness?.skipped).toBe(false);
  if (evidence.custom_domain_readiness?.skipped === false) {
    expect(evidence.custom_domain_readiness.verdict).toBe("ready");
  }
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("public resolution fails dns with one working one unreachable and one error resolver", async () => {
  const fixture = await createFixture("go-live-one-working-dns-failed");
  await prepareLiveGoLiveFixture(fixture);
  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: [], aaaa: [], working: false },
      { resolver_id: "quad9", a: [], aaaa: [], error: "DoH fetch failed", working: false },
      { resolver_id: "system", a: ["203.0.113.10"], aaaa: [], local: true, working: true },
    ],
  }))).rejects.toThrow("CUSTOM_DOMAIN_DNS_FAILED");
  const errorPayload = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    custom_domain_readiness: { skipped: false; verdict: string };
  };
  expect(errorPayload.error_code).toBe("CUSTOM_DOMAIN_DNS_FAILED");
  expect(errorPayload.custom_domain_readiness.verdict).toBe("dns");
  expect(validateWithSchema(deployErrorSchema, errorPayload)).toBe(true);
});

test("public resolution passes with two working resolvers and one failure", async () => {
  const fixture = await createFixture("go-live-two-working-passes");
  await prepareLiveGoLiveFixture(fixture);
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
    resolver_entries: [
      { resolver_id: "cloudflare", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "google", a: ["203.0.113.10"], aaaa: [], working: true },
      { resolver_id: "quad9", a: [], aaaa: [], error: "DoH timeout", working: false },
      { resolver_id: "system", a: [], aaaa: [], local: true, working: false },
    ],
  }));
  expect(evidence.custom_domain_readiness?.skipped).toBe(false);
  if (evidence.custom_domain_readiness?.skipped === false) {
    expect(evidence.custom_domain_readiness.verdict).toBe("ready");
  }
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
});

test("public resolution fails certificate for expired and untrusted certs via real TLS", async () => {
  const localEntries: ResolverAddressObservation[] = [
    { resolver_id: "cloudflare", a: ["127.0.0.1"], aaaa: [], working: true },
    { resolver_id: "google", a: ["127.0.0.1"], aaaa: [], working: true },
    { resolver_id: "quad9", a: ["127.0.0.1"], aaaa: [], working: true },
    { resolver_id: "system", a: ["127.0.0.1"], aaaa: [], local: true, working: true },
  ];
  const expiredFixture = await createFixture("go-live-expired-cert");
  await prepareLiveGoLiveFixture(expiredFixture);
  const expiredTls = await tlsFixture(expiredFixture, { expired: true });
  try {
    const expiredDeps: CustomDomainReadinessDependencies = {
      ...readinessDependencies({ resolver_entries: localEntries }),
      probeTls: createTlsProbe({ ca: expiredTls.ca, port: expiredTls.port }),
      probeRoutes: createRouteProbe({ ca: expiredTls.ca, port: expiredTls.port }),
    };
    await expect(runGoLive(repoRelativePath(expiredFixture.goLiveHandoffPath), expiredDeps)).rejects.toThrow("CUSTOM_DOMAIN_CERTIFICATE_FAILED");
  } finally {
    await expiredTls.close();
  }
  const untrustedFixture = await createFixture("go-live-untrusted-cert");
  await prepareLiveGoLiveFixture(untrustedFixture);
  const validTls = await tlsFixture(untrustedFixture, {});
  try {
    const untrustedDeps: CustomDomainReadinessDependencies = {
      ...readinessDependencies({ resolver_entries: localEntries }),
      probeTls: createTlsProbe({ port: validTls.port }),
      probeRoutes: createRouteProbe({ ca: validTls.ca, port: validTls.port }),
    };
    await expect(runGoLive(repoRelativePath(untrustedFixture.goLiveHandoffPath), untrustedDeps)).rejects.toThrow("CUSTOM_DOMAIN_CERTIFICATE_FAILED");
  } finally {
    await validTls.close();
  }
});

test("public resolution fails http when TLS verifies but a route fails", async () => {
  const fixture = await createFixture("go-live-tls-good-route-fail");
  await prepareLiveGoLiveFixture(fixture);
  const tls = await tlsFixture(fixture, {
    handler: (_req, res) => {
      res.writeHead(503, { "content-type": "text/plain" });
      res.end("route failure");
    },
  });
  try {
    const deps = readinessDependencies({
      resolver_entries: [
        { resolver_id: "cloudflare", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "google", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "quad9", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "system", a: ["127.0.0.1"], aaaa: [], local: true, working: true },
      ],
      probe_tls: createTlsProbe({ ca: tls.ca, port: tls.port }),
      probe_routes: createRouteProbe({ ca: tls.ca, port: tls.port }),
    });
    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), deps)).rejects.toThrow("CUSTOM_DOMAIN_HTTP_FAILED");
  } finally {
    await tls.close();
  }
});

test("public resolution fails authoritative mismatch with valid TLS and HTTP", async () => {
  const fixture = await createFixture("go-live-auth-mismatch-valid-tls");
  await prepareLiveGoLiveFixture(fixture);
  const tls = await tlsFixture(fixture, {});
  try {
    const deps = readinessDependencies({
      resolver_entries: [
        { resolver_id: "cloudflare", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "google", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "quad9", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "system", a: ["127.0.0.1"], aaaa: [], local: true, working: true },
      ],
      authoritative_observed_target: "wrong.example.net",
      authoritative_matches_expected: false,
      probe_tls: createTlsProbe({ ca: tls.ca, port: tls.port }),
      probe_routes: createRouteProbe({ ca: tls.ca, port: tls.port }),
    });
    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), deps)).rejects.toThrow("CUSTOM_DOMAIN_AUTH_DNS_MISMATCH");
  } finally {
    await tls.close();
  }
});

test("public resolution re-resolves cross-host redirects through public addresses", async () => {
  const fixture = await createFixture("go-live-redirect-reresolve");
  await prepareLiveGoLiveFixture(fixture);
  const tls = await tlsFixture(fixture, {
    hosts: ["www.example.test", "other.example.test"],
    handler: (req, res) => {
      if (req.url === "/") {
        res.writeHead(301, { location: "https://other.example.test/landing" });
        res.end();
      } else {
        res.writeHead(200, { "content-type": "text/plain" });
        res.end("ok");
      }
    },
  });
  try {
    const resolveCalls: string[] = [];
    const deps = readinessDependencies({
      resolver_entries: [
        { resolver_id: "cloudflare", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "google", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "quad9", a: ["127.0.0.1"], aaaa: [], working: true },
        { resolver_id: "system", a: ["127.0.0.1"], aaaa: [], local: true, working: true },
      ],
      resolve_calls: resolveCalls,
      probe_tls: createTlsProbe({ ca: tls.ca, port: tls.port }),
      probe_routes: createRouteProbe({ ca: tls.ca, port: tls.port }),
    });
    const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), deps);
    expect(evidence.custom_domain_readiness?.skipped).toBe(false);
    if (evidence.custom_domain_readiness?.skipped === false) {
      expect(evidence.custom_domain_readiness.verdict).toBe("ready");
    }
    expect(resolveCalls).toContain("other.example.test");
  } finally {
    await tls.close();
  }
});

test("deploy handoff schema accepts the existing action fixtures", async () => {
  const fixture = await createFixture("valid-handoffs");
  const prepHandoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { build_poll_budget_seconds?: number } };
  prepHandoff.inputs.build_poll_budget_seconds = 1800;
  await writeJson(fixture.prepHandoffPath, prepHandoff);

  for (const handoffPath of [fixture.prepHandoffPath, fixture.bringUpHandoffPath, fixture.goLiveHandoffPath]) {
    const handoff = JSON.parse(await readFile(handoffPath, "utf8"));
    expect(validateWithSchema(deployHandoffSchema, handoff)).toBe(true);
  }
});

test("prep rejects handoff with deploy_action outside inputs", async () => {
  const fixture = await createFixture("top-level-deploy-action");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { deploy_action?: string; inputs: { deploy_action?: string } };
  handoff.deploy_action = "prep";
  delete handoff.inputs.deploy_action;
  await writeJson(fixture.prepHandoffPath, handoff);

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toThrow("inputs must have required property 'deploy_action'");
});

test("valid handoff shape with wrong action still halts at action requirement", async () => {
  const fixture = await createFixture("wrong-action");
  await expect(runPrep(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toThrow("expected deploy_action prep");
});

test("go_live live mode halts until config-sync smoke evidence is recorded", async () => {
  const fixture = await createFixture("go-live-smoke-gate");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath))).rejects.toThrow("CONFIG_SYNC_SMOKE_REQUIRED");
});

test("go_live dry run supports api-preserved domain attach", async () => {
  const fixture = await createFixture("go-live-api-preserved");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { go_live: { durability_model: string } };
  config.go_live.durability_model = "api_preserved";
  await writeYaml(fixture.projectConfigPath, config);
  await seedGoLiveSmoke(fixture);
  await writePublishedBuildIdentity(fixture);
  installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));
  expect(evidence.deploy_action).toBe("go_live");
  expect(evidence.durability_model).toBe("api_preserved");
  expect(evidence.custom_domain_results.every((entry) => entry.status === "dry_run_api_preserved")).toBe(true);
});

test("missing account token halts before external mutation", async () => {
  const fixture = await createFixture("missing-env");
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  delete process.env.CF_WORKERS_API_TOKEN;
  await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toThrow("MISSING_ENV");
});

test("REST dry run performs no fetch for mutating methods", async () => {
  let fetches = 0;
  globalThis.fetch = fixtureFetch(async () => {
    fetches += 1;
    return new Response("{}", { status: 500 });
  });
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, true);
  const status = await client.attachCustomDomain({
    _schema_version: "4.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      artifact_authority: { mode: "canonical_build_closure", finalizer_contract_version: "1.0.0" },
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  }, "www.example.test", "zone-1");
  await expect(client.deleteDnsRecord("zone-1", "dns-1")).resolves.toBe("dns-1");
  await expect(client.createDnsRecord("zone-1", {
    id: "dns-1",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  })).resolves.toEqual({
    id: "dns-1",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  });
  await expect(client.setTriggerBuildEnvironment("trigger-1", "https://www.example.test")).resolves.toBeUndefined();
  expect(status).toBe("www.example.test");
  expect(fetches).toBe(0);
});

test("REST attach custom domain uses the PUT workers/domains endpoint", async () => {
  const requests: Array<{ method: string; url: string; body: string | null }> = [];
  globalThis.fetch = (async (url: FetchInput, init?: FetchInit) => {
    requests.push({ method: init?.method ?? "GET", url: String(url), body: init?.body === undefined ? null : String(init.body) });
    return new Response(JSON.stringify({ success: true, result: { id: "domain-1", hostname: "www.example.test", service: "fixture-site", environment: "production", zone_id: "zone-1" } }), { status: 200 });
  }) as unknown as typeof fetch;
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);

  const status = await client.attachCustomDomain({
    _schema_version: "4.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      artifact_authority: { mode: "canonical_build_closure", finalizer_contract_version: "1.0.0" },
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  }, "www.example.test", "zone-1");

  expect(status).toBe("www.example.test");
  expect(requests).toEqual([
    {
      method: "PUT",
      url: "https://api.cloudflare.com/client/v4/accounts/account-1/workers/domains",
      body: JSON.stringify({
        hostname: "www.example.test",
        service: "fixture-site",
        environment: "production",
        zone_id: "zone-1",
      }),
    },
  ]);
});

test("REST production trigger build environment sends SITE as a non-secret variable", async () => {
  const requests: Array<{ method: string; url: string; body: string | null }> = [];
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    requests.push({ method: init?.method ?? "GET", url: String(url), body: init?.body === undefined ? null : String(init.body) });
    return new Response(JSON.stringify({ success: true, result: {} }), { status: 200 });
  });
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);

  await client.setTriggerBuildEnvironment("production-trigger-1", "https://www.example.test");

  expect(requests).toEqual([
    {
      method: "PATCH",
      url: "https://api.cloudflare.com/client/v4/accounts/account-1/builds/triggers/production-trigger-1/environment_variables",
      body: JSON.stringify({ SITE: { value: "https://www.example.test", is_secret: false } }),
    },
    {
      method: "GET",
      url: "https://api.cloudflare.com/client/v4/accounts/account-1/builds/triggers/production-trigger-1/environment_variables",
      body: null,
    },
  ]);
});

test("REST DNS record primitives preserve ttl and use typed mutation endpoints", async () => {
  const requests: Array<{ method: string; url: string; body: string | null }> = [];
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    const request = { method: init?.method ?? "GET", url: String(url), body: init?.body === undefined ? null : String(init.body) };
    requests.push(request);
    if (request.url.includes("/dns_records?")) {
      return new Response(JSON.stringify({
        success: true,
        result: [{ id: "dns-1", name: "www.example.test", type: "CNAME", content: "fixture-site.tamdoma.workers.dev", proxied: true, ttl: 300, meta: { source: "provider" }, created_on: "2026-07-11T00:00:00Z" }],
      }), { status: 200 });
    }
    if (request.method === "DELETE") return new Response(JSON.stringify({ success: true, result: { id: "dns-1" } }), { status: 200 });
    if (request.method === "POST") {
      return new Response(JSON.stringify({
        success: true,
        result: { id: "dns-2", name: "www.example.test", type: "CNAME", content: "fixture-site.tamdoma.workers.dev", proxied: true, ttl: 300, meta: { source: "provider" }, created_on: "2026-07-11T00:00:00Z" },
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1, message: "unexpected request" }] }), { status: 500 });
  });
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);

  await expect(client.dnsRecords("zone-1", "www.example.test")).resolves.toEqual([{
    id: "dns-1",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  }]);
  await expect(client.deleteDnsRecord("zone-1", "dns-1")).resolves.toBe("dns-1");
  await expect(client.createDnsRecord("zone-1", {
    id: "dns-1",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  })).resolves.toEqual({
    id: "dns-2",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  });
  expect(requests.map((request) => ({ method: request.method, url: request.url }))).toEqual([
    { method: "GET", url: "https://api.cloudflare.com/client/v4/zones/zone-1/dns_records?name=www.example.test" },
    { method: "DELETE", url: "https://api.cloudflare.com/client/v4/zones/zone-1/dns_records/dns-1" },
    { method: "POST", url: "https://api.cloudflare.com/client/v4/zones/zone-1/dns_records" },
  ]);
  expect(JSON.parse(requests[2].body ?? "{}")).toEqual({
    type: "CNAME",
    name: "www.example.test",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  });
});

test("REST DNS record mutation failures redact token-bearing response bodies", async () => {
  globalThis.fetch = fixtureFetch(async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 1000, message: "super-secret-workers-token rejected" }],
    }), { status: 200 }));
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);

  await expect(client.deleteDnsRecord("zone-1", "dns-1")).rejects.toThrow("<redacted>");
  await expect(client.deleteDnsRecord("zone-1", "dns-1")).rejects.not.toThrow("super-secret-workers-token");
  await expect(client.createDnsRecord("zone-1", {
    id: "dns-1",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  })).rejects.toThrow("<redacted>");
  await expect(client.createDnsRecord("zone-1", {
    id: "dns-1",
    name: "www.example.test",
    type: "CNAME",
    content: "fixture-site.tamdoma.workers.dev",
    proxied: true,
    ttl: 300,
  })).rejects.not.toThrow("super-secret-workers-token");
});

test("REST canonical redirect skips mutation when only the canonical host exists", async () => {
  let fetches = 0;
  globalThis.fetch = fixtureFetch(async () => {
    fetches += 1;
    return new Response("{}", { status: 500 });
  });
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  const status = await client.createCanonicalRedirect({
    _schema_version: "4.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      artifact_authority: { mode: "canonical_build_closure", finalizer_contract_version: "1.0.0" },
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  }, "zone-1");
  expect(status).toBe("skipped_no_redirect_hosts");
  expect(fetches).toBe(0);
});

test("REST canonical redirect sends only rules for populated redirect hosts", async () => {
  let canonicalRedirectBody = "";
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    const request = { method: init?.method ?? "GET", url: String(url), body: init?.body };
    if (request.url.endsWith("/rulesets/phases/http_request_dynamic_redirect/entrypoint")) {
      canonicalRedirectBody = request.body as string;
      return new Response(JSON.stringify({ success: true, result: { id: "redirect-1" } }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1000, message: request.url }] }), { status: 500 });
  });
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  const status = await client.createCanonicalRedirect({
    _schema_version: "4.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      artifact_authority: { mode: "canonical_build_closure", finalizer_contract_version: "1.0.0" },
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test", "example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  }, "zone-1");
  const body = JSON.parse(canonicalRedirectBody) as {
    rules: [{
      action: string;
      action_parameters: {
        from_value: {
          status_code: number;
          target_url: { expression: string };
          preserve_query_string: boolean;
        };
      };
      expression: string;
      description: string;
      enabled: boolean;
    }];
  };
  expect(Object.keys(body)).toEqual(["rules"]);
  expect(body.rules[0]).toEqual({
    action: "redirect",
    action_parameters: {
      from_value: {
        status_code: 301,
        target_url: { expression: 'concat("https://www.example.test", http.request.uri.path)' },
        preserve_query_string: true,
      },
    },
    expression: 'http.host eq "example.test"',
    description: "Redirect example.test to www.example.test",
    enabled: true,
  });
  expect(status).toBe("redirect-1");
});

test("REST cert-pack 403 returns terminal diagnostic without changing other REST failures", async () => {
  globalThis.fetch = fixtureFetch(async () =>
    new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 9109, message: "permission denied" }] }), { status: 403 }));
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.listCertificatePacks("zone-1")).resolves.toEqual({ status: "permission_missing" });
  await expect(client.dnsRecords("zone-1", "www.example.test")).rejects.toThrow("BUILDS_CONNECTION_FAILED");
});

test("REST live mode maps missing GitHub App setup to a prerequisite halt", async () => {
  globalThis.fetch = fixtureFetch(async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 1000, message: "repository not connected" }],
    }), { status: 200 }));
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.connectRepository({
    _schema_version: "4.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      artifact_authority: { mode: "canonical_build_closure", finalizer_contract_version: "1.0.0" },
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  })).rejects.toThrow("GITHUB_APP_NOT_CONNECTED");
});

test("REST trigger failures use the Builds trigger halt", async () => {
  globalThis.fetch = fixtureFetch(async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 2000, message: "trigger failed" }],
    }), { status: 200 }));
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.triggerBuild("trigger-1", "main", "0123456789abcdef0123456789abcdef01234567")).rejects.toThrow("BUILDS_TRIGGER_FAILED");
});

test("REST build polling normalizes Cloudflare build_outcome", async () => {
  const bodies = [
    { success: true, result: { status: "initializing", build_outcome: null } },
    { success: true, result: { status: "running", build_outcome: null } },
    { success: true, result: { status: "stopped", build_outcome: "success" } },
    { success: true, result: { status: "stopped", build_outcome: "fail" } },
    { success: true, result: { status: "stopped", build_outcome: "cancelled" } },
  ];
  globalThis.fetch = fixtureFetch(async () =>
    new Response(JSON.stringify(bodies.shift()), { status: 200 }));
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.buildStatus("build-1")).resolves.toBe("pending");
  await expect(client.buildStatus("build-1")).resolves.toBe("pending");
  await expect(client.buildStatus("build-1")).resolves.toBe("success");
  await expect(client.buildStatus("build-1")).resolves.toBe("failed");
  await expect(client.buildStatus("build-1")).resolves.toBe("canceled");
});

test("GitHub REST resolves the REST numeric repo id, not the GraphQL node id", async () => {
  const requests: Array<{ url: string; version: string | null }> = [];
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    const headers = new Headers(init?.headers);
    requests.push({ url: String(url), version: headers.get("X-GitHub-Api-Version") });
    return new Response(JSON.stringify({ id: 987654, node_id: "R_kgDOfixture", full_name: "tamdoma/fixture-site" }), { status: 200 });
  });

  const client = createGithubRestClient("super-secret-github-token", false, async () => {});
  await expect(client.resolveRepoId("tamdoma", "fixture-site")).resolves.toBe("987654");
  expect(requests).toEqual([{ url: "https://api.github.com/repos/tamdoma/fixture-site", version: "2022-11-28" }]);
});

test("GitHub REST resolve failures redact token-bearing response bodies", async () => {
  globalThis.fetch = fixtureFetch(async () =>
    new Response(JSON.stringify({ message: "super-secret-github-token is invalid" }), { status: 401 }));

  const client = createGithubRestClient("super-secret-github-token", false, async () => {});
  await expect(client.resolveRepoId("tamdoma", "fixture-site")).rejects.toThrow("<redacted>");
  await expect(client.resolveRepoId("tamdoma", "fixture-site")).rejects.not.toThrow("super-secret-github-token");
});

test("GitHub REST create returns the verified read-back repo id", async () => {
  const requests: Array<{ method: string; url: string }> = [];
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    const request = { method: init?.method ?? "GET", url: String(url) };
    requests.push(request);
    if (request.url === "https://api.github.com/users/tamdoma") {
      return new Response(JSON.stringify({ type: "Organization" }), { status: 200 });
    }
    if (request.url === "https://api.github.com/orgs/tamdoma/repos") {
      return new Response(JSON.stringify({ id: 111111, full_name: "tamdoma/fixture-site" }), { status: 201 });
    }
    if (request.url === "https://api.github.com/repos/tamdoma/fixture-site") {
      return new Response(JSON.stringify({ id: 987654, full_name: "tamdoma/fixture-site" }), { status: 200 });
    }
    return new Response(JSON.stringify({ message: "unexpected request" }), { status: 500 });
  });

  const client = createGithubRestClient("super-secret-github-token", false, async () => {});
  await expect(client.createRepo("tamdoma", "fixture-site", "private")).resolves.toBe("987654");
  expect(requests).toEqual([
    { method: "GET", url: "https://api.github.com/users/tamdoma" },
    { method: "POST", url: "https://api.github.com/orgs/tamdoma/repos" },
    { method: "GET", url: "https://api.github.com/repos/tamdoma/fixture-site" },
  ]);
});

test("transport resolution prefers a matching live origin without reading a token", async () => {
  process.env.GITHUB_REPO_TOKEN = "";
  const calls: string[][] = [];
  const remote = await resolveTransportRemote({
    account: { github_token_env: "GITHUB_REPO_TOKEN" },
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    git: async (args) => {
      calls.push(args);
      if (args[0] === "remote") return { exit_code: 0, stdout: "git@github.com:tamdoma/fixture-site.git\n", stderr: "" };
      return { exit_code: 0, stdout: "head\trefs/heads/main\n", stderr: "" };
    },
  });
  expect(remote).toEqual({ mode: "configured", name: "origin" });
  expect(calls).toEqual([
    ["remote", "get-url", "origin"],
    ["ls-remote", "--heads", "origin", "main"],
  ]);
  const pushCalls: string[][] = [];
  await pushProductionBranch({
    project_root: ".",
    production_branch: "main",
    remote,
    dry_run: false,
    git: async (args) => {
      pushCalls.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "head\n", stderr: "" };
      return { exit_code: 0, stdout: "head\trefs/heads/main\n", stderr: "" };
    },
  });
  expect(JSON.stringify(pushCalls)).not.toContain("x-access-token");
});

test("matching configured transport does not register an available override token", async () => {
  process.env.GITHUB_REPO_TOKEN = "configured-unused-override";
  await resolveTransportRemote({
    account: { github_token_env: "GITHUB_REPO_TOKEN" },
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    git: async (args) => args[0] === "remote"
      ? { exit_code: 0, stdout: "https://github.com/tamdoma/fixture-site.git\n", stderr: "" }
      : { exit_code: 0, stdout: "head\trefs/heads/main\n", stderr: "" },
  });
  expect(redact("configured-unused-override")).toBe("configured-unused-override");
});

test("transport resolution uses and redacts the token only after origin liveness fails", async () => {
  process.env.GITHUB_REPO_TOKEN = "unique-transport-token";
  const remote = await resolveTransportRemote({
    account: { github_token_env: "GITHUB_REPO_TOKEN" },
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    git: async (args) => args[0] === "remote"
      ? { exit_code: 0, stdout: "https://github.com/tamdoma/fixture-site.git\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "ambient authentication failed" },
  });
  await expect(pushProductionBranch({
    project_root: ".",
    production_branch: "main",
    remote,
    dry_run: false,
    git: async (args) => args[0] === "rev-parse"
      ? { exit_code: 0, stdout: "local-head\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "remote rejected unique-transport-token" },
  })).rejects.toThrow("remote rejected <redacted>");
});

test("transport resolution rejects a wrong origin and targets the configured repository with the token", async () => {
  const calls: string[][] = [];
  const remote = await resolveTransportRemote({
    account: { github_token: "override-token" },
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    git: async () => ({ exit_code: 0, stdout: "https://github.com/tamdoma/wrong-site.git\n", stderr: "" }),
  });
  await pushProductionBranch({
    project_root: ".",
    production_branch: "main",
    remote,
    dry_run: false,
    git: async (args) => {
      calls.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "", stderr: "" };
      return { exit_code: 0, stdout: "pushed", stderr: "" };
    },
  });
  const push = calls.find((args) => args[0] === "push");
  expect(push?.[1]).toContain("github.com/tamdoma/fixture-site.git");
  expect(push?.[1]).not.toBe("origin");
});

test("transport resolution reports both unavailable authority routes", async () => {
  delete process.env.GITHUB_REPO_TOKEN;
  registerSecret("raw-transport-token");
  try {
    await resolveTransportRemote({
      account: { github_token_env: "GITHUB_REPO_TOKEN" },
      owner: "tamdoma",
      name: "fixture-site",
      project_root: ".",
      production_branch: "main",
      git: async (args) => args[0] === "remote"
        ? { exit_code: 0, stdout: "https://github.com/tamdoma/fixture-site.git\n", stderr: "" }
        : { exit_code: 1, stdout: "", stderr: "credential helper unavailable: raw-transport-token" },
    });
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect(error).toMatchObject({
      code: "GITHUB_PUSH_FAILED",
      context: { attempted_mode: "configured", stderr: "credential helper unavailable: <redacted>" },
    });
    expect((error as Error).message).toContain("push and remote-read access to tamdoma/fixture-site");
    expect((error as Error).message).toContain("credential helper or interactive login");
    expect((error as Error).message).toContain("github_token_env");
    expect(JSON.stringify(error)).not.toContain("raw-transport-token");
    return;
  }
  throw new Error("expected transport resolution to halt");
});

test("repo provisioning prefers matching ambient transport while REST keeps the API token", async () => {
  const requests: Array<{ authorization: string | null; url: string }> = [];
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    requests.push({ authorization: new Headers(init?.headers).get("authorization"), url: String(url) });
    return new Response(JSON.stringify({ id: 987654, full_name: "tamdoma/fixture-site" }), { status: 200 });
  });
  const gitCalls: string[][] = [];
  let remoteReads = 0;
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "rest-api-token",
    dry_run: false,
    git: async (args) => {
      gitCalls.push(args);
      if (args[0] === "remote") return { exit_code: 0, stdout: "https://github.com/tamdoma/fixture-site.git\n", stderr: "" };
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") {
        remoteReads += 1;
        return { exit_code: 0, stdout: remoteReads === 1 ? "probe-head\trefs/heads/main\n" : "", stderr: "" };
      }
      return { exit_code: 0, stdout: "pushed", stderr: "" };
    },
  });
  expect(result).toEqual({ repo_id: "987654", created: false, pushed: true });
  expect(requests).toEqual([{ authorization: "Bearer rest-api-token", url: "https://api.github.com/repos/tamdoma/fixture-site" }]);
  expect(gitCalls.find((args) => args[0] === "push")?.[1]).toBe("origin");
});

test("review_deploy transport preflight failure leaves configuration and commit inputs unchanged", async () => {
  const fixture = await createFixture("review-deploy-transport-preflight");
  await prepareReviewDeployFixture(fixture);
  delete process.env.GITHUB_REPO_TOKEN;
  const wranglerConfigPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  const projectConfigBefore = await readFile(fixture.projectConfigPath, "utf8");
  const wranglerConfigBefore = await readFile(wranglerConfigPath, "utf8");
  const events: string[] = [];
  await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
    ...successfulReviewDependencies(events),
    resolveTransportRemote: async (input) => await resolveTransportRemote({
      ...input,
      git: async (args) => args[0] === "remote"
        ? { exit_code: 0, stdout: "https://github.com/tamdoma/fixture-site.git\n", stderr: "" }
        : { exit_code: 1, stdout: "", stderr: "credential helper unavailable" },
    }),
  })).rejects.toThrow("GITHUB_PUSH_FAILED");
  expect(await readFile(fixture.projectConfigPath, "utf8")).toBe(projectConfigBefore);
  expect(await readFile(wranglerConfigPath, "utf8")).toBe(wranglerConfigBefore);
  expect(events).toEqual([]);
});

test("repo provisioning refuses user-owner create when the token user differs", async () => {
  const requests: Array<{ method: string; url: string }> = [];
  const gitArgs: string[][] = [];
  globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
    const request = { method: init?.method ?? "GET", url: String(url) };
    requests.push(request);
    if (request.url === "https://api.github.com/repos/tamdoma/fixture-site") {
      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }
    if (request.url === "https://api.github.com/users/tamdoma") {
      return new Response(JSON.stringify({ type: "User" }), { status: 200 });
    }
    if (request.url === "https://api.github.com/user") {
      return new Response(JSON.stringify({ login: "different-user" }), { status: 200 });
    }
    return new Response(JSON.stringify({ message: "unexpected request" }), { status: 500 });
  });

  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    policy: { mode: "create-then-read-id", visibility: "private" },
    git: async (args) => {
      gitArgs.push(args);
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  })).rejects.toThrow("GITHUB_REPO_CREATE_FAILED");

  expect(requests).toEqual([
    { method: "GET", url: "https://api.github.com/repos/tamdoma/fixture-site" },
    { method: "GET", url: "https://api.github.com/users/tamdoma" },
    { method: "GET", url: "https://api.github.com/user" },
  ]);
  expect(gitArgs).toEqual([]);
});

test("repo provisioning creates an absent repo and performs the initial production push", async () => {
  const gitArgs: string[][] = [];
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    policy: { mode: "create-then-read-id", visibility: "private" },
    client: {
      getRepo: async () => null,
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      gitArgs.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "", stderr: "" };
      if (args[0] === "push") return { exit_code: 0, stdout: "pushed", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  });

  expect(result).toEqual({ repo_id: "987654", created: true, pushed: true });
  expect(gitArgs.map((args) => args[0])).toEqual(["remote", "rev-parse", "ls-remote", "push"]);
  expect(JSON.stringify(gitArgs)).not.toContain("--force");
  expect(JSON.stringify(gitArgs)).not.toContain("--force-with-lease");
});

test("repo provisioning treats an already-current existing repo as an idempotent no-op", async () => {
  const gitArgs: string[][] = [];
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      gitArgs.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "local-head\trefs/heads/main\n", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  });

  expect(result).toEqual({ repo_id: "987654", created: false, pushed: false });
  expect(gitArgs.map((args) => args[0])).toEqual(["remote", "rev-parse", "ls-remote"]);
});

test("repo provisioning fast-forwards an existing repo when local HEAD is strictly ahead", async () => {
  const gitArgs: string[][] = [];
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      gitArgs.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "remote-head\trefs/heads/main\n", stderr: "" };
      if (args[0] === "merge-base") return { exit_code: 0, stdout: "", stderr: "" };
      if (args[0] === "push") return { exit_code: 0, stdout: "pushed", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  });

  expect(result).toEqual({ repo_id: "987654", created: false, pushed: true });
  expect(gitArgs.map((args) => args[0])).toEqual(["remote", "rev-parse", "ls-remote", "merge-base", "push"]);
  expect(JSON.stringify(gitArgs)).not.toContain("--force");
  expect(JSON.stringify(gitArgs)).not.toContain("--force-with-lease");
});

test("repo provisioning refuses diverged remote production branches", async () => {
  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "remote-head\trefs/heads/main\n", stderr: "" };
      if (args[0] === "merge-base") return { exit_code: 1, stdout: "", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  })).rejects.toThrow("GITHUB_PUSH_FAILED");
});

test("repo provisioning redacts token-bearing spawned git output", async () => {
  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "unique-git-output-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => args[0] === "rev-parse"
      ? { exit_code: 0, stdout: "local-head\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "remote rejected unique-git-output-token" },
  })).rejects.toThrow("remote rejected <redacted>");
  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "unique-git-output-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => args[0] === "rev-parse"
      ? { exit_code: 0, stdout: "local-head\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "remote rejected unique-git-output-token" },
  })).rejects.not.toThrow("unique-git-output-token");
});

test("deploy error schema halt enum matches runtime halt codes", async () => {
  const { HALT_CODES } = await import("../scripts/libraries/halt-codes");
  const quickref = await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "kit", "quickref.md"), "utf8");
  expect(deployErrorSchema.properties.error_code.enum.sort()).toEqual([...HALT_CODES].sort());
  for (const code of HALT_CODES) expect(quickref).toContain(code);
  expect(validateWithSchema(deployErrorSchema, {
    _schema_version: "1.2.0",
    error_code: "CONFIG_SYNC_SMOKE_REQUIRED",
    error_message: "CONFIG_SYNC_SMOKE_REQUIRED: go_live requires recorded config-sync smoke evidence before external mutation",
    phase: "validation/preflight",
    _deploy_run_id: "go-live-1",
    iso_timestamp: "2026-06-11T00:00:00.000Z",
    build_uuid: "build-1",
  })).toBe(true);
  expect(validateWithSchema(deployLogSchema, {
    _schema_version: "2.0.0",
    _deploy_run_id: "go-live-1",
    deploy_action: "go_live",
    dry_run: true,
    durability_model: "config_declared",
    worker_name: "fixture-site",
    custom_domains: ["www.example.test"],
    canonical_host: "www.example.test",
    dns_preview: [{ hostname: "www.example.test", zone_id: "zone-1", action: "attach_worker_custom_domain", deleted_records: [], preserved_records: [] }],
    cutover_summary: { deleted_records: [], preserved_records: [] },
    custom_domain_results: [{ hostname: "www.example.test", status: "dry_run_config_declared" }],
    canonical_redirect_status: "skipped_no_redirect_hosts",
    old_url_check: "skipped (dry run)",
    liveness_check: { skipped: true, reason: "dry_run" },
    csp_served_policy: { skipped: true, reason: "dry_run" },
    media: { status: "not-checked", reason: "dry_run" },
    iso_timestamp: "2026-06-11T00:00:00.000Z",
  })).toBe(true);
  expect(validateWithSchema(deployErrorSchema, {
    _schema_version: "1.2.0",
    error_code: "WORKERS_DEV_LIVENESS_FAILED",
    error_message: "WORKERS_DEV_LIVENESS_FAILED: failed to fetch https://fixture-site.tamdoma.workers.dev/",
    phase: "validation/workers-dev-liveness",
    _deploy_run_id: "bring-up-1",
    iso_timestamp: "2026-06-11T00:00:00.000Z",
    recovery: {
      readback_status: "not_attempted_recorded_state_primary",
      worker_tag: "worker-tag-1",
      repo_connection_uuid: "repo-connection-1",
      build_token_uuid: "build-token-1",
      production_trigger_uuid: "production-trigger-1",
      preview_trigger_uuid: "preview-trigger-1",
      first_build_uuid: "build-1",
    },
  })).toBe(true);
});

test("deploy error schema remains closed to unknown top-level properties", () => {
  expect(validateWithSchema(deployErrorSchema, {
    _schema_version: "1.2.0",
    error_code: "INVALID_CONFIG",
    error_message: "invalid",
    phase: "validation/preflight",
    _deploy_run_id: "prep-1",
    iso_timestamp: "2026-06-11T00:00:00.000Z",
    unknown_property: true,
  })).toBe(false);
});

test("prep resolves marker-rooted handoff paths to repo-rooted absolute paths", async () => {
  const base = fixturePaths("prep-marker-rooted");
  const tempRoot = path.join(base.root, ".temp");
  const fixture = {
    ...base,
    projectRoot: path.join(tempRoot, "project", "website"),
    prepHandoffPath: path.join(tempRoot, "prep-handoff.json"),
    logsDir: path.join(tempRoot, "logs"),
  };
  await rm(fixture.root, { recursive: true, force: true });
  await materializeArtifactAuthorityProject(fixture.projectRoot);
  await writeFixtureRegistry(fixture.registryPath);
  await writePrepFixtureHandoff(fixture);
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as {
    inputs: { repo_subdirectory?: string; output_dir: string; project_root: string; project_config_path: string };
    outputs: { log_path: string };
  };
  handoff.inputs.repo_subdirectory = "website";
  handoff.inputs.output_dir = "website/dist";
  handoff.inputs.project_root = "/.temp/project/website";
  handoff.inputs.project_config_path = "/.spec/workspaces/website/infrastructure/deploy.yaml";
  handoff.outputs.log_path = "/.temp/logs/prep.log";
  await writeJson(fixture.prepHandoffPath, handoff);

  await runPrep("/.temp/prep-handoff.json");

  const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as {
    assets: { directory: string };
  };
  expect(wranglerConfig.assets.directory).toBe("dist");
  expect(existsSync(fixture.projectConfigPath)).toBe(true);
});

test("prep rejects native absolute project_root as INVALID_HANDOFF", async () => {
  const fixture = await createFixture("prep-native-absolute");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as {
    inputs: { project_root: string };
  };
  handoff.inputs.project_root = "/etc/deploy-path-repro";
  await writeJson(fixture.prepHandoffPath, handoff);

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });

  const quotedFixture = await createFixture("prep-native-absolute-quoted");
  const quotedHandoff = JSON.parse(await readFile(quotedFixture.prepHandoffPath, "utf8")) as {
    inputs: { project_root: string };
  };
  quotedHandoff.inputs.project_root = '"/etc/deploy-path-repro"';
  await writeJson(quotedFixture.prepHandoffPath, quotedHandoff);

  await expect(runPrep(repoRelativePath(quotedFixture.prepHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });
});

type EmdashFakeState = { d1Created: boolean; kvCreated: boolean; r2Created: boolean };

const EMDASH_FIXTURE_IDS = {
  d1_database_id: "d1-uuid-1",
  session_kv_id: "kv-id-1",
  worker_tag: "worker-tag-1",
  media_bucket_name: "fixture-site-emdash-media",
} as const;

type EmdashSpawnCall = { cmd: string[]; cwd: string; env: Record<string, string | undefined> };

const writeEmdashPrepHandoff = async (fixture: Fixture): Promise<void> => {
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as {
    inputs: Record<string, unknown>;
  };
  handoff.inputs.runtime = "emdash";
  handoff.inputs.emdash_placement = { mode: "smart" };
  handoff.inputs.emdash_alert_inbox = "alerts@example.test";
  handoff.inputs.emdash_location = "wnam";
  await writeJson(fixture.prepHandoffPath, handoff);
};

const writeEmdashWorkerEntry = async (projectRoot: string): Promise<void> => {
  await mkdir(path.join(projectRoot, "src"), { recursive: true });
  await writeFile(path.join(projectRoot, "src", "worker.ts"), "export default { fetch: () => new Response('ok') };\n");
};

const writeEmdashDeployedReceipt = async (projectRoot: string): Promise<void> => {
  await mkdir(path.join(projectRoot, ".wrangler", "deploy"), { recursive: true });
  await writeFile(
    path.join(projectRoot, ".wrangler", "deploy", "config.json"),
    JSON.stringify({ configPath: "../../dist/server/wrangler.json" }),
  );
  await mkdir(path.join(projectRoot, "dist", "server"), { recursive: true });
  await writeFile(path.join(projectRoot, "dist", "server", "wrangler.json"), JSON.stringify({
    main: "entry.mjs",
    d1_databases: [{ binding: "DB", database_id: EMDASH_FIXTURE_IDS.d1_database_id }],
    kv_namespaces: [{ binding: "SESSION", id: EMDASH_FIXTURE_IDS.session_kv_id }],
    r2_buckets: [{ binding: "MEDIA", bucket_name: EMDASH_FIXTURE_IDS.media_bucket_name }],
    images: { binding: "IMAGES" },
    send_email: [{ name: "EMAIL" }],
  }));
  await writeFile(path.join(projectRoot, "dist", "server", "entry.mjs"), "export default {};\n");
};

const writeEmdashRegistry = async (fixture: Fixture): Promise<void> => {
  const registry = load(await readFile(fixture.registryPath, "utf8")) as DeployAccountsRegistry;
  registry.accounts[0].emdash = {
    email_sender_domain_env: "EMDASH_FIXTURE_SENDER_DOMAIN",
    worker_secret_envs: ["EMDASH_FIXTURE_CLIENT_ID", "EMDASH_FIXTURE_CLIENT_SECRET"],
  };
  await writeYaml(fixture.registryPath, registry);
};

const setEmdashEnv = (): void => {
  process.env.EMDASH_FIXTURE_SENDER_DOMAIN = "mail.example.test";
  process.env.EMDASH_FIXTURE_CLIENT_ID = "emdash-client-id-fixture";
  process.env.EMDASH_FIXTURE_CLIENT_SECRET = "emdash-client-secret-fixture";
};

const prepareEmdashBringUpFixture = async (fixture: Fixture): Promise<void> => {
  await writeEmdashPrepHandoff(fixture);
  await writeEmdashWorkerEntry(fixture.projectRoot);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await writeEmdashDeployedReceipt(fixture.projectRoot);
  await writeEmdashRegistry(fixture);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.builds = { ...config.builds, repo_connection_uuid: "repo-connection-1", production_trigger_uuid: "production-trigger-1", preview_trigger_uuid: "preview-trigger-1" };
  await writeYaml(fixture.projectConfigPath, config);
  const bringUpHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete bringUpHandoff.inputs.dry_run;
  await writeJson(fixture.bringUpHandoffPath, bringUpHandoff);
};

const emdashBringUpClient = (state: EmdashFakeState, events: string[]): CfRestClient => ({
  ...createRollbackClient([], [], [], "active"),
  accountSubscriptions: async () => {
    events.push("subscriptions");
    return [
      { rate_plan: { id: "workers_paid" }, product: { name: "prod_workers" }, state: "Paid" },
      { rate_plan: { id: "images_5m" }, product: { name: "prod_stream" }, state: "Paid" },
    ];
  },
  listWorkerScripts: async () => {
    events.push("scripts");
    return [{ id: "fixture-site", tag: EMDASH_FIXTURE_IDS.worker_tag }];
  },
  listD1Databases: async () => {
    events.push("list-d1");
    return state.d1Created
      ? [{ uuid: EMDASH_FIXTURE_IDS.d1_database_id, name: "fixture-site-emdash" }]
      : [];
  },
  listKvNamespaces: async () => {
    events.push("list-kv");
    return state.kvCreated
      ? [{ id: EMDASH_FIXTURE_IDS.session_kv_id, title: "fixture-site-emdash-session" }]
      : [];
  },
  listR2Buckets: async () => {
    events.push("list-r2");
    return state.r2Created ? [{ name: EMDASH_FIXTURE_IDS.media_bucket_name }] : [];
  },
  listAccessApps: async () => {
    events.push("list-access-apps");
    return [];
  },
  listAccessServiceTokens: async () => {
    events.push("list-access-tokens");
    return [];
  },
  zoneByName: async (name) => {
    events.push("zone:" + name);
    return "zone-sender-1";
  },
  listEmailSendingSubdomains: async () => {
    events.push("email-subdomains");
    return [{ name: "mail.example.test", enabled: true }];
  },
  deleteBuildTrigger: async (uuid) => {
    events.push("delete-trigger:" + uuid);
  },
  setTriggerBuildVariables: async (_uuid, vars) => {
    events.push("set-vars:" + Object.keys(vars).sort().join(","));
    return Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, { value }]));
  },
  setTriggerBuildVariableEntries: async (_uuid, entries) => {
    events.push("set-vars:" + Object.keys(entries).sort().join(","));
    return Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, { value: entry.is_secret ? null : entry.value, is_secret: entry.is_secret }]));
  },
  workerSettings: async () => {
    events.push("settings");
    return {
      vars: { EMDASH_SITE_URL: "https://fixture-site.tamdoma.workers.dev" },
      bindings: [{ type: "send_email", name: "EMAIL" }],
    };
  },
  triggerBuild: async () => {
    events.push("trigger-build");
    return "build-1";
  },
  buildStatus: async () => {
    events.push("build-status");
    return "success";
  },
  buildCommit: async () => "commit-sha-1",
});

const installEmdashSpawnStub = async (
  state: EmdashFakeState,
  calls: EmdashSpawnCall[],
  onCall?: (call: EmdashSpawnCall) => void,
  options?: { select?: CaseSelector; inject?: Inject },
): Promise<void> => {
  const select = options?.select ?? { default: "p3-kv-create", byPattern: { deploy: "p3-deploy" } };
  const wranglerVersion = (await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "data", "wrangler-emdash-version.txt"), "utf8")).trim();
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
    const cmd = Array.isArray(input) ? [...input] : [...input.cmd];
    const cwd = Array.isArray(input) ? "" : String(input.cwd ?? "");
    const env = (Array.isArray(input) ? undefined : input.env) as Record<string, string | undefined>;
    const call = { cmd, cwd, env };
    calls.push(call);
    onCall?.(call);
    const isWrangler = (cmd[0] ?? "").endsWith("wrangler");
    const args = isWrangler ? cmd.slice(1).join(" ") : "";
    if (isWrangler && args === "d1 create fixture-site-emdash --location wnam") state.d1Created = true;
    if (isWrangler && args === "kv namespace create fixture-site-emdash-session") state.kvCreated = true;
    if (isWrangler && args === "r2 bucket create fixture-site-emdash-media") state.r2Created = true;
    if (isWrangler) {
      const spec = { cmd, stdin: Array.isArray(input) ? undefined : input.stdin };
      return wranglerProc(wranglerAnswer(spec, WRANGLER_EMDASH_PIN, select, options?.inject));
    }
    return {
      stdout: streamFrom(cmd.includes("--version") ? `${wranglerVersion}\n` : "{}"), // unrecorded: bun version and build argv keep the typed answers
      stderr: streamFrom(""),
      exited: Promise.resolve(0),
    } as ReturnType<typeof Bun.spawn>;
  }) as typeof Bun.spawn;
};

const installEmdashFetchStub = (): void => {
  globalThis.fetch = fixtureFetch(async (input) => {
    const url = String(input);
    if (url === "https://fixture-site.tamdoma.workers.dev/") {
      return new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    }
    if (url === "https://fixture-site.tamdoma.workers.dev/_emdash/admin/setup") {
      return new Response("<html><title>emdash setup</title></html>", { status: 200 });
    }
    throw new Error("unexpected fetch " + url);
  });
};

describe("emdash prep", () => {
  test("halts EMDASH_ENTRY_PROOF_FAILED when src/worker.ts is missing", async () => {
    const fixture = await createFixture("emdash-prep-missing-entry");
    await writeEmdashPrepHandoff(fixture);

    await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
      code: "EMDASH_ENTRY_PROOF_FAILED",
      phase: "validation/emdash-entry-proof",
    });
    expect(existsSync(fixture.projectConfigPath)).toBe(false);
    expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
    expect(existsSync(path.join(fixture.projectRoot, "public", "_headers"))).toBe(false);
  });

  test("passes on a no-finalizer tree writing no _headers and no wrangler.jsonc", async () => {
    const fixture = await createFixture("emdash-prep");
    await writeEmdashPrepHandoff(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await rm(path.join(fixture.projectRoot, "astro.config.mjs"));
    await rm(path.join(fixture.projectRoot, "sitemap-finalizer.cjs"));

    const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

    expect(evidence.wrangler_config_path).toBeUndefined();
    expect(evidence.forbidden_routing_keys_present).toEqual([]);
    expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
    expect(existsSync(path.join(fixture.projectRoot, "public", "_headers"))).toBe(false);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
    expect(config.worker.runtime).toBe("emdash");
    expect(config.worker.emdash?.placement).toEqual({ mode: "smart" });
    expect(config.worker.emdash?.alert_inbox).toBe("alerts@example.test");
    expect(config.worker.artifact_authority).toEqual({ mode: "canonical_build_closure" });
    expect(config.worker.emdash?.resources).toBeUndefined();
    expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(true);
  });

  test("emdash prep turns a preserved review block's mode off keeping other fields, and absent stays absent", async () => {
    for (const seed of ["on", "off", "absent"] as const) {
      const fixture = await createFixture("emdash-prep-review-" + seed);
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      if (seed !== "absent") {
        const seeded = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
        await writeYaml(fixture.projectConfigPath, {
          ...seeded,
          review: { mode: seed, wrapper_path: "lens-review-worker.mjs", probe_evidence_path: "logs/review-probe.json" },
        });
      }
      await writeEmdashPrepHandoff(fixture);
      await writeEmdashWorkerEntry(fixture.projectRoot);
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
      expect(config.worker.runtime).toBe("emdash");
      if (seed === "absent") {
        expect(config.review).toBeUndefined();
      } else {
        expect(config.review).toEqual({
          mode: "off",
          wrapper_path: "lens-review-worker.mjs",
          probe_evidence_path: "logs/review-probe.json",
        });
      }
    }
  });

  test("project schema rejects runtime emdash without worker.emdash", async () => {
    const fixture = await createFixture("emdash-prep-schema-block");
    await writeEmdashPrepHandoff(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const { emdash: _dropped, ...workerWithoutEmdash } = config.worker;
    expect(validateWithSchema(projectDeploySchema, { ...config, worker: workerWithoutEmdash })).toBe(false);
  });

  const installPrepVersionSpawnStub = async (): Promise<void> => {
    Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
      const cmd = (Array.isArray(input) ? input : input.cmd).map(String);
      if ((cmd[0] ?? "").endsWith("wrangler")) return wranglerProc(wranglerAnswer({ cmd }, WRANGLER_EMDASH_PIN));
      return {
        stdout: streamFrom("0.0.0\n"), // unrecorded: bun version fake
        stderr: streamFrom(""),
        exited: Promise.resolve(0),
      } as ReturnType<typeof Bun.spawn>;
    }) as typeof Bun.spawn;
  };

  test("halts INVALID_CONFIG naming a missing emdash_placement and a missing emdash_alert_inbox", async () => {
    for (const member of ["emdash_placement", "emdash_alert_inbox"]) {
      const fixture = await createFixture("emdash-prep-missing-" + member);
      await writeEmdashPrepHandoff(fixture);
      await writeEmdashWorkerEntry(fixture.projectRoot);
      const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: Record<string, unknown> };
      delete handoff.inputs[member];
      await writeJson(fixture.prepHandoffPath, handoff);
      await installPrepVersionSpawnStub();

      const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
        () => { throw new Error("expected invalid config halt"); },
        (reason) => reason as DeployHalt,
      );
      expect(error).toBeInstanceOf(DeployHalt);
      expect(error).toMatchObject({ code: "INVALID_CONFIG", phase: "validation/preflight" });
      expect(error.context.member).toBe(member);
    }
  });

  test("halts INVALID_CONFIG when packageManager bun does not match the running bun", async () => {
    const fixture = await createFixture("emdash-prep-bun-mismatch");
    await writeEmdashPrepHandoff(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    const packageJson = JSON.parse(await readFile(path.join(fixture.projectRoot, "package.json"), "utf8")) as Record<string, unknown>;
    await writeJson(path.join(fixture.projectRoot, "package.json"), { ...packageJson, packageManager: "bun@9.9.9" });
    await installPrepVersionSpawnStub();

    const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
      () => { throw new Error("expected invalid config halt"); },
      (reason) => reason as DeployHalt,
    );
    expect(error).toBeInstanceOf(DeployHalt);
    expect(error).toMatchObject({ code: "INVALID_CONFIG", phase: "validation/preflight" });
    expect(error.context.declared_bun_version).toBe("9.9.9");
    expect(error.context.running_bun_version).toBe("0.0.0");
  });
});

describe("static parity", () => {
  const baselineDir = path.join(".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "static-baseline");
  for (const runtime of [undefined, "static"] as const) {
    const label = runtime === undefined ? "runtime-absent" : "runtime-static";
    test(label + " prep renders wrangler.jsonc and deploy.yaml byte-identical to baseline", async () => {
      const fixture = await createFixture("parity-" + label);
      if (runtime !== undefined) {
        const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: Record<string, unknown> };
        handoff.inputs.runtime = runtime;
        await writeJson(fixture.prepHandoffPath, handoff);
      }
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      expect(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8"))
        .toBe(await readFile(path.join(baselineDir, "wrangler.jsonc"), "utf8"));
      expect(await readFile(fixture.projectConfigPath, "utf8"))
        .toBe(await readFile(path.join(baselineDir, "deploy.yaml"), "utf8"));
    });
  }
});

describe("pins", () => {
  const skillDir = path.join(".claude", "skills", "dev-cf-workers-deploy");

  test("pattern-package wrangler equals the emdash pin file and both pin files are equal", async () => {
    const staticPin = (await readFile(path.join(skillDir, "data", "wrangler-version.txt"), "utf8")).trim();
    const emdashPin = (await readFile(path.join(skillDir, "data", "wrangler-emdash-version.txt"), "utf8")).trim();
    const pattern = JSON.parse(
      await readFile(path.join(".claude", "skills", "dev-build-astro", "kit", "pattern-package.json"), "utf8"),
    ) as { devDependencies: Record<string, string> };
    expect(emdashPin).toBe(staticPin);
    expect(pattern.devDependencies.wrangler).toBe(emdashPin);
  });

});

describe("emdash bring_up", () => {
  const emdashBringUpDeps = (client: CfRestClient, gitCalls: string[]): Parameters<typeof runBringUp>[1] => ({
    accessHeaders: { "CF-Access-Client-Id": "fixture-access-id" },
    createCfRestClient: () => client,
    resolveTransportRemote: async () => {
      gitCalls.push("resolve-remote");
      return { mode: "configured", name: "origin" };
    },
    commitExactFiles: async (input) => {
      gitCalls.push("commit:" + input.files.join(","));
      return "commit-sha-1";
    },
    pushProductionBranch: async () => {
      gitCalls.push("push");
      return true;
    },
    verifyRemoteProductionCommit: async () => {
      gitCalls.push("verify");
      return true;
    },
  });

  test("creates resources then persists read-back IDs before first render and records emdash evidence", async () => {
    const fixture = await createFixture("emdash-bring-up");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: false, kvCreated: false, r2Created: false };
    const calls: EmdashSpawnCall[] = [];
    const events: string[] = [];
    const snapshots: Array<{ at: string; resources: EmdashConfig["resources"] | undefined }> = [];
    const client = emdashBringUpClient(state, events);
    await installEmdashSpawnStub(state, calls, (call) => {
      const config = load(readFileSync(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      snapshots.push({ at: call.cmd.slice(1).join(" "), resources: config.worker.emdash?.resources });
    });
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;
    const gitCalls: string[] = [];

    seedDeployDispatchContext("emdash-bring-up", fixture.bringUpHandoffPath, path.join(fixture.logsDir, "bring-up.log"));
    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, gitCalls));

    const dryRunCall = calls.find((call) => call.cmd.includes("--dry-run"));
    expect(dryRunCall).toBeDefined();
    expect(calls.map((call) => call.cmd.slice(1).join(" "))).toEqual([
      "--version",
      "d1 create fixture-site-emdash --location wnam",
      "kv namespace create fixture-site-emdash-session",
      "r2 bucket create fixture-site-emdash-media",
      "run build",
      `deploy --dry-run --outdir ${dryRunCall?.cmd.at(-1) ?? ""}`,
      "deploy",
      "secret put EMDASH_FIXTURE_CLIENT_ID",
      "secret put EMDASH_FIXTURE_CLIENT_SECRET",
    ]);
    for (const call of calls) expect(path.resolve(call.cwd)).toBe(path.resolve(fixture.projectRoot));
    const dryRunSnapshot = snapshots.find((snap) => snap.at.startsWith("deploy --dry-run"));
    expect(dryRunSnapshot?.resources).toEqual({
      d1_database_id: EMDASH_FIXTURE_IDS.d1_database_id,
      session_kv_id: EMDASH_FIXTURE_IDS.session_kv_id,
      worker_tag: EMDASH_FIXTURE_IDS.worker_tag,
    });
    const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as {
      d1_databases: Array<{ binding: string; database_id: string }>;
      kv_namespaces: Array<{ binding: string; id: string }>;
      send_email: Array<{ name: string }>;
      workers_dev: boolean;
    };
    expect(wranglerConfig.d1_databases[0].database_id).toBe(EMDASH_FIXTURE_IDS.d1_database_id);
    expect(wranglerConfig.kv_namespaces[0].id).toBe(EMDASH_FIXTURE_IDS.session_kv_id);
    expect(wranglerConfig.send_email).toEqual([{ name: "EMAIL" }]);
    expect(wranglerConfig.workers_dev).toBe(true);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
    expect(config.worker.emdash?.resources).toEqual({
      d1_database_id: EMDASH_FIXTURE_IDS.d1_database_id,
      session_kv_id: EMDASH_FIXTURE_IDS.session_kv_id,
      worker_tag: EMDASH_FIXTURE_IDS.worker_tag,
    });
    expect(gitCalls).toEqual(["resolve-remote", "commit:wrangler.jsonc", "push", "verify"]);
    expect(events).toContain("delete-trigger:preview-trigger-1");
    expect(events).toContain("set-vars:BUN_VERSION,SITE");
    const recordedDryRun = await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "data", "recordings", "wrangler-4.143.1", "emdash", "p3-deploy-dry-run", "stdout.txt"), "utf8");
    expect(evidence.wrangler_invocations?.find((invocation) => invocation.args.includes("--dry-run"))?.stdout).toBe(recordedDryRun);
    expect(evidence.emdash_entry_proof?.bindings).toEqual(["DB", "MEDIA", "SESSION", "IMAGES", "EMAIL"]);
    expect(evidence.emdash_preflight?.workers_paid).toBe(true);
    expect(evidence.emdash_preflight?.images_paid).toBe(true);
    expect(evidence.emdash_preflight?.trigger_count).toBe(1);
    expect(evidence.emdash_secret_names).toEqual(["EMDASH_FIXTURE_CLIENT_ID", "EMDASH_FIXTURE_CLIENT_SECRET"]);
    expect(evidence.preview_trigger_removed).toBe(true);
    expect(evidence.sitemap_verification).toEqual({ skipped: true, reason: "emdash_profile" });
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
    expect(JSON.stringify(evidence)).not.toContain("emdash-client-secret-fixture");
    await expectDoneFacts(path.join(fixture.logsDir, "bring-up.log"), "workers-bring-up.json");
  });

  test("rerun reuses persisted IDs with no create calls", async () => {
    const fixture = await createFixture("emdash-bring-up-rerun");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: false, kvCreated: false, r2Created: false };
    const firstCalls: EmdashSpawnCall[] = [];
    const events: string[] = [];
    const client = emdashBringUpClient(state, events);
    await installEmdashSpawnStub(state, firstCalls);
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;
    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, []));
    const persistedConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(persistedConfig.worker.emdash?.resources?.d1_database_id).toBe(EMDASH_FIXTURE_IDS.d1_database_id);

    const secondCalls: EmdashSpawnCall[] = [];
    await installEmdashSpawnStub(state, secondCalls);
    const secondEvidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, []));

    const createCalls = secondCalls.filter((call) => call.cmd.slice(1).includes("create"));
    expect(createCalls).toEqual([]);
    const secondDryRun = secondCalls.find((call) => call.cmd.includes("--dry-run"));
    expect(secondDryRun).toBeDefined();
    expect(secondCalls.map((call) => call.cmd.slice(1).join(" "))).toEqual([
      "--version",
      "run build",
      `deploy --dry-run --outdir ${secondDryRun?.cmd.at(-1) ?? ""}`,
      "deploy",
      "secret put EMDASH_FIXTURE_CLIENT_ID",
      "secret put EMDASH_FIXTURE_CLIENT_SECRET",
    ]);
    expect(secondEvidence.emdash_resources).toEqual({
      d1_database_id: EMDASH_FIXTURE_IDS.d1_database_id,
      session_kv_id: EMDASH_FIXTURE_IDS.session_kv_id,
    });
    expect(validateWithSchema(deployLogSchema, secondEvidence)).toBe(true);
  });

  test("upload scope: emdash bring_up halts UPLOAD_SCOPE_UNSUPPORTED on a recorded bucket before any allocation or deploy", async () => {
    const fixture = await createFixture("scope-emdash-bring-up");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    (config.worker as { uploads?: { bucket_name: string } }).uploads = { bucket_name: "fixture-site-uploads" };
    await writeYaml(fixture.projectConfigPath, config);
    const configBefore = await readFile(fixture.projectConfigPath, "utf8");
    const calls: EmdashSpawnCall[] = [];
    await installEmdashSpawnStub({ d1Created: false, kvCreated: false, r2Created: false }, calls);
    const gitCalls: string[] = [];

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(emdashBringUpClient({ d1Created: false, kvCreated: false, r2Created: false }, []), gitCalls)).then(
      () => { throw new Error("expected upload scope halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("UPLOAD_SCOPE_UNSUPPORTED");
    expect(error.context.mode).toBe("emdash");
    expect(error.context.bucket_name).toBe("fixture-site-uploads");
    expect(calls).toEqual([]);
    expect(gitCalls).toEqual([]);
    expect(await readFile(fixture.projectConfigPath, "utf8")).toBe(configBefore);
    expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
  });

  test("pins its build to the committed wrangler config sha and halts BUILD_COMMIT_MISMATCH on a different record", async () => {
    for (const recorded of ["pin", "0000000000000000000000000000000000000000"] as const) {
      const fixture = await createFixture(`emdash-bring-up-${recorded === "pin" ? "pinned-build" : "commit-mismatch"}`);
      await prepareEmdashBringUpFixture(fixture);
      setEmdashEnv();
      const state: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
      const calls: EmdashSpawnCall[] = [];
      const events: string[] = [];
      const pinned: Array<string | undefined> = [];
      const client = {
        ...emdashBringUpClient(state, events),
        triggerBuild: async (_triggerUuid: string, _branch: string, commitHash?: string) => {
          pinned.push(commitHash);
          return "build-1";
        },
        buildCommit: async () => recorded === "pin" ? "commit-sha-1" : recorded,
      } as CfRestClient;
      await installEmdashSpawnStub(state, calls);
      installEmdashFetchStub();
      Bun.sleep = (async () => {}) as typeof Bun.sleep;
      const gitCalls: string[] = [];

      const outcome = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, gitCalls)).then(
        (evidence) => ({ evidence }),
        (reason) => ({ error: reason as DeployHalt }),
      );

      expect(pinned).toEqual(["commit-sha-1"]);
      if (recorded === "pin") {
        expect(outcome).toMatchObject({ evidence: { first_build_uuid: "build-1" } });
      } else {
        expect(outcome).toMatchObject({ error: { code: "BUILD_COMMIT_MISMATCH", context: { build_uuid: "build-1", expected: "commit-sha-1", recorded } } });
        expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
      }
    }
  });

  test("halts EMDASH_TOKEN_PERMISSION_MISSING on the recorded kv denial with no later Cloudflare change", async () => {
    const fixture = await createFixture("emdash-bring-up-kv-denied");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: false, kvCreated: false, r2Created: false };
    const calls: EmdashSpawnCall[] = [];
    const events: string[] = [];
    const client = emdashBringUpClient(state, events);
    await installEmdashSpawnStub(state, calls, undefined, {
      select: { byPattern: { "kv namespace create {ns}": "p3-kv-create-denied" } },
    });
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, [])).then(
      () => { throw new Error("expected permission halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error.code).toBe("EMDASH_TOKEN_PERMISSION_MISSING");
    expect(error.context.permission).toBe("kv");
    const argvSeen = calls.map((call) => call.cmd.slice(1).join(" "));
    expect(argvSeen[argvSeen.length - 1]).toBe("kv namespace create fixture-site-emdash-session");
    expect(argvSeen.filter((argv) => argv.startsWith("r2 bucket create") || argv === "deploy" || argv.startsWith("secret put"))).toEqual([]);
    expect(state.r2Created).toBe(false);
  });

  test("local build child gets SITE from the configured site url over an inherited SITE", async () => {
    const fixture = await createFixture("emdash-bring-up-site-env");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    process.env.SITE = "https://inherited-wrong.example.com";
    const state: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
    const calls: EmdashSpawnCall[] = [];
    const client = emdashBringUpClient(state, []);
    await installEmdashSpawnStub(state, calls);
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, []));

    const buildCall = calls.find((call) => call.cmd.slice(1).join(" ") === "run build");
    expect(buildCall).toBeDefined();
    expect(buildCall?.env?.SITE).toBe("https://fixture-site.tamdoma.workers.dev");
  });

  test("deliberate break: a changed recorded deploy exit code halts WRANGLER_DEPLOY_FAILED before secrets", async () => {
    const fixture = await createFixture("emdash-bring-up-deploy-broken");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
    const calls: EmdashSpawnCall[] = [];
    const client = emdashBringUpClient(state, []);
    await installEmdashSpawnStub(state, calls, undefined, {
      inject: (recorded, spec) => spec.cmd.slice(1).join(" ") === "deploy" ? { ...recorded, exit_code: 1 } : recorded,
    });
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), emdashBringUpDeps(client, [])).then(
      () => { throw new Error("expected deploy failure halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error.code).toBe("WRANGLER_DEPLOY_FAILED");
    const argvSeen = calls.map((call) => call.cmd.slice(1).join(" "));
    expect(argvSeen[argvSeen.length - 1]).toBe("deploy");
    expect(argvSeen.filter((argv) => argv.startsWith("secret put"))).toEqual([]);
  });
});

describe("d1-location", () => {
  const locationBringUpDeps = (client: CfRestClient): Parameters<typeof runBringUp>[1] => ({
    createCfRestClient: () => client,
    resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
    commitExactFiles: async () => "commit-sha-1",
    pushProductionBranch: async () => true,
    verifyRemoteProductionCommit: async () => true,
  });

  const writeEmdashPrepHandoffWithoutLocation = async (fixture: Fixture): Promise<void> => {
    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as {
      inputs: Record<string, unknown>;
    };
    handoff.inputs.runtime = "emdash";
    handoff.inputs.emdash_placement = { mode: "smart" };
    handoff.inputs.emdash_alert_inbox = "alerts@example.test";
    await writeJson(fixture.prepHandoffPath, handoff);
  };

  test("criterion 1: allocation passes --location wnam on the d1 create and a listed D1 needs no location", async () => {
    const fixture = await createFixture("d1-location-create");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: false, kvCreated: false, r2Created: false };
    const calls: EmdashSpawnCall[] = [];
    const client = emdashBringUpClient(state, []);
    await installEmdashSpawnStub(state, calls);
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), locationBringUpDeps(client));

    expect(calls.map((call) => call.cmd.slice(1).join(" "))).toContain("d1 create fixture-site-emdash --location wnam");
    expect(evidence.emdash_d1_location).toBe("wnam");
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);

    const reuseFixture = await createFixture("d1-location-reuse");
    await writeEmdashPrepHandoffWithoutLocation(reuseFixture);
    await writeEmdashWorkerEntry(reuseFixture.projectRoot);
    await runPrep(repoRelativePath(reuseFixture.prepHandoffPath));
    await writeEmdashDeployedReceipt(reuseFixture.projectRoot);
    await writeEmdashRegistry(reuseFixture);
    const reuseConfig = load(await readFile(reuseFixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    reuseConfig.worker.emdash = {
      ...(reuseConfig.worker.emdash as EmdashConfig),
      resources: {
        d1_database_id: "listed-d1-uuid",
        session_kv_id: "listed-kv-id",
        worker_tag: "worker-tag-1",
      },
    };
    reuseConfig.builds = { ...reuseConfig.builds, repo_connection_uuid: "repo-connection-1", production_trigger_uuid: "production-trigger-1", preview_trigger_uuid: "preview-trigger-1" };
    await writeYaml(reuseFixture.projectConfigPath, reuseConfig);
    const reuseBringUpHandoff = JSON.parse(await readFile(reuseFixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete reuseBringUpHandoff.inputs.dry_run;
    await writeJson(reuseFixture.bringUpHandoffPath, reuseBringUpHandoff);
    setEmdashEnv();
    const reuseState: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
    const reuseCalls: EmdashSpawnCall[] = [];
    const reuseClient = emdashBringUpClient(reuseState, []);
    reuseClient.listD1Databases = async () => [{ uuid: "listed-d1-uuid", name: "fixture-site-emdash" }];
    reuseClient.listKvNamespaces = async () => [{ id: "listed-kv-id", title: "fixture-site-emdash-session" }];
    await installEmdashSpawnStub(reuseState, reuseCalls);
    installEmdashFetchStub();

    await runBringUp(repoRelativePath(reuseFixture.bringUpHandoffPath), locationBringUpDeps(reuseClient));

    expect(reuseCalls.map((call) => call.cmd.slice(1).join(" ")).some((argv) => argv.startsWith("d1 create"))).toBe(false);
  });

  test("criterion 2: no stored location and no existing D1 halts INVALID_CONFIG naming worker.emdash.location before any create", async () => {
    const fixture = await createFixture("d1-location-refusal");
    await writeEmdashPrepHandoffWithoutLocation(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await writeEmdashDeployedReceipt(fixture.projectRoot);
    await writeEmdashRegistry(fixture);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds = { ...config.builds, repo_connection_uuid: "repo-connection-1", production_trigger_uuid: "production-trigger-1", preview_trigger_uuid: "preview-trigger-1" };
    await writeYaml(fixture.projectConfigPath, config);
    const bringUpHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete bringUpHandoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, bringUpHandoff);
    const configBefore = await readFile(fixture.projectConfigPath, "utf8");
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: false, kvCreated: false, r2Created: false };
    const calls: EmdashSpawnCall[] = [];
    await installEmdashSpawnStub(state, calls);
    installEmdashFetchStub();

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), locationBringUpDeps(emdashBringUpClient(state, []))).then(
      () => { throw new Error("expected INVALID_CONFIG location refusal"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("INVALID_CONFIG");
    expect(JSON.stringify({ ...error.context, message: error.message })).toContain("worker.emdash.location");
    const argvSeen = calls.map((call) => call.cmd.slice(1).join(" "));
    expect(argvSeen.filter((argv) => argv.includes(" create") || argv.startsWith("d1 create") || argv.startsWith("kv namespace create") || argv.startsWith("r2 bucket create"))).toEqual([]);
    expect(await readFile(fixture.projectConfigPath, "utf8")).toBe(configBefore);
  });

  test("criterion 4: the schema accepts each hint and an absent field, and refuses other values", async () => {
    const fixture = await createFixture("d1-location-schema");
    await writeEmdashPrepHandoffWithoutLocation(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const emdash = config.worker.emdash as EmdashConfig;
    expect(emdash.location).toBeUndefined();
    expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
    for (const hint of ["wnam", "enam", "weur", "eeur", "apac", "oc"] as const) {
      const candidate: ProjectDeployConfig = { ...config, worker: { ...config.worker, emdash: { ...emdash, location: hint } } };
      expect(validateWithSchema(projectDeploySchema, candidate)).toBe(true);
    }
    for (const bad of ["moon", "EU", "enam-weur", 42, null]) {
      const candidate = { ...config, worker: { ...config.worker, emdash: { ...emdash, location: bad } } };
      expect(validateWithSchema(projectDeploySchema, candidate)).toBe(false);
    }
  });

  test("criterion 5: a prep rerun keeps the stored location over a different handoff hint", async () => {
    const fixture = await createFixture("d1-location-prep-rerun");
    await writeEmdashPrepHandoff(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const firstConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(firstConfig.worker.emdash?.location).toBe("wnam");

    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: Record<string, unknown> };
    handoff.inputs.emdash_location = "eeur";
    await writeJson(fixture.prepHandoffPath, handoff);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const secondConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(secondConfig.worker.emdash?.location).toBe("wnam");
    expect(validateWithSchema(projectDeploySchema, secondConfig)).toBe(true);
  });
});

describe("fresh bring-up wiring and sensors", () => {
  const freshBringUpDeps = (client: CfRestClient, gitCalls: string[]): Parameters<typeof runBringUp>[1] => ({
    accessHeaders: { "CF-Access-Client-Id": "fixture-access-id" },
    createCfRestClient: () => client,
    resolveTransportRemote: async () => {
      gitCalls.push("resolve-remote");
      return { mode: "configured" as const, name: "origin" };
    },
    commitExactFiles: async (input: { project_root: string; files: string[] }) => {
      gitCalls.push("commit:" + input.files.join(","));
      return "commit-sha-1";
    },
    pushProductionBranch: async () => {
      gitCalls.push("push");
      return true;
    },
    verifyRemoteProductionCommit: async () => {
      gitCalls.push("verify");
      return true;
    },
  });

  const freshEmdashConfig = async (fixture: Fixture): Promise<void> => {
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds = {};
    await writeYaml(fixture.projectConfigPath, config);
  };

  test("fresh emdash bring-up provisions one repo connection and one production trigger, and a rerun creates neither", async () => {
    const fixture = await createFixture("emdash-bring-up-fresh-wiring");
    await prepareEmdashBringUpFixture(fixture);
    await freshEmdashConfig(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
    const calls: EmdashSpawnCall[] = [];
    const events: string[] = [];
    const triggerInputs: Array<Parameters<CfRestClient["createBuildTrigger"]>[0]> = [];
    const client: CfRestClient = {
      ...emdashBringUpClient(state, events),
      connectRepository: async () => {
        events.push("connect-repo");
        return "repo-connection-new";
      },
      listBuildTokens: async () => {
        events.push("list-tokens");
        return [{ build_token_uuid: "build-token-1" }];
      },
      createBuildTrigger: async (input) => {
        triggerInputs.push(input);
        events.push("create-trigger:" + input.trigger_name);
        return "prod-trigger-new";
      },
    };
    await installEmdashSpawnStub(state, calls);
    installEmdashFetchStub();
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), freshBringUpDeps(client, []));

    expect(events.filter((event) => event === "connect-repo")).toHaveLength(1);
    expect(events.filter((event) => event.startsWith("create-trigger:"))).toEqual(["create-trigger:Deploy production"]);
    expect(events.indexOf("connect-repo")).toBeLessThan(events.indexOf("create-trigger:Deploy production"));
    expect(triggerInputs).toHaveLength(1);
    expect(triggerInputs[0]).toMatchObject({
      external_script_id: EMDASH_FIXTURE_IDS.worker_tag,
      repo_connection_uuid: "repo-connection-new",
      build_token_uuid: "build-token-1",
      trigger_name: "Deploy production",
      deploy_command: "npx wrangler deploy",
      branch_includes: ["main"],
      path_includes: ["*"],
    });
    expect(events.filter((event) => event.startsWith("delete-trigger:"))).toEqual([]);
    expect(evidence.repo_connection_uuid).toBe("repo-connection-new");
    expect(evidence.production_trigger_uuid).toBe("prod-trigger-new");
    expect(evidence.preview_trigger_removed).toBeUndefined();
    const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(persisted.builds.repo_connection_uuid).toBe("repo-connection-new");
    expect(persisted.builds.production_trigger_uuid).toBe("prod-trigger-new");
    expect(persisted.builds.preview_trigger_uuid).toBeUndefined();

    const rerunEvents: string[] = [];
    const rerunClient: CfRestClient = {
      ...emdashBringUpClient(state, rerunEvents),
      connectRepository: async () => {
        rerunEvents.push("connect-repo");
        return "repo-connection-other";
      },
      createBuildTrigger: async () => {
        rerunEvents.push("create-trigger");
        return "trigger-other";
      },
    };
    await installEmdashSpawnStub(state, []);
    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), freshBringUpDeps(rerunClient, []));
    expect(rerunEvents.filter((event) => event === "connect-repo" || event.startsWith("create-trigger"))).toEqual([]);
  });

  test("checkLiveness sends redirect manual and halts on a 302 liveness response", async () => {
    const inits: Array<{ redirect?: string; headers?: unknown }> = [];
    const stubFetch = (async (_input: unknown, init?: { redirect?: string; headers?: unknown }) => {
      inits.push(init ?? {});
      return new Response("", { status: 302, headers: { Location: "https://team.cloudflareaccess.com/login" } });
    }) as unknown as typeof fetch;
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const error = await checkLiveness("https://fixture-site.tamdoma.workers.dev", ["/"], "validation/workers-dev-liveness", {
      fetch: stubFetch,
      timeoutMs: 10,
      attempts: 1,
    }).then(
      () => { throw new Error("expected liveness halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(inits).toHaveLength(1);
    expect(inits[0]?.redirect).toBe("manual");
    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("LIVENESS_HTTP_ERROR");
  });

  test("emdash bring-up setup readiness uses redirect manual with access headers and a 302 halts EMDASH_ENTRY_PROOF_FAILED", async () => {
    const fixture = await createFixture("emdash-bring-up-readiness-redirect");
    await prepareEmdashBringUpFixture(fixture);
    setEmdashEnv();
    const state: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
    const calls: EmdashSpawnCall[] = [];
    const events: string[] = [];
    const client = emdashBringUpClient(state, events);
    await installEmdashSpawnStub(state, calls);
    Bun.sleep = (async () => {}) as typeof Bun.sleep;
    const seen: Array<{ url: string; redirect?: string; headers?: unknown }> = [];
    const stubFetch = (async (input: unknown, init?: { redirect?: string; headers?: unknown }) => {
      seen.push({ url: String(input), redirect: init?.redirect, headers: init?.headers });
      if (String(input) === "https://fixture-site.tamdoma.workers.dev/") {
        return new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("", { status: 302, headers: { Location: "https://team.cloudflareaccess.com/cdn-cgi/access/login/example" } });
    }) as unknown as typeof fetch;

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      ...freshBringUpDeps(client, []),
      fetch: stubFetch,
    }).then(
      () => { throw new Error("expected readiness halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
    const setupFetch = seen.find((entry) => entry.url === "https://fixture-site.tamdoma.workers.dev/_emdash/admin/setup");
    expect(setupFetch).toBeDefined();
    expect(setupFetch?.redirect).toBe("manual");
    const headers = (setupFetch?.headers ?? {}) as Record<string, string>;
    expect(headers["CF-Access-Client-Id"]).toBe("fixture-access-id");
    expect(events.filter((event) => event === "trigger-build" || event.startsWith("create-trigger"))).toEqual([]);
  });
});

const prepareEmdashGoLiveFixture = async (fixture: Fixture, workersDevPostGoLive: ProjectDeployConfig["worker"]["workers_dev_post_go_live"]): Promise<void> => {
  await writeEmdashPrepHandoff(fixture);
  await writeEmdashWorkerEntry(fixture.projectRoot);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  await writeEmdashRegistry(fixture);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const emdash = config.worker.emdash ?? (() => { throw new Error("emdash prep wrote no worker.emdash"); })();
  config.worker.emdash = {
    ...emdash,
    resources: {
      d1_database_id: EMDASH_FIXTURE_IDS.d1_database_id,
      session_kv_id: EMDASH_FIXTURE_IDS.session_kv_id,
      worker_tag: EMDASH_FIXTURE_IDS.worker_tag,
    },
  };
  config.builds = { repo_connection_uuid: "repo-connection-1", production_trigger_uuid: "production-trigger-1" };
  config.worker.workers_dev_post_go_live = workersDevPostGoLive;
  config.go_live = {
    durability_model: "config_declared",
    config_sync_smoke: {
      durability_model: "config_declared",
      workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
      smoke_target: "https://fixture-site.tamdoma.workers.dev/",
      observed_at: "2026-06-11T00:00:00.000Z",
    },
  };
  await writeYaml(fixture.projectConfigPath, config);
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  // EmDash go-live reads its expected CSP from the committed worker policy,
  // never from .build-published.json, so the project root is a git repo
  // carrying the policy at HEAD.
  await writeJson(path.join(fixture.projectRoot, "src", "emdash", "csp-policy.json"), {
    contributions: [],
    contributions_sha256: null,
    header: PUBLISHED_CSP_HEADER,
  });
  await commitFixtureProject(fixture, "site");
};

const emdashGoLiveClient = (events: string[] = []): CfRestClient => ({
  ...createRollbackClient([], [], [], "active"),
  workerSettings: async () => ({
    vars: { EMDASH_SITE_URL: "https://www.example.test" },
    bindings: [{ type: "send_email", name: "EMAIL" }],
  }),
  setTriggerBuildVariables: async (uuid, vars) => {
    events.push("set-vars:" + uuid + ":" + JSON.stringify(vars));
    return Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, { value }]));
  },
  setTriggerBuildVariableEntries: async (uuid, entries) => {
    events.push("set-vars:" + uuid + ":" + JSON.stringify(Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, entry.value]))));
    return Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, { value: entry.is_secret ? null : entry.value, is_secret: entry.is_secret }]));
  },
  triggerBuild: async () => {
    events.push("trigger-build");
    return "build-9";
  },
  buildStatus: async () => "success",
  buildCommit: async () => "commit-sha-9",
  createCanonicalRedirect: async () => "redirect-1",
});

const emdashGoLiveGitFakes = (): NonNullable<Parameters<typeof runGoLive>[2]> => ({
  resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
  commitExactFiles: async () => "commit-sha-9",
  pushProductionBranch: async () => true,
  verifyRemoteProductionCommit: async () => true,
});

describe("emdash go-live", () => {
  for (const workersDevPostGoLive of ["disable_after_config_sync", "keep_enabled"] as const) {
    test("injected deps render canonical config and record emdash_site_url with workers_dev " + workersDevPostGoLive, async () => {
      const fixture = await createFixture("emdash-go-live-" + workersDevPostGoLive);
      await prepareEmdashGoLiveFixture(fixture, workersDevPostGoLive);
      const gitCalls: string[] = [];
      const buildEvents: string[] = [];
      const client = emdashGoLiveClient(buildEvents);

      const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => client,
        resolveTransportRemote: async () => {
          gitCalls.push("resolve-remote");
          return { mode: "configured", name: "origin" };
        },
        commitExactFiles: async (input) => {
          gitCalls.push("commit:" + input.files.join(","));
          return "commit-sha-9";
        },
        pushProductionBranch: async () => {
          gitCalls.push("push");
          return true;
        },
        verifyRemoteProductionCommit: async () => {
          gitCalls.push("verify");
          return true;
        },
        fetchServedCsp: servedCspFetch(),
      });

      const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as {
        main: string;
        vars: Record<string, string>;
        routes: Array<{ pattern: string; custom_domain: boolean }>;
        workers_dev: boolean;
        triggers: { crons: string[] };
        send_email: Array<{ name: string }>;
      };
      expect(wranglerConfig.main).toBe("./src/worker.ts");
      expect(wranglerConfig.vars).toEqual({ EMDASH_SITE_URL: "https://www.example.test" });
      expect(wranglerConfig.routes).toEqual([
        { pattern: "www.example.test", custom_domain: true },
        { pattern: "example.test", custom_domain: true },
      ]);
      expect(wranglerConfig.workers_dev).toBe(workersDevPostGoLive === "keep_enabled");
      expect(wranglerConfig.send_email).toEqual([{ name: "EMAIL" }]);
      expect(wranglerConfig.triggers.crons).toEqual(["* * * * *"]);
      expect(evidence.emdash_site_url).toBe("https://www.example.test");
      expect(evidence.custom_domain_results).toEqual([
        { hostname: "www.example.test", status: "declared_in_wrangler_config" },
        { hostname: "example.test", status: "declared_in_wrangler_config" },
      ]);
      expect(gitCalls).toEqual(["resolve-remote", "commit:wrangler.jsonc", "push", "verify"]);
      expect(buildEvents).toHaveLength(2);
      expect(buildEvents[0]).toStartWith("set-vars:production-trigger-1:");
      expect(JSON.parse((buildEvents[0] as string).slice("set-vars:production-trigger-1:".length))).toMatchObject({ SITE: "https://www.example.test" });
      expect(buildEvents[1]).toBe("trigger-build");
      expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
    });
  }

  const emdashGoLiveOccupiedClient = (
    occupiedRecord: DnsRecord,
    deletedRecordIds: string[],
    restoredRecords: DnsRecord[],
    overrides: Partial<CfRestClient>,
  ): CfRestClient => ({
    ...emdashGoLiveClient(),
    dnsRecords: async () => [occupiedRecord],
    deleteDnsRecord: async (_zoneId, recordId) => {
      deletedRecordIds.push(recordId);
      return recordId;
    },
    createDnsRecord: async (_zoneId, record) => {
      restoredRecords.push(record);
      return record;
    },
    ...overrides,
  });

  const emdashOccupiedRecord: DnsRecord = {
    id: "old-a",
    name: "www.example.test",
    type: "A",
    content: "203.0.113.10",
    proxied: true,
    ttl: 300,
  };

  test("restores the deleted occupied record when the production build trigger fails", async () => {
    const fixture = await createFixture("emdash-go-live-trigger-restore");
    await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
    const deletedRecordIds: string[] = [];
    const restoredRecords: DnsRecord[] = [];
    const client = emdashGoLiveOccupiedClient(emdashOccupiedRecord, deletedRecordIds, restoredRecords, {
      triggerBuild: async () => {
        throw new DeployHalt("BUILDS_TRIGGER_FAILED", "fixture trigger refusal", "validation/build-poll");
      },
    });
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      ...emdashGoLiveGitFakes(),
    })).rejects.toMatchObject({ code: "BUILDS_TRIGGER_FAILED" });

    expect(deletedRecordIds).toEqual(["old-a"]);
    expect(restoredRecords).toEqual([emdashOccupiedRecord]);
  });

  test("restores the deleted occupied record when the production build poll exhausts its budget", async () => {
    const fixture = await createFixture("emdash-go-live-poll-restore");
    await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.worker.build_poll_budget_seconds = 15;
    await writeYaml(fixture.projectConfigPath, config);
    const deletedRecordIds: string[] = [];
    const restoredRecords: DnsRecord[] = [];
    const client = emdashGoLiveOccupiedClient(emdashOccupiedRecord, deletedRecordIds, restoredRecords, {
      buildStatus: async () => "pending",
    });
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      ...emdashGoLiveGitFakes(),
    })).rejects.toMatchObject({ code: "BUILD_POLL_FAILED" });

    expect(deletedRecordIds).toEqual(["old-a"]);
    expect(restoredRecords).toEqual([emdashOccupiedRecord]);
  });

  test("pins its build to the committed canonical config sha and halts BUILD_COMMIT_MISMATCH on a different record", async () => {
    for (const recorded of ["pin", "0000000000000000000000000000000000000000"] as const) {
      const fixture = await createFixture(`emdash-go-live-${recorded === "pin" ? "pinned-build" : "commit-mismatch"}`);
      await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
      const pinned: Array<string | undefined> = [];
      const client = {
        ...emdashGoLiveClient(),
        setTriggerBuildVariables: async (uuid: string, vars: Record<string, string>) =>
          Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, { value }])),
        setTriggerBuildVariableEntries: async (uuid: string, entries: Record<string, { value: string; is_secret: boolean }>) =>
          Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, { value: entry.is_secret ? null : entry.value, is_secret: entry.is_secret }])),
        triggerBuild: async (_triggerUuid: string, _branch: string, commitHash?: string) => {
          pinned.push(commitHash);
          return "build-9";
        },
        buildCommit: async () => recorded === "pin" ? "commit-sha-9" : recorded,
      } as CfRestClient;
      Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

      const outcome = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => client,
        fetchServedCsp: servedCspFetch(),
        ...emdashGoLiveGitFakes(),
      }).then(
        (evidence) => ({ evidence }),
        (reason) => ({ error: reason as DeployHalt }),
      );

      expect(pinned).toEqual(["commit-sha-9"]);
      if (recorded === "pin") {
        expect("error" in outcome).toBe(false);
      } else {
        expect(outcome.error?.code).toBe("BUILD_COMMIT_MISMATCH");
        expect(outcome.error?.context).toMatchObject({ build_uuid: "build-9", expected: "commit-sha-9", recorded });
      }
    }
  });
});

describe("go-live preflight gates", () => {
  type GoLiveMode = "dry" | "unconfirmed" | "confirmed";

  const goLiveHandoffMode = async (fixture: Fixture, mode: GoLiveMode): Promise<void> => {
    const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as {
      inputs: { dry_run?: boolean; confirm_cutover?: boolean };
    };
    if (mode === "dry") {
      handoff.inputs.dry_run = true;
    } else {
      delete handoff.inputs.dry_run;
      handoff.inputs.confirm_cutover = mode === "confirmed";
    }
    await writeJson(fixture.goLiveHandoffPath, handoff);
  };

  const clientCalls = { count: 0 };
  const neverCalledClient = () => ({
    createCfRestClient: (): CfRestClient => {
      clientCalls.count += 1;
      return emdashGoLiveClient();
    },
  });

  const readDeployError = async (fixture: Fixture): Promise<{
    error_code: string;
    phase: string;
    build_uuid?: string;
    context?: Record<string, string | number | boolean | null>;
  }> =>
    JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));

  test.each(["dry", "unconfirmed", "confirmed"] as const)(
    "go_live halts CONFIG_SYNC_SMOKE_REQUIRED at preflight in %s mode for every smoke defect",
    async (mode) => {
      for (const defect of ["missing", "durability", "workers_dev"] as const) {
        const fixture = await createFixture(`preflight-smoke-${mode}-${defect}`);
        await runPrep(repoRelativePath(fixture.prepHandoffPath));
        if (defect !== "missing") {
          const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
          config.go_live.config_sync_smoke = {
            durability_model: defect === "durability" ? "api_preserved" : "config_declared",
            workers_dev_post_go_live: defect === "workers_dev" ? "keep_enabled" : config.worker.workers_dev_post_go_live,
            smoke_target: "https://fixture-site.tamdoma.workers.dev/",
            observed_at: "2026-06-11T00:00:00.000Z",
          };
          await writeYaml(fixture.projectConfigPath, config);
        }
        await goLiveHandoffMode(fixture, mode);
        clientCalls.count = 0;

        await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), neverCalledClient()))
          .rejects.toMatchObject({ code: "CONFIG_SYNC_SMOKE_REQUIRED", phase: "validation/preflight" });
        expect(clientCalls.count).toBe(0);
      }
    },
  );

  test.each(["clean", "dirty"] as const)(
    "emdash go_live binds the committed worker CSP policy and records the live commit identity (%s policy tree)",
    async (tree) => {
      const fixture = await createFixture(`preflight-emdash-success-${tree}`);
      await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
      if (tree === "dirty") {
        await writeJson(path.join(fixture.projectRoot, "src", "emdash", "csp-policy.json"), {
          contributions: [],
          contributions_sha256: null,
          header: "default-src 'none'",
        });
      }

      const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => emdashGoLiveClient(),
        fetchServedCsp: servedCspFetch(),
        ...emdashGoLiveGitFakes(),
      });

      expect(evidence.csp_served_policy).toEqual({
        skipped: false,
        expected_policy: PUBLISHED_CSP_HEADER,
        routes: [{ path: "/", url: "https://www.example.test/", status_code: 200, served_policy: PUBLISHED_CSP_HEADER, matches: true }],
      });
      const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      expect(persisted.live_commit_sha).toBe("commit-sha-9");
      expect(persisted.live_commit_at).toBeDefined();
      expect(persisted.go_live.completed_at).toBeDefined();
    },
  );

  test.each([
    ["dry", "emdash-absent"], ["unconfirmed", "emdash-absent"], ["confirmed", "emdash-absent"],
    ["dry", "emdash-no-header"], ["unconfirmed", "emdash-no-header"], ["confirmed", "emdash-no-header"],
    ["dry", "static-absent"], ["unconfirmed", "static-absent"], ["confirmed", "static-absent"],
  ] as Array<[GoLiveMode, string]>)(
    "go_live halts GO_LIVE_CSP_IDENTITY_MISSING at preflight (%s mode, %s)",
    async (mode, defect) => {
      const fixture = await createFixture(`preflight-csp-${mode}-${defect}`);
      if (defect === "static-absent") {
        await runPrep(repoRelativePath(fixture.prepHandoffPath));
        await seedGoLiveSmoke(fixture);
      } else {
        await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
        if (defect === "emdash-absent") {
          await gitInProject(fixture.projectRoot, ["rm", "-q", "src/emdash/csp-policy.json"]);
          await gitInProject(fixture.projectRoot, ["commit", "-qm", "drop csp policy"]);
        } else {
          await writeJson(path.join(fixture.projectRoot, "src", "emdash", "csp-policy.json"), {
            contributions: [],
            contributions_sha256: null,
          });
          await gitInProject(fixture.projectRoot, ["add", "-A"]);
          await gitInProject(fixture.projectRoot, ["commit", "-qm", "policy without header"]);
        }
      }
      await goLiveHandoffMode(fixture, mode);
      clientCalls.count = 0;

      const outcome = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        ...neverCalledClient(),
        ...emdashGoLiveGitFakes(),
      }).then(
        () => null,
        (reason) => reason as DeployHalt,
      );

      expect(outcome?.code).toBe("GO_LIVE_CSP_IDENTITY_MISSING");
      expect(outcome?.phase).toBe("validation/preflight");
      expect(clientCalls.count).toBe(0);
      if (defect !== "static-absent") {
        expect(outcome?.context?.path).toBe("src/emdash/csp-policy.json");
        // csp-finds-fonts-and-outputs criterion 3: the printed remedy names
        // write-policy.ts and holds none of the removed flags — the writer
        // finds its inputs and fixes its outputs itself.
        expect(String(outcome?.context?.remedy)).toContain("write-policy.ts");
        for (const flag of ["--font-delivery", "--out-headers", "--out-policy"]) {
          expect(String(outcome?.context?.remedy)).not.toContain(flag);
        }
      }
    },
  );

  test.each(["dry", "unconfirmed", "confirmed"] as const)(
    "go_live raises declared-id halts before any external call in %s mode",
    async (mode) => {
      for (const missing of ["d1_database_id", "session_kv_id", "production_trigger_uuid"] as const) {
        const fixture = await createFixture(`preflight-ids-${mode}-${missing}`);
        await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
        const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
        if (missing === "production_trigger_uuid") {
          delete config.builds.production_trigger_uuid;
        } else if (config.worker.emdash?.resources !== undefined) {
          delete config.worker.emdash.resources[missing];
        }
        await writeYaml(fixture.projectConfigPath, config);
        await goLiveHandoffMode(fixture, mode);
        clientCalls.count = 0;

        const outcome = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
          ...neverCalledClient(),
          ...emdashGoLiveGitFakes(),
        }).then(
          () => null,
          (reason) => reason as DeployHalt,
        );

        expect(outcome?.code).toBe(missing === "production_trigger_uuid" ? "BUILDS_TRIGGER_FAILED" : "INVALID_CONFIG");
        expect(outcome?.phase).toBe("validation/preflight");
        expect(clientCalls.count).toBe(0);
      }
    },
  );

  test.each(["dry", "unconfirmed", "confirmed"] as const)(
    "static config_declared go_live raises the wrangler version halt before any external call in %s mode",
    async (mode) => {
      const fixture = await createFixture(`preflight-wrangler-${mode}`);
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await seedGoLiveSmoke(fixture);
      await writePublishedBuildIdentity(fixture);
      const shimPath = path.join(fixture.projectRoot, "node_modules", ".bin", "wrangler");
      await writeFile(shimPath, "#!/bin/sh\nif [ \"$1\" = \"--version\" ]; then echo 0.0.0-mismatch; else exit 0; fi\n");
      await chmod(shimPath, 0o755);
      await goLiveHandoffMode(fixture, mode);
      clientCalls.count = 0;

      const pin = (await readFile(path.join(WRANGLER_STD_PIN), "utf8")).trim();
      let versionError: unknown;
      try {
        await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), neverCalledClient());
      } catch (error) {
        versionError = error;
      }
      expect(versionError).toMatchObject({ code: "WRANGLER_VERSION_MISMATCH", phase: "validation/preflight" });
      // Byte-exact (project-wrangler criterion 5): preflight wording holds as
      // the shared resolver takes over.
      expect((versionError as Error).message).toBe("WRANGLER_VERSION_MISMATCH: expected " + pin + ", got 0.0.0");
      expect(clientCalls.count).toBe(0);
    },
  );

  test.each(["prior", "first"] as const)(
    "emdash go_live persists the attach commit after domain readiness and keeps completed_at on late halts (%s go-live)",
    async (kind) => {
      const fixture = await createFixture(`preflight-late-halt-${kind}`);
      await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
      if (kind === "prior") {
        const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
        config.live_commit_sha = "prior-sha";
        config.go_live.completed_at = "2026-09-30T00:00:00.000Z";
        await writeYaml(fixture.projectConfigPath, config);
      }
      const reportOnlyFetch = async (): Promise<Response> => new Response("", {
        status: 200,
        headers: { "content-security-policy-report-only": PUBLISHED_CSP_HEADER },
      });

      await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => emdashGoLiveClient(),
        fetchServedCsp: reportOnlyFetch,
        ...emdashGoLiveGitFakes(),
      })).rejects.toMatchObject({ code: "GO_LIVE_CSP_MISMATCH" });

      const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      expect(persisted.live_commit_sha).toBe("commit-sha-9");
      expect(persisted.live_commit_at).toBeDefined();
      if (kind === "prior") {
        expect(persisted.go_live.completed_at).toBe("2026-09-30T00:00:00.000Z");
      } else {
        expect(persisted.go_live.completed_at).toBeUndefined();
      }
      const deployError = await readDeployError(fixture);
      expect(deployError.context?.commit_sha).toBe("commit-sha-9");
      expect(deployError.build_uuid).toBe("build-9");
    },
  );

  test("emdash go_live failure inside attach names the deployed commit and build", async () => {
    const fixture = await createFixture("preflight-site-url-mismatch");
    await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
    const client = {
      ...emdashGoLiveClient(),
      workerSettings: async () => ({
        vars: { EMDASH_SITE_URL: "https://stale.example.test" },
        bindings: [{ type: "send_email", name: "EMAIL" }],
      }),
    } as CfRestClient;
    const realNow = Date.now;
    Bun.sleep = (async (): Promise<void> => {
      Date.now = () => realNow() + 300000;
    }) as typeof Bun.sleep;
    try {
      await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => client,
        fetchServedCsp: servedCspFetch(),
        ...emdashGoLiveGitFakes(),
      })).rejects.toMatchObject({ code: "EMDASH_SITE_URL_MISMATCH" });
    } finally {
      Date.now = realNow;
    }

    const deployError = await readDeployError(fixture);
    expect(deployError.error_code).toBe("EMDASH_SITE_URL_MISMATCH");
    expect(deployError.context?.commit_sha).toBe("commit-sha-9");
    expect(deployError.build_uuid).toBe("build-9");
    const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(persisted.live_commit_sha).toBeUndefined();
    expect(persisted.go_live.completed_at).toBeUndefined();
  });

  test("emdash go_live settings API failure after build verification names the deployed commit and build", async () => {
    const fixture = await createFixture("preflight-settings-api-failure");
    await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
    let buildVerified: boolean = false;
    globalThis.fetch = fixtureFetch(async (input) => {
      expect(String(input)).toEndWith("/workers/scripts/fixture-site/settings");
      expect(buildVerified).toBe(true);
      return new Response(JSON.stringify({ success: false, errors: [{ code: 10000, message: "Authentication error" }] }), {
        status: 403,
        headers: { "content-type": "application/json" },
      });
    });

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: (account, dryRun): CfRestClient => ({
        ...emdashGoLiveClient(),
        buildCommit: async (): Promise<string> => {
          buildVerified = true;
          return "commit-sha-9";
        },
        workerSettings: createCfRestClient(account, dryRun).workerSettings,
      }),
      fetchServedCsp: servedCspFetch(),
      ...emdashGoLiveGitFakes(),
    })).rejects.toMatchObject({ code: "BUILDS_CONNECTION_FAILED", context: { status: 403 } });

    const deployError = await readDeployError(fixture);
    expect(deployError.context?.commit_sha).toBe("commit-sha-9");
    expect(deployError.build_uuid).toBe("build-9");
    expect(deployError.context?.build_uuid).toBe("build-9");
  });

  test("static config_declared go_live failure after attach names the going-live commit and no build", async () => {
    const fixture = await createFixture("preflight-static-late-halt");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.live_commit_sha = "prior-sha";
    await writeYaml(fixture.projectConfigPath, config);
    const client = createRollbackClient([], [], [], "active");

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      fetchServedCsp: servedCspFetch("default-src 'none'"),
    })).rejects.toMatchObject({ code: "GO_LIVE_CSP_MISMATCH" });

    const deployError = await readDeployError(fixture);
    expect(deployError.context?.commit_sha).toBe("prior-sha");
    expect(deployError.build_uuid).toBeUndefined();
  });
});
// ---- join mode: hub check, mode rule, join prep/bring_up/go_live, gate wiring ----
// specRootForConfig derives the spec root four levels above the project config
// (<spec>/workspaces/<ws>/infrastructure/deploy.yaml), so the join registry and
// the formspark provision receipt live under <root>/.spec/shared/... next to the
// create flow's registry, while offers.yaml lives under
// <root>/.spec/workspaces/<ws>/....

const joinSpecRootDir = (fixture: Fixture): string =>
  path.join(fixture.root, ".spec");

const joinSpecWorkspaceDir = (fixture: Fixture): string =>
  path.join(joinSpecRootDir(fixture), "workspaces");

const joinOffersDir = (fixture: Fixture): string =>
  path.join(joinSpecWorkspaceDir(fixture), "website", "deliverables", "development");

const joinRegistryPathFor = (fixture: Fixture): string =>
  path.join(joinSpecRootDir(fixture), "shared", "infrastructure", "deploy-accounts.yaml");

const joinReceiptPathFor = (fixture: Fixture): string =>
  path.join(joinSpecRootDir(fixture), "shared", "business", "integrations", "formspark.yaml");

// Provision receipt seed: every declared form_entries key resolves ready. Only
// key and protection are read by the join prep gate.
const joinReceipt = (...keys: string[]): Record<string, unknown> => ({
  schema: "formspark-receipt-v1",
  entries: keys.map((key) => ({ key, protection: "ready" })),
});

const joinProjectConfig = (overrides?: { live_commit_sha?: string; build_poll_budget_seconds?: number; liveness_routes?: string[]; runtime?: "emdash" }): ProjectDeployConfig => ({
  _schema_version: "4.0.0",
  account_label: "primary",
  repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
  worker: {
    name: "fixture-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    artifact_authority: { mode: "canonical_build_closure" },
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    liveness_routes: overrides?.liveness_routes ?? ["/"],
    zone_id: "zone-1",
    custom_domains: ["www.example.test", "example.test"],
    canonical_host: "www.example.test",
    workers_dev_post_go_live: "disable_after_config_sync",
    ...(overrides?.build_poll_budget_seconds === undefined ? {} : { build_poll_budget_seconds: overrides.build_poll_budget_seconds }),
    ...(overrides?.runtime === "emdash" ? {
      runtime: "emdash" as const,
      emdash: {
        d1_database_name: "fixture-db",
        media_bucket_name: "fixture-media",
        session_kv_title: "fixture-kv",
        placement: { mode: "smart" as const },
        site_url: "https://www.example.test",
        bun_version: "1.0.0",
        alert_inbox: "alerts@example.test",
      },
    } : {}),
  },
  builds: {},
  ...(overrides?.live_commit_sha === undefined ? {} : { live_commit_sha: overrides.live_commit_sha, live_commit_at: "2026-10-01T09:00:00.000Z" }),
  go_live: {
    durability_model: "config_declared",
    completed_at: "2026-09-30T00:00:00.000Z",
  },
});

const gitInProject = async (projectRoot: string, args: string[]): Promise<string> => {
  const proc = realSpawn(["git", "-C", projectRoot, ...args], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  if (exitCode !== 0) throw new Error(`git ${args.join(" ")} failed: ${stderr}`);
  return stdout.trim();
};

const commitFixtureProject = async (fixture: Fixture, message: string): Promise<void> => {
  await gitInProject(fixture.projectRoot, ["init", "-q"]);
  await gitInProject(fixture.projectRoot, ["config", "user.email", "fixture@example.test"]);
  await gitInProject(fixture.projectRoot, ["config", "user.name", "fixture"]);
  // A deploy presumes a build: the form-delivery gate halts
  // FORM_DELIVERY_DIST_MISSING on a missing or empty build output, so a
  // committed fixture carries the gitignored, uncommitted inert build the
  // real flow produces (no HTML: noindex scans stay neutral). Tests
  // asserting DIST_MISSING remove it themselves; tests seeding their own
  // dist overwrite it.
  await writeFile(path.join(fixture.projectRoot, ".gitignore"), "dist\n");
  await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
  await gitInProject(fixture.projectRoot, ["add", "-A"]);
  await gitInProject(fixture.projectRoot, ["commit", "-qm", message]);
};

const bareRemoteFor = async (fixture: Fixture): Promise<string> => {
  const remote = path.join(fixture.root, "remote.git");
  await gitInProject(fixture.root, ["init", "-q", "--bare", remote]);
  return remote;
};

const bringUpRemoteDeps = (remote: string): BringUpDependencies => ({
  resolveTransportRemote: async () => ({ mode: "configured", name: remote }),
});

const installUploadSpawnStub = async (spawnedCmds: string[][] = []): Promise<void> => {
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0], options?: unknown) => {
    const cmd = (Array.isArray(input) ? input : (input as { cmd: Array<string | number> }).cmd).map(String);
    spawnedCmds.push(cmd);
    if (cmd.includes("git")) {
      return realSpawn(input as string[], options as Parameters<typeof realSpawn>[1]);
    }
    return wranglerProc(wranglerAnswer({ cmd }, WRANGLER_STD_PIN));
  }) as typeof Bun.spawn;
};

const installUploadBringUpStubs = async (
  spawnedCmds: string[][],
  lifecycleCaseNames: string[],
  r2BucketNames: string[] = [],
): Promise<CloudflareRequest[]> => {
  const requests = await installLiveBringUpStubs(
    () => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }),
    () => new Response("", { status: 404 }),
    r2BucketNames,
  );
  const select = {
    queues: { "r2 bucket lifecycle list {bucket}": lifecycleCaseNames.map((name) => `p2-r2-lifecycle-list-${name}`) },
  };
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0], options?: unknown): ReturnType<typeof Bun.spawn> => {
    const cmd = (Array.isArray(input) ? input : (input as { cmd: Array<string | number> }).cmd).map(String);
    spawnedCmds.push(cmd);
    if (cmd.includes("git")) {
      return realSpawn(input as string[], options as Parameters<typeof realSpawn>[1]);
    }
    return wranglerProc(wranglerAnswer({ cmd }, WRANGLER_STD_PIN, select));
  }) as typeof Bun.spawn;
  return requests;
};

// Candidate HEAD adds the offer-b routes and assets; the recorded live commit
// holds the pre-offer tree. Both dist trees mirror unchanged-output fixture
// 01-clean-added-offer so join prep runs the real gate on the real U3 pair.
const UNCHANGED_FIXTURES_DIR = path.join(
  ".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "unchanged-output",
);
const JOIN_GATE_CASE = path.join(UNCHANGED_FIXTURES_DIR, "01-clean-added-offer");

const materializeJoinRepo = async (
  projectRoot: string,
  options?: { liveFiles?: Record<string, string>; candidateFiles?: Record<string, string>; candidateSameAsLive?: boolean },
): Promise<{ liveSha: string; candidateSha: string }> => {
  const writeSrcSiteFiles = async (files: Record<string, string> | undefined): Promise<void> => {
    for (const [name, content] of Object.entries(files ?? {})) {
      const filePath = path.join(projectRoot, "src-site", name);
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, content);
    }
  };
  await mkdir(projectRoot, { recursive: true });
  await gitInProject(projectRoot, ["init", "-q"]);
  await gitInProject(projectRoot, ["config", "user.email", "fixture@example.test"]);
  await gitInProject(projectRoot, ["config", "user.name", "fixture"]);
  await writeFile(
    path.join(projectRoot, "emit.mjs"),
    [
      'import { cpSync, mkdirSync } from "node:fs";',
      'mkdirSync("dist", { recursive: true });',
      'cpSync("src-site", "dist", { recursive: true });',
      "",
    ].join("\n"),
  );
  await writeFile(path.join(projectRoot, "package.json"), JSON.stringify({
    name: "join-fixture-site",
    scripts: { build: "bun emit.mjs" },
  }));
  await cp(path.join(JOIN_GATE_CASE, "live", "dist"), path.join(projectRoot, "src-site"), { recursive: true });
  await writeSrcSiteFiles(options?.liveFiles);
  await gitInProject(projectRoot, ["add", "-A"]);
  await gitInProject(projectRoot, ["commit", "-qm", "live"]);
  const liveSha = await gitInProject(projectRoot, ["rev-parse", "HEAD"]);
  if (options?.candidateSameAsLive !== true) {
    await rm(path.join(projectRoot, "src-site"), { recursive: true, force: true });
    await cp(path.join(JOIN_GATE_CASE, "candidate", "dist"), path.join(projectRoot, "src-site"), { recursive: true });
    await writeSrcSiteFiles(options?.candidateFiles);
  }
  await gitInProject(projectRoot, ["add", "-A"]);
  await gitInProject(projectRoot, ["commit", "--allow-empty", "-qm", "candidate adds offer-b"]);
  const candidateSha = await gitInProject(projectRoot, ["rev-parse", "HEAD"]);
  return { liveSha, candidateSha };
};

const writeJoinOffers = async (fixture: Fixture): Promise<void> => {
  await writeYaml(path.join(joinOffersDir(fixture), "offers.yaml"), {
    $schema: "offers-v1",
    offers: [
      {
        slug: "offer-a",
        folders: ["src/offers/offer-a/", "public/offers/offer-a/"],
        routes: ["/offer-a"],
        sitemap_urls: ["/offer-a"],
        form_entries: ["offer/offer-a/lead"],
        forms_key_env: "FORM_ACCESS_KEY_OFFER_A",
        forms_source_ref: "/.spec/shared/business/integrations/formspark.yaml",
      },
      {
        slug: "offer-b",
        folders: ["src/offers/offer-b/", "public/offers/offer-b/"],
        routes: ["/offer-b"],
        optional_routes: ["/offer-b/privacy"],
        sitemap_urls: ["/offer-b"],
        form_entries: ["offer/offer-b/lead"],
        forms_key_env: "FORM_ACCESS_KEY_OFFER_B",
        forms_source_ref: "/.spec/shared/business/integrations/formspark.yaml",
      },
    ],
  });
};

const writeJoinFixture = async (
  fixture: Fixture,
  overrides?: Parameters<typeof joinProjectConfig>[0],
): Promise<void> => {
  await writeFixtureRegistry(fixture.registryPath);
  await writeFixtureRegistry(joinRegistryPathFor(fixture));
  await writeYaml(fixture.projectConfigPath, joinProjectConfig(overrides));
  await writeJoinOffers(fixture);
  await writeYaml(joinReceiptPathFor(fixture), joinReceipt("offer/offer-a/lead", "offer/offer-b/lead"));
  await writeJson(fixture.prepHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h7",
    skill: "dev-cf-workers-deploy",
    objective: "join prep for offer-b",
    inputs: {
      deploy_action: "prep",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      workspace: "website",
      account_label: "primary",
      repo_owner: "tamdoma",
      repo_name: "fixture-site",
      repo_id: "987654",
      worker_name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      repo_subdirectory: "/",
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      liveness_routes: ["/"],
      zone_id: "zone-1",
      custom_domains: ["www.example.test", "example.test"],
      canonical_host: "www.example.test",
      offer_slug: "offer-b",
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "prep.log")) },
  });
  await writeJson(fixture.bringUpHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h8",
    skill: "dev-cf-workers-deploy",
    objective: "join bring_up for offer-b",
    inputs: {
      deploy_action: "bring_up",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      registry_path: repoRelativePath(fixture.registryPath),
      offer_slug: "offer-b",
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "bring-up.log")) },
  });
  await writeJson(fixture.goLiveHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-deploy-core-h9",
    skill: "dev-cf-workers-deploy",
    objective: "join go-live for offer-b",
    inputs: {
      deploy_action: "go_live",
      project_root: repoRelativePath(fixture.projectRoot),
      project_config_path: repoRelativePath(fixture.projectConfigPath),
      registry_path: repoRelativePath(fixture.registryPath),
      confirm_cutover: true,
      offer_slug: "offer-b",
    },
    outputs: { log_path: repoRelativePath(path.join(fixture.logsDir, "go-live.log")) },
  });
};

type JoinFetchOptions = {
  repo?: { id: number; full_name: string } | null;
  branchHead?: string | null;
  branchHeads?: string[];
  workerScripts?: Array<{ id: string; tag: string }>;
  deployments?: Array<{ id: string; created_on: string }>;
  workerDomains?: Array<{ hostname: string; service: string }>;
  routeStatuses?: Record<string, number>;
  routeErrors?: Record<string, string>;
};

// Real CfRestClient/GithubRestClient over a stubbed fetch: tests parsing and
// flow, not auth. Route-status responses key on the URL pathname.
const installJoinFetch = (options: JoinFetchOptions = {}): CloudflareRequest[] => {
  const requests: CloudflareRequest[] = [];
  const repo = options.repo === undefined
    ? { id: 987654, full_name: "tamdoma/fixture-site" }
    : options.repo;
  const branchHead = options.branchHead === undefined
    ? "a".repeat(40)
    : options.branchHead;
  const branchHeads = options.branchHeads;
  let branchHeadReads = 0;
  const workerScripts = options.workerScripts ?? [{ id: "fixture-site", tag: "worker-tag-1" }];
  const deployments = options.deployments ?? [];
  const workerDomains = options.workerDomains ?? [
    { hostname: "www.example.test", service: "fixture-site" },
    { hostname: "example.test", service: "fixture-site" },
  ];
  const routeStatuses = options.routeStatuses ?? {};
  const routeErrors = options.routeErrors ?? {};
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
    const url = String(input);
    const request = { method: init?.method ?? "GET", url, body: init?.body === undefined ? null : String(init.body) };
    requests.push(request);
    if (url.startsWith("https://api.github.com/")) {
      if (url.endsWith("/branches/main")) {
        const head = branchHeads === undefined
          ? branchHead
          : branchHeads[Math.min(branchHeadReads, branchHeads.length - 1)] ?? null;
        branchHeadReads += 1;
        return head === null
          ? new Response(JSON.stringify({ message: "Branch not found" }), { status: 404 })
          : new Response(JSON.stringify({ commit: { sha: head } }), { status: 200 });
      }
      if (url.endsWith("/repos/tamdoma/fixture-site")) {
        return repo === null
          ? new Response(JSON.stringify({ message: "Not Found" }), { status: 404 })
          : new Response(JSON.stringify(repo), { status: 200 });
      }
      return new Response(JSON.stringify({ message: `unexpected github request ${url}` }), { status: 500 });
    }
    if (url.startsWith("https://api.cloudflare.com/")) {
      if (url.endsWith("/workers/scripts")) {
        return new Response(JSON.stringify({ success: true, result: workerScripts }), { status: 200 });
      }
      if (url.endsWith("/deployments")) {
        return new Response(JSON.stringify({ success: true, result: { deployments } }), { status: 200 });
      }
      if (url.endsWith("/workers/domains")) {
        return new Response(JSON.stringify({ success: true, result: workerDomains }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1, message: `unexpected cloudflare request ${url}` }] }), { status: 500 });
    }
    if (url.startsWith("https://")) {
      const pathname = new URL(url).pathname;
      if (routeErrors[pathname] !== undefined) throw new Error(routeErrors[pathname]);
      return new Response("<html><title>ok</title></html>", {
        status: routeStatuses[pathname] ?? 200,
        headers: { "content-type": "text/html" },
      });
    }
    return new Response("not found", { status: 404 });
  });
  return requests;
};

const joinGithubClient = (options: JoinFetchOptions = {}): GithubRestClient => ({
  getRepo: async (owner, name) => options.repo === undefined
    ? { id: 987654, full_name: `${owner}/${name}` }
    : options.repo,
  getBranchHead: async () => options.branchHead ?? "a".repeat(40),
  resolveRepoId: async () => "987654",
  createRepo: async () => "987654",
});

const joinCfClient = (options: JoinFetchOptions = {}): CfRestClient => ({
  ...createRollbackClient([], [], [], "active"),
  listWorkerScripts: async () => options.workerScripts ?? [{ id: "fixture-site", tag: "worker-tag-1" }],
  listDeployments: async () => options.deployments ?? [],
  listWorkerDomains: async () => options.workerDomains ?? [
    { hostname: "www.example.test", service: "fixture-site" },
    { hostname: "example.test", service: "fixture-site" },
  ],
});

const hubFixtureAccount: DeployAccount = {
  label: "primary",
  cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
  cf_api_token_env: "CF_WORKERS_API_TOKEN",
  github_owner: "tamdoma",
  github_provider_account_id: "123456",
  workers_dev_subdomain: "tamdoma",
  github_token_env: "GITHUB_REPO_TOKEN",
};

const passingHubCheck = (): HubCheckResult => ({
  pass: true,
  parts: {
    recorded_hub: { pass: true, detail: "repo tamdoma/fixture-site worker fixture-site" },
    github_repo: { pass: true, detail: "GitHub repo id 987654 matches recorded id" },
    worker_script: { pass: true, detail: "Worker fixture-site is listed" },
    worker_domains: { pass: true, detail: "2 domains attached to fixture-site" },
    liveness_routes: { pass: true, detail: "2 route checks returned 200" },
  },
  checkedAt: "2026-10-01T09:00:00.000Z",
});

test("hub check passes on recorded repo, worker, domains and liveness", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response("<html></html>", { status: 200 }));
  const result = await runHubCheck(joinProjectConfig({ live_commit_sha: "a".repeat(40) }), hubFixtureAccount, joinCfClient(), joinGithubClient());
  expect(result.pass).toBe(true);
  expect(Object.values(result.parts).every((part) => part.pass)).toBe(true);
});

test("hub check fails the recorded_hub part when the config lacks go-live completion", async () => {
  const config = joinProjectConfig({ live_commit_sha: "a".repeat(40) });
  const { completed_at, ...goLiveRest } = config.go_live;
  const incomplete: ProjectDeployConfig = { ...config, go_live: goLiveRest };
  const result = await runHubCheck(incomplete, hubFixtureAccount, joinCfClient(), joinGithubClient());
  expect(result.pass).toBe(false);
  expect(result.parts.recorded_hub.pass).toBe(false);
  expect(result.parts.recorded_hub.detail).toContain("completed_at");
});

test("hub check fails the github_repo part when the repo id differs", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response("<html></html>", { status: 200 }));
  const githubClient: GithubRestClient = { ...joinGithubClient(), getRepo: async () => ({ id: 111, full_name: "tamdoma/fixture-site" }) };
  const result = await runHubCheck(joinProjectConfig({ live_commit_sha: "a".repeat(40) }), hubFixtureAccount, joinCfClient(), githubClient);
  expect(result.pass).toBe(false);
  expect(result.parts.github_repo.pass).toBe(false);
  expect(result.parts.github_repo.detail).toContain("does not match recorded");
  expect(result.parts.worker_script.pass).toBe(true);
  expect(result.parts.liveness_routes.pass).toBe(true);
});

test("hub check fails the github_repo part when the repo is absent", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response("<html></html>", { status: 200 }));
  const result = await runHubCheck(joinProjectConfig({ live_commit_sha: "a".repeat(40) }), hubFixtureAccount, joinCfClient(), joinGithubClient({ repo: null }));
  expect(result.pass).toBe(false);
  expect(result.parts.github_repo.pass).toBe(false);
  expect(result.parts.github_repo.detail).toContain("was not found");
});

test("hub check fails the worker_script part when the worker is not listed", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response("<html></html>", { status: 200 }));
  const result = await runHubCheck(
    joinProjectConfig({ live_commit_sha: "a".repeat(40) }),
    hubFixtureAccount,
    joinCfClient({ workerScripts: [{ id: "other-worker", tag: "other-tag" }] }),
    joinGithubClient(),
  );
  expect(result.pass).toBe(false);
  expect(result.parts.worker_script.pass).toBe(false);
  expect(result.parts.worker_script.detail).toContain("fixture-site");
  expect(result.parts.worker_domains.pass).toBe(true);
});

test("hub check fails worker_domains when a domain hangs on another worker", async () => {
  globalThis.fetch = fixtureFetch(async () => new Response("<html></html>", { status: 200 }));
  const result = await runHubCheck(
    joinProjectConfig({ live_commit_sha: "a".repeat(40) }),
    hubFixtureAccount,
    joinCfClient({
      workerDomains: [
        { hostname: "www.example.test", service: "fixture-site" },
        { hostname: "example.test", service: "someone-elses-worker" },
      ],
    }),
    joinGithubClient(),
  );
  expect(result.pass).toBe(false);
  expect(result.parts.worker_domains.pass).toBe(false);
  expect(result.parts.worker_domains.detail).toContain("example.test");
  expect(result.parts.liveness_routes.pass).toBe(true);
});

test("hub check fails liveness_routes when a route does not answer 200", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput) => new Response("<html></html>", {
    status: new URL(String(input)).hostname === "example.test" ? 503 : 200,
  }));
  const result = await runHubCheck(joinProjectConfig({ live_commit_sha: "a".repeat(40) }), hubFixtureAccount, joinCfClient(), joinGithubClient());
  expect(result.pass).toBe(false);
  expect(result.parts.liveness_routes.pass).toBe(false);
  expect(result.parts.liveness_routes.detail).toContain("example.test");
  expect(result.parts.worker_domains.pass).toBe(true);
});

test("deploy mode selects create without a recorded hub and join on a passing hub", () => {
  const config = joinProjectConfig({ live_commit_sha: "a".repeat(40) });
  expect(deployModeFor(null, null)).toBe("create");
  const { completed_at, ...goLiveRest } = config.go_live;
  const noHub: ProjectDeployConfig = { ...config, go_live: goLiveRest };
  expect(deployModeFor(noHub, null)).toBe("create");
  expect(deployModeFor(noHub, passingHubCheck())).toBe("create");
  expect(deployModeFor(config, passingHubCheck())).toBe("join");
});

test("deploy mode halts HUB_CHECK_FAILED on a failing hub and on a missing receipt", () => {
  const config = joinProjectConfig({ live_commit_sha: "a".repeat(40) });
  const failing = passingHubCheck();
  failing.pass = false;
  failing.parts.worker_script = { pass: false, detail: "Worker fixture-site is not listed among 1 scripts" };
  try {
    deployModeFor(config, failing);
    expect.unreachable("deployModeFor must halt on a failing hub");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("HUB_CHECK_FAILED");
    expect((error as DeployHalt).context.failed_parts).toContain("worker_script");
  }
  try {
    deployModeFor(config, null);
    expect.unreachable("a recorded hub with no receipt must not select create");
  } catch (error) {
    expect((error as DeployHalt).code).toBe("HUB_CHECK_FAILED");
    expect((error as DeployHalt).context.failed_parts).toBe("hub check absent");
  }
});

test("prep handoff without offer_slug runs create unchanged on a recorded hub config", async () => {
  const fixture = await createFixture("join-absent-slug-create");
  await writeFixtureRegistry(joinRegistryPathFor(fixture));
  await writeYaml(fixture.projectConfigPath, joinProjectConfig({ live_commit_sha: "a".repeat(40) }));
  globalThis.fetch = fixtureFetch(async () => {
    throw new Error("hub check must not run without offer_slug");
  });
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as Record<string, unknown>;
  expect(wranglerConfig.name).toBe("fixture-site");
  expect(existsSync(path.join(fixture.logsDir, HUB_CHECK_FILE_NAME))).toBe(false);
});

test("extension-phase prep handoff with offer_slug runs join", async () => {
  const fixture = await createFixture("join-prep-extension-handoff");
  await writeJoinFixture(fixture);
  installJoinFetch();
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as {
    subroutines?: string[];
  };
  handoff.subroutines = ["prep/emit-deploy-config"];
  await writeJson(fixture.prepHandoffPath, handoff);
  await rm(joinReceiptPathFor(fixture));

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({ code: "FORM_RECEIPT_MISSING" });

  expect(existsSync(path.join(fixture.logsDir, HUB_CHECK_FILE_NAME))).toBe(true);
});

test("extension-phase bring_up handoff with offer_slug runs join bring_up", async () => {
  const fixture = await createFixture("join-bring-up-extension-handoff");
  const { candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: candidateSha,
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  installJoinFetch({ branchHead: candidateSha, deployments: [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }] });
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as {
    subroutines?: string[];
  };
  handoff.subroutines = ["phases/bring-up"];
  await writeJson(fixture.bringUpHandoffPath, handoff);

  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

  expect("deployment_id" in evidence).toBe(true);
  if ("deployment_id" in evidence) {
    expect(evidence.deployment_id).toBe("dep-join-1");
    expect(evidence.offer_slug).toBe("offer-b");
  }
});

test("join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate", async () => {
  const fixture = await createFixture("join-prep-clean");
  const { liveSha, candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  installJoinFetch();
  const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
  await writeFile(wranglerPath, "// wrangler config predates join prep\n");
  const configBefore = await readFile(fixture.projectConfigPath);
  const wranglerBefore = await readFile(wranglerPath);

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect("hub_check_path" in evidence).toBe(true);
  if (!("hub_check_path" in evidence)) return;
  const joinEvidence = evidence as JoinPrepEvidence;
  expect(joinEvidence.offer_slug).toBe("offer-b");
  expect(joinEvidence.candidate_sha).toBe(candidateSha);
  expect(joinEvidence.branch_head_read).toBe(false);
  expect(typeof joinEvidence.prep_at).toBe("string");
  expect(joinEvidence.emitted_optional_routes).toEqual([]);
  expect(await readFile(wranglerPath)).toEqual(wranglerBefore);
  expect(await readFile(fixture.projectConfigPath)).toEqual(configBefore);
  const hubCheck = JSON.parse(await readFile(path.join(fixture.logsDir, HUB_CHECK_FILE_NAME), "utf8")) as HubCheckResult;
  expect(hubCheck.pass).toBe(true);
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(true);
  expect(validateWithSchema(deployLogSchema, joinEvidence)).toBe(true);
}, 300000);

test("emittedOptionalRoutes intersects optional routes with the candidate capture", () => {
  expect(emittedOptionalRoutes(["/offer-b/privacy"], ["/", "/offer-b", "/offer-b/privacy"])).toEqual(["/offer-b/privacy"]);
  expect(emittedOptionalRoutes(["/offer-b/privacy"], ["/", "/offer-b"])).toEqual([]);
  expect(emittedOptionalRoutes(["/offer-b/privacy/"], ["/offer-b/privacy"])).toEqual(["/offer-b/privacy/"]);
  expect(emittedOptionalRoutes([], ["/offer-b/privacy"])).toEqual([]);
});

test("join prep reads the branch head as live commit when none is recorded", async () => {
  const fixture = await createFixture("join-prep-branch-head");
  const { liveSha, candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture);
  installJoinFetch({ branchHead: liveSha });

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect("hub_check_path" in evidence).toBe(true);
  if (!("hub_check_path" in evidence)) return;
  const joinEvidence = evidence as JoinPrepEvidence;
  expect(joinEvidence.branch_head_read).toBe(true);
  expect(joinEvidence.candidate_sha).toBe(candidateSha);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.live_commit_sha).toBe(liveSha);
  expect(typeof config.live_commit_at).toBe("string");
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(true);
}, 300000);

test("join prep records an unbuilt liveness route as notBuilt", async () => {
  const fixture = await createFixture("join-prep-known-route-not-built");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"] });
  installJoinFetch();

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect("hub_check_path" in evidence).toBe(true);
  if (!("hub_check_path" in evidence)) return;
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(true);
  expect(gate.notBuilt).toContain("/emdash-hub");
  expect(gate.notBuilt).toContain("/offer-a");
}, 300000);

test("join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped", async () => {
  const fixture = await createFixture("join-prep-dropped-live-route");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await rm(path.join(fixture.projectRoot, "src-site", "about"), { recursive: true, force: true });
  await gitInProject(fixture.projectRoot, ["add", "-A"]);
  await gitInProject(fixture.projectRoot, ["commit", "-qm", "candidate drops about"]);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"] });
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });

  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(false);
  expect(gate.diffs.some((diff) => diff.route === "/about" && diff.kind === "missing")).toBe(true);
  expect(gate.notBuilt).toContain("/emdash-hub");
}, 300000);

test("join prep refuses an emdash hub with uncompared protected routes", async () => {
  const fixture = await createFixture("join-prep-emdash-uncompared");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"], runtime: "emdash" });
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("UNCHANGED_OUTPUT_NOT_COMPARED");
  expect(haltError.context.uncompared_routes).toBe("/emdash-hub,/offer-a");
  expect(haltError.message).toContain("/emdash-hub");
  expect(haltError.message).toContain("/offer-a");
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult & { uncompared?: string[] };
  expect(gate.pass).toBe(false);
  expect(gate.uncompared).toEqual(["/emdash-hub", "/offer-a"]);
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("UNCHANGED_OUTPUT_NOT_COMPARED");
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(false);
  const logPath = path.join(fixture.logsDir, "prep.log");
  expect(existsSync(logPath) && (await readFile(logPath, "utf8")).includes("DONE")).toBe(false);
}, 300000);

test("join prep refuses an emdash hub listing only the uncompared protected route", async () => {
  const fixture = await createFixture("join-prep-emdash-partial");
  const offerAPage = { "offer-a/index.html": "<html><body>offer a</body></html>" };
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot, { liveFiles: offerAPage, candidateFiles: offerAPage });
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"], runtime: "emdash" });
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("UNCHANGED_OUTPUT_NOT_COMPARED");
  expect(haltError.context.uncompared_routes).toBe("/emdash-hub");
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult & { uncompared?: string[] };
  expect(gate.pass).toBe(false);
  expect(gate.uncompared).toEqual(["/emdash-hub"]);
}, 300000);

test("join prep on an emdash hub passes when every protected route is compared", async () => {
  const fixture = await createFixture("join-prep-emdash-compared");
  const offerAPage = { "offer-a/index.html": "<html><body>offer a</body></html>" };
  const { liveSha, candidateSha } = await materializeJoinRepo(fixture.projectRoot, { liveFiles: offerAPage, candidateSameAsLive: true });
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, runtime: "emdash" });
  installJoinFetch();

  seedDeployDispatchContext("join-prep-emdash-compared", fixture.prepHandoffPath, path.join(fixture.logsDir, "prep.log"));
  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

  expect("hub_check_path" in evidence).toBe(true);
  if (!("hub_check_path" in evidence)) return;
  const joinEvidence = evidence as JoinPrepEvidence;
  expect(joinEvidence.candidate_sha).toBe(candidateSha);
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult & { uncompared?: string[] };
  expect(gate.pass).toBe(true);
  expect(gate.uncompared).toBeUndefined();
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(true);
  await expectDoneFacts(path.join(fixture.logsDir, "prep.log"), "workers-prep.json");
}, 300000);

test("join prep refuses an emdash hub on a protected route the dist server answers 404", async () => {
  const fixture = await createFixture("join-prep-emdash-dotted-404");
  const files = {
    "offer-a/index.html": "<html><body>offer a</body></html>",
    "release/v1.0/index.html": "<html><body>release</body></html>",
  };
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot, { liveFiles: files, candidateFiles: files });
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/release/v1.0"], runtime: "emdash" });
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("UNCHANGED_OUTPUT_NOT_COMPARED");
  expect(haltError.context.uncompared_routes).toBe("/release/v1.0");
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult & { uncompared?: string[] };
  expect(gate.uncompared).toEqual(["/release/v1.0"]);
  const capture = await readDistSite(path.join(fixture.projectRoot, "src-site"));
  expect(capture.routes["/release/v1.0"].documentStatus).toBe(404);
}, 300000);

test("join prep refuses an emdash hub when a protected live-built route is dropped", async () => {
  const fixture = await createFixture("join-prep-emdash-dropped-live-route");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await rm(path.join(fixture.projectRoot, "src-site", "about"), { recursive: true, force: true });
  await gitInProject(fixture.projectRoot, ["add", "-A"]);
  await gitInProject(fixture.projectRoot, ["commit", "-qm", "candidate drops about"]);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub", "/about"], runtime: "emdash" });
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toMatchObject({
    code: "UNCHANGED_OUTPUT_NOT_COMPARED",
    context: { uncompared_routes: "/about,/emdash-hub,/offer-a" },
  });

  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(false);
  expect(gate.uncompared).toEqual(["/about", "/emdash-hub", "/offer-a"]);
  expect(gate.diffs.some((diff) => diff.route === "/about" && diff.kind === "missing")).toBe(true);
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string; context: { uncompared_routes: string } };
  expect(deployError).toMatchObject({
    error_code: "UNCHANGED_OUTPUT_NOT_COMPARED",
    context: { uncompared_routes: "/about,/emdash-hub,/offer-a" },
  });
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(false);
  const logPath = path.join(fixture.logsDir, "prep.log");
  expect(existsSync(logPath) && (await readFile(logPath, "utf8")).includes("DONE")).toBe(false);
}, 300000);

test("join prep halts FORM_RECEIPT_MISSING naming the absent receipt", async () => {
  const fixture = await createFixture("join-prep-receipt-missing");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  await rm(joinReceiptPathFor(fixture));
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("FORM_RECEIPT_MISSING");
  expect(haltError.context.forms_source_ref).toBe("/.spec/shared/business/integrations/formspark.yaml");
  expect(haltError.context.offer_slug).toBe("offer-b");
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("FORM_RECEIPT_MISSING");
  expect(existsSync(path.join(fixture.logsDir, "unchanged-output.json"))).toBe(false);
});

test("join prep halts FORM_RECEIPT_NOT_READY naming the pending key", async () => {
  const fixture = await createFixture("join-prep-receipt-pending");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  await writeYaml(joinReceiptPathFor(fixture), {
    schema: "formspark-receipt-v1",
    entries: [
      { key: "offer/offer-a/lead", protection: "ready" },
      { key: "offer/offer-b/lead", protection: "pending" },
    ],
  });
  installJoinFetch();

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("FORM_RECEIPT_NOT_READY");
  expect(haltError.context.protection).toBe("offer/offer-b/lead:pending");
  expect(haltError.context.offer_slug).toBe("offer-b");
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("FORM_RECEIPT_NOT_READY");
  expect(existsSync(path.join(fixture.logsDir, "unchanged-output.json"))).toBe(false);
});

const joinFormReport = (overrides?: Partial<{ policy_status: "headers" | "no_headers"; pages: string[]; findings: Array<{ page: string; form_index: number; form_action: string; reason: string; detail: string; violations: [] }> }>) => ({
  dist_root: "",
  policy_status: overrides?.policy_status ?? "no_headers",
  pages: overrides?.pages ?? ["/", "/offer-b"],
  findings: overrides?.findings ?? [],
  violations: [],
  aborted_requests: [],
  skipped_forms: [],
  limits: "",
});

const joinFormFinding = (page: string) => ({
  page,
  form_index: 0,
  form_action: "https://submit-form.com/x",
  reason: "csp_refused",
  detail: "submit refused by policy",
  violations: [] as [],
});

test("join prep halts FORM_DELIVERY_FAILED with owning offers and keeps the gate result", async () => {
  const fixture = await createFixture("join-prep-form-delivery-failed");
  const { liveSha, candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  installJoinFetch();
  const calls: string[] = [];
  const verifyFormDelivery = async (distRoot: string) => {
    calls.push(distRoot);
    return joinFormReport({ findings: [joinFormFinding("/offer-b"), joinFormFinding("/")] });
  };

  seedDeployDispatchContext("join-prep-form-delivery-failed", fixture.prepHandoffPath, path.join(fixture.logsDir, "prep.log"));
  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery });
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("FORM_DELIVERY_FAILED");
  expect(calls.length).toBe(1);
  expect(haltError.context.offer_slug).toBe("offer-b");
  expect(haltError.context.candidate_sha).toBe(candidateSha);
  expect(haltError.context.policy_status).toBe("no_headers");
  const findings = JSON.parse(String(haltError.context.findings)) as Array<{ page: string; owner: string }>;
  expect(findings.find((finding) => finding.page === "/offer-b")?.owner).toBe("offer-b");
  expect(findings.find((finding) => finding.page === "/")?.owner).toBe("hub");
  expect(existsSync(path.join(fixture.logsDir, "unchanged-output.json"))).toBe(true);
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(true);
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(false);
  await expectFailedFacts(path.join(fixture.logsDir, "prep.log"), "FORM_DELIVERY_FAILED");
}, 300000);

test("formFindingOwner resolves exact, longest-prefix, folder and hub ownership", async () => {
  const { formFindingOwner } = await import("../scripts/deploy-core");
  const entry = (slug: string, routes: string[], folders: string[], optional_routes?: string[]): OfferEntry =>
    ({ slug, routes, folders, ...(optional_routes === undefined ? {} : { optional_routes }) });
  const offers = [
    entry("offer-a", ["/offer-a"], ["src/offers/offer-a/", "public/offers/offer-a/"]),
    entry("offer-b", ["/offer-b"], ["src/offers/offer-b/", "public/offers/offer-b/"], ["/offer-b/privacy"]),
  ];
  expect(formFindingOwner("/offer-b", offers)).toBe("offer-b");
  expect(formFindingOwner("/offer-b/", offers)).toBe("offer-b");
  expect(formFindingOwner("/offer-b/privacy", offers)).toBe("offer-b");
  expect(formFindingOwner("/offer-a/thank-you", offers)).toBe("offer-a");
  expect(formFindingOwner("/offers/offer-a/banner.png", offers)).toBe("offer-a");
  expect(formFindingOwner("/nowhere", offers)).toBe("hub");
  expect(formFindingOwner("/", offers)).toBe("hub");
  const nested = [
    entry("x", ["/x"], []),
    entry("xy", ["/x/y"], []),
    entry("asub", ["/a/sub"], []),
    entry("a", ["/a"], []),
  ];
  expect(formFindingOwner("/x/y", nested)).toBe("xy");
  expect(formFindingOwner("/a/sub/deep", nested)).toBe("asub");
  const tie = [entry("first", ["/tie"], []), entry("second", ["/tie"], [])];
  expect(formFindingOwner("/tie", tie)).toBe("first");
});

test("join prep raises UNCHANGED_OUTPUT_FAILED instead of the form halt", async () => {
  const fixture = await createFixture("join-prep-gate-beats-form-halt");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await rm(path.join(fixture.projectRoot, "src-site", "about"), { recursive: true, force: true });
  await gitInProject(fixture.projectRoot, ["add", "-A"]);
  await gitInProject(fixture.projectRoot, ["commit", "-qm", "candidate drops about"]);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"] });
  installJoinFetch();
  const calls: string[] = [];
  const verifyFormDelivery = async (distRoot: string) => {
    calls.push(distRoot);
    return joinFormReport({ findings: [joinFormFinding("/offer-b")] });
  };

  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery });
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
  expect(calls.length).toBe(1);
  const gate = JSON.parse(await readFile(path.join(fixture.logsDir, "unchanged-output.json"), "utf8")) as GateResult;
  expect(gate.pass).toBe(false);
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(false);
}, 300000);

test("join prep hands the live candidate dist to the check and discards it after failure", async () => {
  const fixture = await createFixture("join-prep-form-dist-discard-fail");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  installJoinFetch();
  let captured = "";
  let candidatePageDuringCall = false;
  const verifyFormDelivery = async (distRoot: string) => {
    captured = distRoot;
    candidatePageDuringCall = existsSync(path.join(distRoot, "offer-b", "index.html"));
    return joinFormReport({ findings: [joinFormFinding("/")] });
  };

  // try/catch, not expect().rejects: bun's async-expect multiplies the cost
  // of every await inside a browser-heavy promise (~105 s measured here;
  // sibling halt tests in this file use the same pattern).
  let thrown: unknown;
  try {
    await runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery });
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toMatchObject({ code: "FORM_DELIVERY_FAILED" });

  expect(captured).not.toBe("");
  expect(candidatePageDuringCall).toBe(true);
  expect(existsSync(captured)).toBe(false);
});

test("join prep discards the candidate dist after a passing check", async () => {
  const fixture = await createFixture("join-prep-form-dist-discard-pass");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  installJoinFetch();
  let captured = "";
  let candidatePageDuringCall = false;
  const verifyFormDelivery = async (distRoot: string) => {
    captured = distRoot;
    candidatePageDuringCall = existsSync(path.join(distRoot, "offer-b", "index.html"));
    return joinFormReport({ findings: [] });
  };

  await runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery });

  expect(captured).not.toBe("");
  expect(candidatePageDuringCall).toBe(true);
  expect(existsSync(captured)).toBe(false);
}, 300000);

test("join prep records form_delivery in valid prep evidence and evidence without it still validates", async () => {
  const fixture = await createFixture("join-prep-form-delivery-evidence");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  installJoinFetch();
  const verifyFormDelivery = async () => joinFormReport({ findings: [] });

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery });

  expect("hub_check_path" in evidence).toBe(true);
  if (!("hub_check_path" in evidence)) return;
  const joinEvidence = evidence as JoinPrepEvidence;
  expect(joinEvidence.form_delivery).toEqual({ policy_status: "no_headers", pages: 2 });
  expect(validateWithSchema(deployLogSchema, joinEvidence)).toBe(true);
  const persisted = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-prep.json"), "utf8")) as JoinPrepEvidence;
  expect(persisted.form_delivery).toEqual({ policy_status: "no_headers", pages: 2 });
  const { form_delivery: _omitted, ...withoutFormDelivery } = persisted;
  expect(validateWithSchema(deployLogSchema, withoutFormDelivery)).toBe(true);
}, 300000);

test("dry-run join prep never invokes the form-delivery check", async () => {
  const fixture = await createFixture("join-prep-form-delivery-dry-run");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  const handoff = await readHandoff(fixture.prepHandoffPath) as Parameters<typeof runJoinPrep>[1];
  handoff.inputs.dry_run = true;
  const join: Parameters<typeof runJoinPrep>[3] = {
    config: joinProjectConfig({ live_commit_sha: liveSha }),
    account: {
      ...hubFixtureAccount,
      resolved_account_id: "account-1",
      resolved_api_token: "test-token",
      resolved_build_token_uuid: "build-token-1",
    },
    cfClient: joinCfClient(),
    githubClient: joinGithubClient(),
    hubCheck: passingHubCheck(),
  };
  const calls: string[] = [];
  const verifyFormDelivery = async (distRoot: string) => {
    calls.push(distRoot);
    return joinFormReport({ findings: [joinFormFinding("/")] });
  };

  const evidence = await runJoinPrep("t8-dry-run", handoff, "offer-b", join, { verifyFormDelivery });

  expect(calls.length).toBe(0);
  expect(evidence.form_delivery).toBeUndefined();
  expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
}, 300000);

test("emdash join prep never invokes the form-delivery check", async () => {
  const fixture = await createFixture("join-prep-form-delivery-emdash");
  const offerAPage = { "offer-a/index.html": "<html><body>offer a</body></html>" };
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot, { liveFiles: offerAPage, candidateSameAsLive: true });
  await writeJoinFixture(fixture, { live_commit_sha: liveSha, runtime: "emdash" });
  installJoinFetch();
  const calls: string[] = [];
  const verifyFormDelivery = async (distRoot: string) => {
    calls.push(distRoot);
    return joinFormReport({ findings: [joinFormFinding("/")] });
  };

  const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery });

  expect(calls.length).toBe(0);
  expect("hub_check_path" in evidence).toBe(true);
  if (!("hub_check_path" in evidence)) return;
  const joinEvidence = evidence as JoinPrepEvidence;
  expect(joinEvidence.form_delivery).toBeUndefined();
}, 300000);

test("join prep receipt halts fire before the form check", async () => {
  const fixture = await createFixture("join-prep-receipt-before-form-check");
  const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: liveSha });
  await rm(joinReceiptPathFor(fixture));
  installJoinFetch();
  const calls: string[] = [];
  const verifyFormDelivery = async (distRoot: string) => {
    calls.push(distRoot);
    return joinFormReport({ findings: [joinFormFinding("/")] });
  };

  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath), { verifyFormDelivery }))
    .rejects.toMatchObject({ code: "FORM_RECEIPT_MISSING" });

  expect(calls.length).toBe(0);
}, 300000);

const installJoinBringUpStubs = async (
  options: JoinFetchOptions = {},
): Promise<{ requests: CloudflareRequest[]; stubRequests: CloudflareRequest[]; spawnedCmds: string[][] }> => {
  const stubRequests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
  const bringUpFetch = globalThis.fetch;
  const spawnedCmds: string[][] = [];
  const spawnStub = Bun.spawn;
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]) => {
    const cmd = Array.isArray(input) ? input : input.cmd;
    spawnedCmds.push(cmd.map(String));
    return spawnStub(input);
  }) as typeof Bun.spawn;
  const requests = installJoinFetch(options);
  const joinAwareFetch = globalThis.fetch;
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
    const url = String(input);
    if (url.includes("api.github.com") || url.includes("api.cloudflare.com") || url.includes("example.test")) {
      return await joinAwareFetch(input, init);
    }
    return await bringUpFetch(input, init);
  });
  return { requests, stubRequests, spawnedCmds };
};

test("join bring_up waits on deployments and forbids deploy, trigger and connection calls", async () => {
  const fixture = await createFixture("join-bring-up-forbidden-calls");
  const { candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: candidateSha,
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  const { requests, stubRequests, spawnedCmds } = await installJoinBringUpStubs({
    branchHead: candidateSha,
    deployments: [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }],
  });

  seedDeployDispatchContext("join-bring-up-forbidden-calls", fixture.bringUpHandoffPath, path.join(fixture.logsDir, "bring-up.log"));
  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

  expect("deployment_id" in evidence).toBe(true);
  if (!("deployment_id" in evidence)) return;
  const joinEvidence = evidence as JoinBringUpEvidence;
  expect(joinEvidence.deployment_id).toBe("dep-join-1");
  expect(joinEvidence.candidate_sha).toBe(candidateSha);
  expect(joinEvidence.prep_at).toBe("2026-10-01T09:00:00.000Z");
  expect(joinEvidence.correlation_limit).toContain("no proven read ties a deployment id to a commit sha");
  const seenRequests = [...requests, ...stubRequests];
  expect(seenRequests.some((request) => request.url.includes("/deployments"))).toBe(true);
  expect(spawnedCmds.every((cmd) => !cmd.includes("wrangler"))).toBe(true);
  expect(seenRequests.some((request) => request.url.includes("/builds/triggers"))).toBe(false);
  expect(seenRequests.some((request) => request.url.includes("/builds/repos/connections"))).toBe(false);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.live_commit_sha).toBe(candidateSha);
  expect(validateWithSchema(deployLogSchema, joinEvidence)).toBe(true);
  await expectDoneFacts(path.join(fixture.logsDir, "bring-up.log"), "workers-bring-up.json");
});

test("join bring_up halts JOIN_HEAD_MOVED when the production head moved after prep", async () => {
  const fixture = await createFixture("join-bring-up-head-moved");
  await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: "b".repeat(40),
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  const { requests, spawnedCmds } = await installJoinBringUpStubs({
    branchHead: "c".repeat(40),
    deployments: [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }],
  });

  await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "JOIN_HEAD_MOVED" });

  expect(requests.some((request) => request.url.includes("api.github.com"))).toBe(true);
  expect(spawnedCmds.every((cmd) => !cmd.includes("wrangler"))).toBe(true);
  expect(requests.some((request) => request.url.includes("/deployments"))).toBe(false);
});

test("join bring_up halts JOIN_HEAD_MOVED when the production head moves during the deployment poll", async () => {
  const fixture = await createFixture("join-bring-up-head-moved-during-poll");
  const { candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  const movedSha = "d".repeat(40);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: candidateSha,
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  const { requests } = await installJoinBringUpStubs({
    branchHeads: [candidateSha, movedSha],
    deployments: [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }],
  });

  let thrown: unknown;
  try {
    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(DeployHalt);
  const haltError = thrown as DeployHalt;
  expect(haltError.code).toBe("JOIN_HEAD_MOVED");
  expect(haltError.context.candidate_sha).toBe(candidateSha);
  expect(haltError.context.branch_head).toBe(movedSha);

  expect(requests.filter((request) => request.url.endsWith("/branches/main")).length).toBe(2);
  expect(requests.some((request) => request.url.includes("/deployments"))).toBe(true);
  expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.live_commit_sha).toBe("a".repeat(40));
});

test("join bring_up times out with the last deployment list when nothing lands", async () => {
  const fixture = await createFixture("join-bring-up-timeout");
  const { candidateSha } = await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), build_poll_budget_seconds: 15 });
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: candidateSha,
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  await installJoinBringUpStubs({ branchHead: candidateSha, deployments: [] });

  await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "BUILD_POLL_FAILED" });

  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    context?: Record<string, unknown>;
  };
  expect(deployError.error_code).toBe("BUILD_POLL_FAILED");
  expect(deployError.context?.last_deployments).toBe("[]");
});

test("listDeployments parses the recorded real deployments response", async () => {
  const replay = JSON.parse(await readFile(
    path.join(".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "workers-deployments", "response-2026-09-30.json"),
    "utf8",
  )) as { envelope: unknown };
  globalThis.fetch = fixtureFetch(async () => new Response(JSON.stringify(replay.envelope), { status: 200 }));
  const client = createCfRestClient({
    ...hubFixtureAccount,
    resolved_account_id: "account-1",
    resolved_api_token: "token",
    resolved_build_token_uuid: null,
  }, false);
  const deployments = await client.listDeployments("offer-test-hub");
  expect(deployments.length).toBe(8);
  expect(deployments[0]).toEqual({ id: "957e155c-b08d-4c4f-9599-328df5299ff3", created_on: "2026-09-30T06:19:43.949528Z", versions: [{ version_id: "048db193-db7f-4489-b50d-08e2c2ae40da", percentage: 100 }] });
});

test("join go-live checks every offer route on each custom domain with no mutation calls", async () => {
  const fixture = await createFixture("join-go-live-clean");
  await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  const configBefore = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(configBefore.go_live.completed_at).toBe("2026-09-30T00:00:00.000Z");
  await writeJson(path.join(fixture.logsDir, HUB_CHECK_FILE_NAME), passingHubCheck());
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: "b".repeat(40),
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  const requests = installJoinFetch();
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

  seedDeployDispatchContext("join-go-live-clean", fixture.goLiveHandoffPath, path.join(fixture.logsDir, "go-live.log"));
  const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));

  expect("offer_slug" in evidence).toBe(true);
  if (!("offer_slug" in evidence)) return;
  const joinEvidence = evidence as JoinGoLiveEvidence;
  const expectedUrls = [
    "https://www.example.test/offer-b", "https://www.example.test/offer-b/privacy", "https://www.example.test/offer-a", "https://www.example.test/",
    "https://example.test/offer-b", "https://example.test/offer-b/privacy", "https://example.test/offer-a", "https://example.test/",
  ].sort();
  expect(joinEvidence.route_statuses.map((status) => status.url).sort()).toEqual(expectedUrls);
  expect(joinEvidence.route_statuses.every((status) => status.status === 200)).toBe(true);
  expect(requests.some((request) => request.url.includes("api.cloudflare.com") || request.url.includes("api.github.com"))).toBe(false);
  expect(requests.some((request) => request.url.includes("dns_records") || request.url.includes("certificate_packs") || request.url.includes("workers/domains") && request.method !== "GET" || request.url.includes("rulesets"))).toBe(false);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.go_live.completed_at).not.toBe("2026-09-30T00:00:00.000Z");
  expect(Date.parse(config.go_live.completed_at ?? "")).not.toBeNaN();
  expect(validateWithSchema(deployLogSchema, joinEvidence)).toBe(true);
  await expectDoneFacts(path.join(fixture.logsDir, "go-live.log"), "workers-go-live.json");
});

test("join go-live fails a 500 route and leaves completed_at unset", async () => {
  const fixture = await createFixture("join-go-live-route-500");
  await materializeJoinRepo(fixture.projectRoot);
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await writeJson(path.join(fixture.logsDir, HUB_CHECK_FILE_NAME), passingHubCheck());
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: "b".repeat(40),
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: [],
  });
  installJoinFetch({ routeStatuses: { "/offer-b": 500 } });
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

  seedDeployDispatchContext("join-go-live-route-500", fixture.goLiveHandoffPath, path.join(fixture.logsDir, "go-live.log"));
  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath))).rejects.toMatchObject({ code: "CUSTOM_DOMAIN_HTTP_FAILED" });

  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.go_live.completed_at).toBe("2026-09-30T00:00:00.000Z");
  const evidence = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-go-live.json"), "utf8")) as JoinGoLiveEvidence;
  expect(evidence.route_statuses.some((status) => status.status === 500)).toBe(true);
  const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
  expect(deployError.error_code).toBe("CUSTOM_DOMAIN_HTTP_FAILED");
  await expectFailedFacts(path.join(fixture.logsDir, "go-live.log"), "CUSTOM_DOMAIN_HTTP_FAILED");
});

// Real reserveOffer writes offers.yaml, then the real join bring_up/go-live
// phase readers consume it over a stubbed fetch. Shared privacy (offer page
// absent) answers 404 on the optional route; split privacy (offer page built)
// answers 200. Both pass; only a real failure status like 500 fails.
const reserveJoinOffers = async (fixture: Fixture): Promise<void> => {
  await rm(path.join(joinOffersDir(fixture), "offers.yaml"), { force: true });
  for (const [slug, reservedAt] of [["offer-a", "2026-09-01T09:00:00Z"], ["offer-b", "2026-10-01T09:00:00Z"]] as const) {
    const result = reserveOffer({
      workspaceRoot: path.join(joinSpecWorkspaceDir(fixture), "website"),
      projectRoot: fixture.projectRoot,
      slug,
      variants: ["a"],
      formsSourceRef: '/.spec/shared/business/integrations/formspark.yaml',
      reservedAt,
    });
    if (!result.ok) throw new Error(`reserveOffer(${slug}) failed: ${result.message}`);
  }
};

const joinPhaseContexts = async (fixture: Fixture, branchHead: string, deployments: Array<{ id: string; created_on: string }>) => {
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const bringUpJoin = {
    config,
    account: { ...hubFixtureAccount, resolved_account_id: "account-1", resolved_api_token: "token", resolved_build_token_uuid: null },
    cfClient: joinCfClient({ deployments }),
    githubClient: joinGithubClient({ branchHead }),
    hubCheck: passingHubCheck(),
  };
  return { bringUpJoin };
};

const readHandoff = async (handoffPath: string): Promise<Parameters<typeof runJoinBringUp>[1]> => {
  const handoff = JSON.parse(await readFile(handoffPath, "utf8")) as Parameters<typeof runJoinBringUp>[1];
  handoff.outputs.log_path = resolveRepoPathField(handoff.outputs.log_path);
  handoff.inputs.project_root = resolveRepoPathField(handoff.inputs.project_root);
  handoff.inputs.project_config_path = resolveRepoPathField(handoff.inputs.project_config_path);
  return handoff;
};

const runJoinPhases = async (
  fixture: Fixture,
  options: JoinFetchOptions,
  emittedOptional: string[] = [],
): Promise<{ bringUp: JoinBringUpEvidence; goLive: JoinGoLiveEvidence }> => {
  const candidateSha = "b".repeat(40);
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: candidateSha,
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: emittedOptional,
  });
  installJoinFetch(options);
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  const { bringUpJoin } = await joinPhaseContexts(fixture, candidateSha, [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }]);
  const bringUp = await runJoinBringUp("d2-privacy-bring-up", await readHandoff(fixture.bringUpHandoffPath), "offer-b", bringUpJoin);
  // Real go-live re-reads the project config after bring_up persisted the live commit.
  const goLiveConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const goLive = await runJoinGoLive("d2-privacy-go-live", await readHandoff(fixture.goLiveHandoffPath) as Parameters<typeof runJoinGoLive>[1], "offer-b", { config: goLiveConfig, hubCheck: passingHubCheck() });
  return { bringUp, goLive };
};

test("join phases pass with shared privacy (optional route 404) on real reserved offers", async () => {
  const fixture = await createFixture("join-optional-privacy-shared");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);

  const { bringUp, goLive } = await runJoinPhases(fixture, {
    routeStatuses: { "/offer-a/privacy": 404, "/offer-b/privacy": 404 },
  });

  expect(bringUp.route_statuses.find((status) => status.url === "https://www.example.test/offer-b/privacy")?.status).toBe(404);
  expect(bringUp.route_statuses.filter((status) => status.status !== 200).every((status) => status.status === 404)).toBe(true);
  expect(goLive.route_statuses.filter((status) => status.url.endsWith("/privacy")).map((status) => status.status)).toEqual([404, 404, 404, 404]);
  expect(goLive.route_statuses.length).toBe(22);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.live_commit_sha).toBe("b".repeat(40));
  expect(config.go_live.completed_at).not.toBe("2026-09-30T00:00:00.000Z");
  expect(validateWithSchema(deployLogSchema, bringUp)).toBe(true);
  expect(validateWithSchema(deployLogSchema, goLive)).toBe(true);
});

test("join phases pass with split privacy (optional route 200) on real reserved offers", async () => {
  const fixture = await createFixture("join-optional-privacy-split");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);

  const { bringUp, goLive } = await runJoinPhases(fixture, {
    routeStatuses: { "/offer-a/privacy": 404 },
  });

  expect(bringUp.route_statuses.find((status) => status.url === "https://www.example.test/offer-b/privacy")?.status).toBe(200);
  expect(bringUp.route_statuses.find((status) => status.url === "https://www.example.test/offer-a/privacy")?.status).toBe(404);
  expect(bringUp.route_statuses.every((status) => status.status === 200 || status.status === 404)).toBe(true);
  expect(goLive.route_statuses.filter((status) => status.url.endsWith("/offer-b/privacy")).map((status) => status.status)).toEqual([200, 200]);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(config.go_live.completed_at).not.toBe("2026-09-30T00:00:00.000Z");
});

test("join phases fail when an optional route answers 500", async () => {
  const fixture = await createFixture("join-optional-route-500");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);
  const options: JoinFetchOptions = { routeStatuses: { "/offer-b/privacy": 500 } };

  await expect(runJoinPhases(fixture, options)).rejects.toMatchObject({ code: "CUSTOM_DOMAIN_HTTP_FAILED" });

  const evidence = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-bring-up.json"), "utf8")) as JoinBringUpEvidence;
  expect(evidence.route_statuses.find((status) => status.url === "https://www.example.test/offer-b/privacy")?.status).toBe(500);
});

test("join bring_up fails an emitted privacy page answering 404", async () => {
  const fixture = await createFixture("join-emitted-privacy-404-bring-up");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);

  await expect(runJoinPhases(fixture, { routeStatuses: { "/offer-b/privacy": 404 } }, ["/offer-b/privacy"]))
    .rejects.toMatchObject({ code: "CUSTOM_DOMAIN_HTTP_FAILED" });

  const evidence = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-bring-up.json"), "utf8")) as JoinBringUpEvidence;
  expect(evidence.route_statuses.find((status) => status.url === "https://www.example.test/offer-b/privacy")?.status).toBe(404);
});

test("join go-live fails an emitted privacy page answering 404 without advancing completed_at", async () => {
  const fixture = await createFixture("join-emitted-privacy-404-go-live");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);
  const candidateSha = "b".repeat(40);
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: candidateSha,
    prep_at: "2026-10-01T09:00:00.000Z",
    emitted_optional_routes: ["/offer-b/privacy"],
  });
  installJoinFetch({ routeStatuses: { "/offer-b/privacy": 404 } });
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const handoff = await readHandoff(fixture.goLiveHandoffPath) as Parameters<typeof runJoinGoLive>[1];

  await expect(runJoinGoLive("f15-go-live", handoff, "offer-b", { config, hubCheck: passingHubCheck() }))
    .rejects.toMatchObject({ code: "CUSTOM_DOMAIN_HTTP_FAILED" });

  const after = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(after.go_live.completed_at).toBe("2026-09-30T00:00:00.000Z");
});

test("join phases halt on prep evidence without an emission record before any emitted privacy 404 can pass", async () => {
  const fixture = await createFixture("join-prep-evidence-without-emission");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);
  await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
    candidate_sha: "b".repeat(40),
    prep_at: "2026-10-01T09:00:00.000Z",
  });
  installJoinFetch({ routeStatuses: { "/offer-b/privacy": 404 } });
  Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
  const { bringUpJoin } = await joinPhaseContexts(fixture, "b".repeat(40), [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }]);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const goLiveHandoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as Parameters<typeof runJoinGoLive>[1];

  await expect(runJoinBringUp("f15-old-prep-bring-up", await readHandoff(fixture.bringUpHandoffPath), "offer-b", bringUpJoin))
    .rejects.toMatchObject({ code: "INVALID_CONFIG" });
  await expect(runJoinGoLive("f15-old-prep-go-live", goLiveHandoff, "offer-b", { config, hubCheck: passingHubCheck() }))
    .rejects.toMatchObject({ code: "INVALID_CONFIG" });

  await rm(path.join(fixture.logsDir, "workers-prep.json"));
  await expect(runJoinGoLive("f15-no-prep-go-live", goLiveHandoff, "offer-b", { config, hubCheck: passingHubCheck() }))
    .rejects.toMatchObject({ code: "INVALID_CONFIG" });

  const after = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(after.go_live.completed_at).toBe("2026-09-30T00:00:00.000Z");
  expect(after.live_commit_sha).toBe("a".repeat(40));
});

describe("join draft stage", () => {
  const JOINING_ROUTES = ["/offer-b", "/offer-b/v/a", "/offer-b/disclaimer", "/offer-b/thank-you"];

  const readBringUpHandoffMutable = async (handoffPath: string): Promise<Parameters<typeof runJoinBringUp>[1]> => {
    const handoff = await readHandoff(handoffPath) as { inputs: Record<string, unknown>; outputs: object };
    handoff.inputs.join_stage = "draft";
    return handoff as Parameters<typeof runJoinBringUp>[1];
  };

  // Bring-up half of runJoinPhases with join_stage injected into the parsed
  // handoff; null leaves the handoff untouched for the no-stage regression pin.
  const runJoinDraftBringUp = async (
    fixture: Fixture,
    options: JoinFetchOptions,
    joinStage: "draft" | null = "draft",
  ): Promise<JoinBringUpEvidence> => {
    const candidateSha = "b".repeat(40);
    await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
      candidate_sha: candidateSha,
      prep_at: "2026-10-01T09:00:00.000Z",
      emitted_optional_routes: [],
    });
    installJoinFetch(options);
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
    const { bringUpJoin } = await joinPhaseContexts(fixture, candidateSha, [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }]);
    const handoff = joinStage === null
      ? await readHandoff(fixture.bringUpHandoffPath)
      : await readBringUpHandoffMutable(fixture.bringUpHandoffPath);
    return await runJoinBringUp("join-draft-bring-up", handoff, "offer-b", bringUpJoin);
  };

  const readBringUpEvidence = async (fixture: Fixture): Promise<{ join_stage?: string; route_statuses: Array<{ url: string; status: number; detail?: string }> }> =>
    JSON.parse(await readFile(path.join(fixture.logsDir, "workers-bring-up.json"), "utf8")) as { join_stage?: string; route_statuses: Array<{ url: string; status: number; detail?: string }> };

  test("join draft bring_up passes with joining routes at 404 and records join_stage", async () => {
    const fixture = await createFixture("join-draft-stage-pass");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    await reserveJoinOffers(fixture);

    await runJoinDraftBringUp(fixture, {
      routeStatuses: {
        "/offer-b": 404,
        "/offer-b/v/a": 404,
        "/offer-b/disclaimer": 404,
        "/offer-b/thank-you": 404,
      },
    });

    const evidence = await readBringUpEvidence(fixture);
    expect(evidence.join_stage).toBe("draft");
    expect(evidence.route_statuses.length).toBe(11);
    for (const status of evidence.route_statuses) {
      expect(status.status).toBe(JOINING_ROUTES.includes(new URL(status.url).pathname) ? 404 : 200);
    }
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("join draft bring_up fails a joining route answering 200", async () => {
    const fixture = await createFixture("join-draft-route-200");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    await reserveJoinOffers(fixture);

    let thrown: unknown;
    try {
      await runJoinDraftBringUp(fixture, {
        routeStatuses: {
          "/offer-b/v/a": 404,
          "/offer-b/disclaimer": 404,
          "/offer-b/thank-you": 404,
        },
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(DeployHalt);
    const haltError = thrown as DeployHalt;
    expect(haltError.code).toBe("CUSTOM_DOMAIN_HTTP_FAILED");
    const failedRoutes = haltError.context.failed_routes;
    expect(typeof failedRoutes).toBe("string");
    expect(String(failedRoutes)).toContain("https://www.example.test/offer-b -> 200");
  });

  test("join draft bring_up still fails a running route answering 404", async () => {
    const fixture = await createFixture("join-draft-running-404");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    await reserveJoinOffers(fixture);

    let thrown: unknown;
    try {
      await runJoinDraftBringUp(fixture, {
        routeStatuses: {
          "/offer-b": 404,
          "/offer-b/v/a": 404,
          "/offer-b/disclaimer": 404,
          "/offer-b/thank-you": 404,
          "/offer-a": 404,
        },
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(DeployHalt);
    const haltError = thrown as DeployHalt;
    expect(haltError.code).toBe("CUSTOM_DOMAIN_HTTP_FAILED");
    expect(String(haltError.context.failed_routes)).toContain("https://www.example.test/offer-a -> 404");
  });

  test("join draft bring_up handoff without offer_slug halts INVALID_HANDOFF before any fetch", async () => {
    const fixture = await createFixture("join-draft-no-offer-slug");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    const rawHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: Record<string, unknown> };
    delete rawHandoff.inputs.offer_slug;
    rawHandoff.inputs.join_stage = "draft";
    await writeJson(fixture.bringUpHandoffPath, rawHandoff);

    const requests = installJoinFetch();
    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });
    expect(requests).toEqual([]);
    expect(validateWithSchema(deployHandoffSchema, rawHandoff)).toBe(true);
  });

  test("join draft public bring_up rejects a static hub before any fetch", async () => {
    const fixture: Fixture = await createFixture("join-draft-public-static");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
    await writeJson(fixture.bringUpHandoffPath, await readBringUpHandoffMutable(fixture.bringUpHandoffPath));
    const requests: CloudflareRequest[] = installJoinFetch({ routeStatuses: { "/": 404 } });

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });
    expect(requests).toEqual([]);
  });

  for (const runtime of ["emdash", undefined] as const) {
    test(`join draft public bring_up rejects an unrecorded ${runtime ?? "static"} hub`, async () => {
      const fixture: Fixture = await createFixture(`join-draft-public-unrecorded-${runtime ?? "static"}`);
      await writeJoinFixture(fixture, { runtime });
      const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      const { completed_at, ...goLive }: ProjectDeployConfig["go_live"] = config.go_live;
      await writeYaml(fixture.projectConfigPath, { ...config, go_live: goLive });
      const handoff: Parameters<typeof runJoinBringUp>[1] = await readBringUpHandoffMutable(fixture.bringUpHandoffPath);
      await writeJson(fixture.bringUpHandoffPath, { ...handoff, inputs: { ...handoff.inputs, dry_run: true } });
      const requests: CloudflareRequest[] = installJoinFetch();

      await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });
      expect(requests).toEqual([]);
    });
  }

  test("join draft public bring_up rejects a missing project config before any fetch", async () => {
    const fixture: Fixture = await createFixture("join-draft-public-missing-config");
    await writeJoinFixture(fixture, { runtime: "emdash" });
    await rm(fixture.projectConfigPath);
    await writeJson(fixture.bringUpHandoffPath, await readBringUpHandoffMutable(fixture.bringUpHandoffPath));
    const requests: CloudflareRequest[] = installJoinFetch();

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "INVALID_HANDOFF" });
    expect(requests).toEqual([]);
  });

  test("join draft bring_up halts INVALID_HANDOFF on a non-emdash project before any fetch", async () => {
    const fixture = await createFixture("join-draft-static-runtime");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
    await reserveJoinOffers(fixture);
    const candidateSha = "b".repeat(40);
    await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
      candidate_sha: candidateSha,
      prep_at: "2026-10-01T09:00:00.000Z",
      emitted_optional_routes: [],
    });
    const requests = installJoinFetch();
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
    const { bringUpJoin } = await joinPhaseContexts(fixture, candidateSha, [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }]);
    let deploymentPolls = 0;
    const baseCfClient = bringUpJoin.cfClient;
    const countingCfClient: CfRestClient = {
      ...baseCfClient,
      listDeployments: async (workerName: string) => {
        deploymentPolls += 1;
        return await baseCfClient.listDeployments(workerName);
      },
    };
    const handoff = await readBringUpHandoffMutable(fixture.bringUpHandoffPath);

    await expect(runJoinBringUp("join-draft-static-bring-up", handoff, "offer-b", { ...bringUpJoin, cfClient: countingCfClient }))
      .rejects.toMatchObject({ code: "INVALID_HANDOFF" });
    expect(deploymentPolls).toBe(0);
    expect(requests).toEqual([]);
  });

  test("join_stage live fails schema and join bring_up halts INVALID_HANDOFF before any fetch", async () => {
    const fixture = await createFixture("join-draft-live-stage");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    await reserveJoinOffers(fixture);
    const candidateSha = "b".repeat(40);
    await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
      candidate_sha: candidateSha,
      prep_at: "2026-10-01T09:00:00.000Z",
      emitted_optional_routes: [],
    });
    const requests = installJoinFetch();
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
    const { bringUpJoin } = await joinPhaseContexts(fixture, candidateSha, [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }]);
    let deploymentPolls = 0;
    const baseCfClient = bringUpJoin.cfClient;
    const countingCfClient: CfRestClient = {
      ...baseCfClient,
      listDeployments: async (workerName: string) => {
        deploymentPolls += 1;
        return await baseCfClient.listDeployments(workerName);
      },
    };
    const handoff = await readHandoff(fixture.bringUpHandoffPath) as { inputs: Record<string, unknown>; outputs: object };
    handoff.inputs.join_stage = "live";
    expect(validateWithSchema(deployHandoffSchema, handoff)).toBe(false);

    await expect(runJoinBringUp("join-draft-live-bring-up", handoff as Parameters<typeof runJoinBringUp>[1], "offer-b", { ...bringUpJoin, cfClient: countingCfClient }))
      .rejects.toMatchObject({ code: "INVALID_HANDOFF" });
    expect(deploymentPolls).toBe(0);
    expect(requests).toEqual([]);
  });

  test("join bring_up without join_stage keeps 200-only checks and records no join_stage", async () => {
    const fixture = await createFixture("join-draft-no-stage-regression");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    await reserveJoinOffers(fixture);

    let thrown: unknown;
    try {
      await runJoinDraftBringUp(fixture, {
        routeStatuses: {
          "/offer-b": 404,
          "/offer-b/v/a": 404,
          "/offer-b/disclaimer": 404,
          "/offer-b/thank-you": 404,
        },
      }, null);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(DeployHalt);
    expect((thrown as DeployHalt).code).toBe("CUSTOM_DOMAIN_HTTP_FAILED");
    const evidence = await readBringUpEvidence(fixture);
    expect("join_stage" in evidence).toBe(false);
  });

  test("join draft bring_up records socket hangup detail on an unreachable running route", async () => {
    const fixture = await createFixture("join-draft-route-error");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40), runtime: "emdash" });
    await reserveJoinOffers(fixture);
    const warnings: string[] = [];
    const originalWarn = console.warn;
    console.warn = ((...args: unknown[]): void => {
      warnings.push(args.map(String).join(" "));
    }) as typeof console.warn;

    let thrown: unknown;
    try {
      await runJoinDraftBringUp(fixture, { routeErrors: { "/offer-a": "socket hangup" } });
    } catch (error) {
      thrown = error;
    } finally {
      console.warn = originalWarn;
    }
    expect(thrown).toBeInstanceOf(DeployHalt);
    const haltError = thrown as DeployHalt;
    expect(haltError.code).toBe("CUSTOM_DOMAIN_HTTP_FAILED");
    const failedRoutes = String(haltError.context.failed_routes);
    expect(failedRoutes).toContain("https://www.example.test/offer-a");
    expect(failedRoutes).toContain("socket hangup");

    const evidence = await readBringUpEvidence(fixture);
    const offerA = evidence.route_statuses.find((status) => status.url === "https://www.example.test/offer-a");
    expect(offerA?.status).toBe(0);
    expect(offerA?.detail).toContain("socket hangup");

    const joined = warnings
      .map((line) => { try { return JSON.parse(line) as { event?: string; url?: string; status?: number; detail?: string }; } catch { return null; } })
      .find((entry) => entry?.event === "join_route_check_failed" && entry.url === "https://www.example.test/offer-a");
    expect(joined?.status).toBe(0);
    expect(joined?.detail).toContain("socket hangup");
  });
});

test("create go-live with review-on records the review-off sha and the gate builds it", async () => {
  const fixture = await createFixture("create-go-live-review-off-sha");
  await gitInProject(fixture.projectRoot, ["init", "-q"]);
  await gitInProject(fixture.projectRoot, ["config", "user.email", "fixture@example.test"]);
  await gitInProject(fixture.projectRoot, ["config", "user.name", "fixture"]);
  await mkdir(path.join(fixture.projectRoot, "node_modules", ".bin"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "node_modules", ".bin", "astro"), `#!/usr/bin/env bun
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("dist", { recursive: true });
cpSync("src-site", "dist", { recursive: true });
`);
  await chmod(path.join(fixture.projectRoot, "node_modules", ".bin", "astro"), 0o755);
  await cp(path.join(JOIN_GATE_CASE, "live", "dist"), path.join(fixture.projectRoot, "src-site"), { recursive: true });
  await gitInProject(fixture.projectRoot, ["add", "-A"]);
  await gitInProject(fixture.projectRoot, ["commit", "-qm", "initial site"]);
  const baseSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);

  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.builds = {
    repo_connection_uuid: "repo-connection-1",
    production_trigger_uuid: "production-trigger-1",
    preview_trigger_uuid: "preview-trigger-1",
    build_token_uuid: "build-token-1",
    provisioned: true,
  };
  config.live_commit_sha = baseSha;
  config.live_commit_at = "2026-10-01T00:00:00.000Z";
  config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
  config.go_live = {
    durability_model: "api_preserved",
    config_sync_smoke: {
      durability_model: "api_preserved",
      workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
      smoke_target: "https://fixture-site.tamdoma.workers.dev/",
      observed_at: "2026-06-11T00:00:00.000Z",
    },
  };
  await writeYaml(fixture.projectConfigPath, config);
  const goLiveHandoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete goLiveHandoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, goLiveHandoff);
  await writePublishedBuildIdentity(fixture);
  // A deploy presumes a build; the fake astro step emulates the remote
  // build and does not write the local output the gate inspects.
  await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
  let pinned = "";
  const client: CfRestClient = {
    ...createRollbackClient([], [], [], "active"),
    triggerBuild: async (_triggerUuid: string, _branch: string, commitHash: string) => {
      pinned = commitHash;
      return "review-off-build";
    },
    buildStatus: async () => "success",
    buildCommit: async () => pinned,
  };

  await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => client,
    resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
    pushProductionBranch: async () => true,
    verifyRemoteProductionCommit: async () => true,
    probeReviewWidget: successfulReviewOffProbe,
    fetchServedCsp: servedCspFetch(),
  });

  const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  const headSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
  expect(headSha).not.toBe(baseSha);
  expect(persisted.live_commit_sha).toBe(headSha);
  expect(persisted.go_live.completed_at).toBeDefined();
  const reviewOff = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-review-off.json"), "utf8")) as { commit_sha: string };
  expect(reviewOff.commit_sha).toBe(headSha);

  const gateDist = await buildAtCommit(fixture.projectRoot, persisted.live_commit_sha ?? "");
  try {
    expect(existsSync(path.join(gateDist, "index.html"))).toBe(true);
  } finally {
    await discardBuildTree(gateDist);
  }
}, 300000);

const declaredAdditionsForOffers = (entries: OfferEntry[]): DeclaredAdditions =>
  entries.reduce<DeclaredAdditions>((merged, entry) => {
    const additions = declaredAdditionsFor(entry);
    return {
      routes: [...merged.routes, ...additions.routes],
      folders: [...merged.folders, ...additions.folders],
      sitemapUrls: [...merged.sitemapUrls, ...additions.sitemapUrls],
      formEntries: [...merged.formEntries, ...additions.formEntries],
    };
  }, { routes: [], folders: [], sitemapUrls: [], formEntries: [] });

const loadFixtureDeclaredAdditions = async (fixtureCaseDir: string, scratchDir: string): Promise<DeclaredAdditions> => {
  const offersSource = path.join(fixtureCaseDir, "offers.yaml");
  if (!existsSync(offersSource)) return { routes: [], folders: [], sitemapUrls: [], formEntries: [] };
  const configPath = path.join(scratchDir, "ws", "infrastructure", "deploy.yaml");
  await cp(offersSource, path.join(scratchDir, "ws", "deliverables", "development", "offers.yaml"), { recursive: true });
  const offers = await readJoinOffersFile(configPath);
  return declaredAdditionsForOffers(offers.offers);
};

const fixtureSiteKey = (siteDir: string): string => {
  const routesFile = path.join(siteDir, "routes.json");
  const distDir = path.join(siteDir, "dist");
  const files: string[] = readdirSync(distDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(distDir, path.join(entry.parentPath, entry.name)))
    .sort();
  const hash = createHash("sha256").update(existsSync(routesFile) ? readFileSync(routesFile) : "dist").update("\0");
  for (const file of files) hash.update(file).update("\0").update(readFileSync(path.join(distDir, file))).update("\0");
  return hash.digest("hex");
};

const fixtureSiteCaptureCounts = new Map<string, number>();
const fixtureSiteCaptures = new Map<string, Promise<SiteCapture>>();

// compareSites never mutates a capture, so cases whose site inputs are
// byte-identical share one capture instead of reloading it in the browser.
const captureFixtureSite = (siteDir: string): Promise<SiteCapture> => {
  const key = fixtureSiteKey(siteDir);
  const shared = fixtureSiteCaptures.get(key);
  if (shared !== undefined) return shared;
  fixtureSiteCaptureCounts.set(key, (fixtureSiteCaptureCounts.get(key) ?? 0) + 1);
  const capture = captureFixtureSiteOnce(siteDir);
  fixtureSiteCaptures.set(key, capture);
  return capture;
};

// ---- Browser-free dist reader -------------------------------------------
// SiteCapture from dist files without a browser, replicating captureSite's
// dist semantics (resolveDistFile statuses, response digests, normalized
// markup, form keys, sitemaps) so gate-wiring cases test the gate join, not
// Chromium. The span machinery below is ported verbatim from
// unchanged-output.ts (which exports only captureSite); the
// `URL capture equals dist capture` test guards this port against drift.

const DIST_ORIGIN = "https://capture.invalid";

type DistHtmlTag = {
  name: string;
  closing: boolean;
  start: number;
  innerStart: number;
  end: number;
  textEnd: number | null;
};

type DistAttrValue = { name: string; value: string; start: number; end: number };
type DistTextSpan = { start: number; end: number };

const DIST_URL_ATTRS = new Set(["action", "href", "poster", "src", "srcset"]);
const DIST_RAW_TEXT_TAGS = new Set(["script", "style"]);
const DIST_TAG_NAME_RE = /^\/?([a-zA-Z][^\s/>]*)/;
const DIST_ATTR_NAME_RE = /^[^\s=\/>]+/;

const distTagEnd = (html: string, from: number): number => {
  let quote = "";
  for (let i = from; i < html.length; i += 1) {
    const ch = html[i];
    if (quote !== "") {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i;
    }
  }
  return html.length;
};

function* distEachTag(html: string): Generator<DistHtmlTag> {
  let cursor = 0;
  while (true) {
    const lt = html.indexOf("<", cursor);
    if (lt === -1) return;
    if (html.startsWith("<!--", lt)) {
      const close = html.indexOf("-->", lt + 4);
      if (close === -1) return;
      cursor = close + 3;
      continue;
    }
    if (html.startsWith("<!", lt)) {
      cursor = distTagEnd(html, lt + 1) + 1;
      continue;
    }
    const m = html.slice(lt + 1, lt + 64).match(DIST_TAG_NAME_RE);
    if (m === null) {
      cursor = lt + 1;
      continue;
    }
    const end = distTagEnd(html, lt + 1);
    const name = m[1].toLowerCase();
    const closing = m[0].startsWith("/");
    const textEnd = !closing && DIST_RAW_TEXT_TAGS.has(name) ? html.toLowerCase().indexOf(`</${name}`, end + 1) : null;
    yield { name, closing, start: lt, innerStart: lt + 1 + m[0].length, end, textEnd };
    cursor = textEnd === null || textEnd === -1 ? end : textEnd;
  }
}

const isDistHtmlSpace = (ch: string): boolean => ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f";

const distTagAttrs = (html: string, tag: DistHtmlTag): DistAttrValue[] => {
  const attrs: DistAttrValue[] = [];
  let i = tag.innerStart;
  while (i < tag.end) {
    const ch = html[i];
    if (isDistHtmlSpace(ch) || ch === "/") {
      i += 1;
      continue;
    }
    const m = html.slice(i, tag.end).match(DIST_ATTR_NAME_RE);
    if (m === null) {
      i += 1;
      continue;
    }
    const name = m[0].toLowerCase();
    i += m[0].length;
    let j = i;
    while (j < tag.end && isDistHtmlSpace(html[j])) j += 1;
    if (j >= tag.end || html[j] !== "=") {
      attrs.push({ name, value: "", start: i, end: i });
      continue;
    }
    i = j + 1;
    while (i < tag.end && isDistHtmlSpace(html[i])) i += 1;
    if (i >= tag.end) {
      attrs.push({ name, value: "", start: i, end: i });
      break;
    }
    const q = html[i];
    if (q === '"' || q === "'") {
      const close = html.indexOf(q, i + 1);
      const valueEnd = close === -1 || close > tag.end ? tag.end : close;
      attrs.push({ name, value: html.slice(i + 1, valueEnd), start: i + 1, end: valueEnd });
      i = valueEnd + 1;
    } else {
      const vStart = i;
      while (i < tag.end && !isDistHtmlSpace(html[i]) && html[i] !== ">") i += 1;
      attrs.push({ name, value: html.slice(vStart, i), start: vStart, end: i });
    }
  }
  return attrs;
};

const DIST_CSS_URL_RE = /url\(\s*(["']?)([^"')]*?)\s*\1\s*\)/gd;

const distCssUrlSpans = (text: string, base: number): DistTextSpan[] => {
  const spans: DistTextSpan[] = [];
  for (const m of text.matchAll(DIST_CSS_URL_RE)) {
    const inner = m.indices?.[2];
    if (inner === undefined) continue;
    spans.push({ start: base + inner[0], end: base + inner[1] });
  }
  return spans;
};

const distCssUrlLiterals = (text: string): string[] => {
  const out: string[] = [];
  for (const m of text.matchAll(DIST_CSS_URL_RE)) {
    const inner = m.indices?.[2];
    if (inner === undefined) continue;
    out.push(text.slice(inner[0], inner[1]));
  }
  return out;
};

const { parse: parseDistScript } = createRequire(import.meta.url)("@babel/parser") as {
  parse: (code: string, options: { sourceType: "module"; errorRecovery: boolean }) => unknown;
};

type DistBabelNode = {
  type: string;
  start?: number | null;
  end?: number | null;
  name?: unknown;
  value?: unknown;
  operator?: unknown;
  computed?: unknown;
  callee?: unknown;
  object?: unknown;
  property?: unknown;
  arguments?: unknown;
  source?: unknown;
  left?: unknown;
  right?: unknown;
  quasis?: unknown;
  expressions?: unknown;
  [key: string]: unknown;
};

const isDistBabelNode = (value: unknown): value is DistBabelNode =>
  typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";

const DIST_LOADER_CALLS = new Set(["fetch", "require", "open", "sendBeacon", "importScripts", "import"]);
const DIST_LOADER_CLASSES = new Set(["URL", "WebSocket", "EventSource", "Worker", "SharedWorker", "Request"]);

// Port of unchanged-output.ts scriptRefSpans: static-string spans in
// resource-reference positions (loader calls, module specifiers, .src
// assignments), including every conditional branch's string.
const distScriptRefSpans = (text: string, base: number): DistTextSpan[] => {
  const spans: DistTextSpan[] = [];
  let program: unknown;
  try {
    program = (parseDistScript(text, { sourceType: "module", errorRecovery: true }) as { program?: unknown }).program;
  } catch {
    return [];
  }
  const pushStaticText = (node: unknown): void => {
    if (!isDistBabelNode(node)) return;
    if (node.type === "StringLiteral" && typeof node.start === "number" && typeof node.end === "number") {
      spans.push({ start: base + node.start + 1, end: base + node.end - 1 });
      return;
    }
    if (node.type === "TemplateLiteral" && Array.isArray(node.expressions) && node.expressions.length === 0
      && Array.isArray(node.quasis) && node.quasis.length === 1) {
      const quasi = node.quasis[0];
      if (isDistBabelNode(quasi) && typeof quasi.start === "number" && typeof quasi.end === "number") {
        spans.push({ start: base + quasi.start, end: base + quasi.end });
      }
    }
  };
  const memberName = (member: unknown): string | null => {
    if (!isDistBabelNode(member)) return null;
    if (member.type !== "MemberExpression" && member.type !== "OptionalMemberExpression") return null;
    if (!isDistBabelNode(member.property)) return null;
    if (!member.computed && member.property.type === "Identifier" && typeof member.property.name === "string") {
      return member.property.name;
    }
    if (member.computed === true && member.property.type === "StringLiteral" && typeof member.property.value === "string") {
      return member.property.value;
    }
    return null;
  };
  const calleeName = (callee: unknown): string | null => {
    if (!isDistBabelNode(callee)) return null;
    if (callee.type === "Identifier" && typeof callee.name === "string") return callee.name;
    if (callee.type === "Import") return "import";
    return memberName(callee);
  };
  const collectStrings = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const el of node) collectStrings(el);
      return;
    }
    if (!isDistBabelNode(node)) return;
    pushStaticText(node);
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc" || key === "leadingComments" || key === "trailingComments" || key === "innerComments" || key === "extra") continue;
      if (value !== null && typeof value === "object") collectStrings(value);
    }
  };
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const el of node) visit(el);
      return;
    }
    if (!isDistBabelNode(node)) return;
    if ((node.type === "ImportDeclaration" || node.type === "ExportNamedDeclaration" || node.type === "ExportAllDeclaration") && "source" in node) {
      pushStaticText(node.source);
    } else if (node.type === "CallExpression" || node.type === "OptionalCallExpression") {
      const name = calleeName(node.callee);
      if (name !== null && DIST_LOADER_CALLS.has(name)) {
        collectStrings(node.arguments);
      }
    } else if (node.type === "NewExpression") {
      const name = calleeName(node.callee);
      if (name !== null && DIST_LOADER_CLASSES.has(name)) {
        collectStrings(node.arguments);
      }
    } else if (node.type === "AssignmentExpression" && node.operator === "=" && memberName(node.left) === "src") {
      collectStrings(node.right);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc" || key === "leadingComments" || key === "trailingComments" || key === "innerComments" || key === "extra") continue;
      if (value !== null && typeof value === "object") visit(value);
    }
  };
  visit(program);
  return spans;
};

const distSubstitutableSpans = (html: string): DistTextSpan[] => {
  const spans: DistTextSpan[] = [];
  for (const tag of distEachTag(html)) {
    if (tag.closing) continue;
    for (const attr of distTagAttrs(html, tag)) {
      if (DIST_URL_ATTRS.has(attr.name)) spans.push({ start: attr.start, end: attr.end });
      else if (attr.name === "style") spans.push(...distCssUrlSpans(html.slice(attr.start, attr.end), attr.start));
    }
    if (tag.textEnd !== null) {
      const bodyStart = tag.end + 1;
      const bodyEnd = tag.textEnd === -1 ? html.length : tag.textEnd;
      const body = html.slice(bodyStart, bodyEnd);
      spans.push(...(tag.name === "style" ? distCssUrlSpans(body, bodyStart) : distScriptRefSpans(body, bodyStart)));
    }
  }
  const ordered = spans.sort((a, b) => a.start - b.start);
  const merged: DistTextSpan[] = [];
  for (const span of ordered) {
    const last = merged[merged.length - 1];
    if (last !== undefined && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else merged.push({ ...span });
  }
  return merged;
};

const distSitemaps = (distDir: string): Record<string, string[]> => {
  const root = path.resolve(distDir);
  const out: Record<string, string[]> = {};
  for (const entry of readdirSync(root)) {
    if (!/^sitemap[^/]*\.xml$/.test(entry)) continue;
    out[`/${entry}`] = [...readFileSync(path.join(root, entry), "utf8").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  }
  return out;
};

// URL strings a real page load requests, per load position. href and action
// are only substitutable spans, never fetch sources (anchors, form actions,
// sitemap hosts stay literal); script literals resolve against the page URL,
// CSS url() against the CSS file's own URL.
const distLoadRefs = (html: string): { attrs: string[]; scripts: { inline: string[]; external: string[] }; inlineStyles: string[]; styleTags: string[] } => {
  const attrs: string[] = [];
  const scripts: { inline: string[]; external: string[] } = { inline: [], external: [] };
  const inlineStyles: string[] = [];
  const styleTags: string[] = [];
  for (const tag of distEachTag(html)) {
    if (tag.closing) continue;
    const attrsByName = distTagAttrs(html, tag);
    const rel = attrsByName.find((a) => a.name === "rel")?.value.toLowerCase();
    const loadingTag = new Set(["script", "img", "iframe", "embed", "audio", "video", "track", "source", "input"]).has(tag.name);
    const linkLoads = tag.name === "link" && rel !== undefined && rel !== "canonical" && rel !== "alternate";
    for (const attr of attrsByName) {
      if (attr.name === "style") {
        for (const u of distCssUrlLiterals(attr.value)) inlineStyles.push(u);
        continue;
      }
      if (!DIST_URL_ATTRS.has(attr.name)) continue;
      if (attr.name === "action") continue;
      if (attr.name === "href" && !linkLoads) continue;
      if (!loadingTag && !linkLoads) continue;
      if (attr.name === "srcset") {
        for (const candidate of attr.value.split(",")) {
          const url = candidate.trim().split(/\s+/)[0];
          if (url) attrs.push(url);
        }
        continue;
      }
      if (attr.value === "") continue;
      if (tag.name === "script" && attr.name === "src") scripts.external.push(attr.value);
      else attrs.push(attr.value);
    }
    if (tag.textEnd !== null) {
      const bodyStart = tag.end + 1;
      const bodyEnd = tag.textEnd === -1 ? html.length : tag.textEnd;
      const body = html.slice(bodyStart, bodyEnd);
      if (tag.name === "style") {
        for (const u of distCssUrlLiterals(body)) styleTags.push(u);
      } else if (tag.name === "script") {
        for (const span of distScriptRefSpans(body, bodyStart)) scripts.inline.push(html.slice(span.start, span.end));
      }
    }
  }
  return { attrs, scripts, inlineStyles, styleTags };
};

// One route's RouteCapture, matching captureRoute's collection: document plus
// every resolved load gets a {url, sha256} response (404 -> sha of "Not
// found"), deduped on url+sha; documents never enter loadedRefs; htmlNormalized
// substitutes loaded-response needles inside substitutable spans only.
const readDistRoute = (distDir: string, route: string): SiteCapture["routes"][string] => {
  const resolved = resolveDistFile(distDir, decodeURIComponent(route));
  const html = resolved.status === 200 ? resolved.body.toString("utf8") : "Not found";
  const responses: { url: string; sha256: string }[] = [];
  const seen = new Set<string>();
  const documentUrls = new Set<string>();
  const push = (url: string, body: Buffer): void => {
    const sha256 = createHash("sha256").update(body).digest("hex");
    const key = `${url}\n${sha256}`;
    if (seen.has(key)) return;
    seen.add(key);
    responses.push({ url, sha256 });
  };
  const docUrl = `${DIST_ORIGIN}${route === "/" ? "/" : route}`;
  documentUrls.add(docUrl);
  push(docUrl, resolved.status === 200 ? resolved.body : Buffer.from("Not found"));

  const scannedFiles = new Set<string>();
  const load = (literal: string, baseUrl: string): void => {
    if (literal === "") return;
    let u: URL;
    try {
      u = new URL(literal, baseUrl);
    } catch {
      return;
    }
    if (u.origin !== DIST_ORIGIN) return;
    const file = resolveDistFile(distDir, decodeURIComponent(u.pathname));
    const body = file.status === 200 ? file.body : Buffer.from("Not found");
    push(u.href, body);
    const ext = path.extname(file.status === 200 ? file.file : u.pathname).toLowerCase();
    if (file.status !== 200 || scannedFiles.has(file.file)) return;
    if (ext === ".js" || ext === ".mjs") {
      scannedFiles.add(file.file);
      const text = file.body.toString("utf8");
      for (const span of distScriptRefSpans(text, 0)) load(text.slice(span.start, span.end), docUrl);
    } else if (ext === ".css") {
      scannedFiles.add(file.file);
      const text = file.body.toString("utf8");
      for (const u2 of distCssUrlLiterals(text)) load(u2, u.href);
    }
  };

  const refs = distLoadRefs(html);
  for (const url of refs.attrs) load(url, docUrl);
  for (const s of refs.scripts.external) load(s, docUrl);
  for (const s of refs.scripts.inline) load(s, docUrl);
  for (const u of refs.inlineStyles) load(u, docUrl);
  for (const u of refs.styleTags) load(u, docUrl);

  const baseFile = route === "/" ? "/" : route.slice(0, route.lastIndexOf("/") + 1) || "/";
  const baseDir = route === "/" ? "/" : `${route}/`;
  const loadedRefs: { needle: string; replacement: string }[] = [];
  for (const r of responses) {
    if (documentUrls.has(r.url)) continue;
    const u = new URL(r.url);
    const needles = new Set<string>([r.url, u.pathname + u.search]);
    for (const base of [baseFile, baseDir]) {
      const rel = path.posix.relative(base, u.pathname);
      if (rel !== "") needles.add(rel + u.search);
    }
    for (const needle of needles) loadedRefs.push({ needle, replacement: `sha256:${r.sha256}` });
  }
  loadedRefs.sort((a, b) => b.needle.length - a.needle.length);
  const spans = distSubstitutableSpans(html);
  const parts: string[] = [];
  let pos = 0;
  for (const span of spans) {
    parts.push(html.slice(pos, span.start));
    let spanText = html.slice(span.start, span.end);
    for (const { needle, replacement } of loadedRefs) spanText = spanText.split(needle).join(replacement);
    parts.push(spanText);
    pos = span.end;
  }
  parts.push(html.slice(pos));
  return {
    htmlNormalized: parts.join(""),
    responses,
    formKeys: formKeysFromHtml(html),
    documentStatus: resolved.status === 200 ? 200 : 404,
  };
};

// A site dir contains dist/; a bare dist dir is used as-is. routes.json pins
// the request-time route set and closedRouteSet false like a URL capture.
const readDistSite = async (siteDir: string): Promise<SiteCapture> => {
  const site = path.join(siteDir, "dist");
  const distDir = existsSync(site) ? site : siteDir;
  const routesFile = path.join(siteDir, "routes.json");
  let routes: string[];
  let closedRouteSet: boolean;
  if (existsSync(routesFile)) {
    routes = (JSON.parse(await readFile(routesFile, "utf8")) as string[]).map(normalizeRoute);
    closedRouteSet = false;
  } else {
    routes = discoverDistRoutes(distDir);
    closedRouteSet = true;
  }
  const captured: SiteCapture["routes"] = {};
  for (const route of routes) captured[route] = readDistRoute(distDir, route);
  return { routes: captured, sitemaps: distSitemaps(distDir), closedRouteSet };
};

const captureFixtureSiteOnce = async (siteDir: string): Promise<SiteCapture> => {
  return await readDistSite(siteDir);
};

// The captured ?form= value is URL-decoded before it compares to declared
// form_entries: wiring emits ?form=<encodeURIComponent(form_key)>, so
// offer%2Fb%2Flead must equal the declared offer/b/lead.
test("gate form keys: captured ?form= decodeURIComponent-compares to declared form_key", () => {
  const html = '<form method="post"><input type="hidden" name="_redirect" value="https://example.test/offer-b/thank-you?form=offer%2Foffer-b%2Flead&amp;variant=a"><input name="email"></form>';
  const captured = formKeysFromHtml(html);
  expect(captured).toEqual(["offer/offer-b/lead"]);

  const live: SiteCapture = { routes: {}, sitemaps: {}, closedRouteSet: false };
  const candidate: SiteCapture = {
    routes: {
      "/offer-b": { htmlNormalized: "x", responses: [], formKeys: captured, documentStatus: 200 },
    },
    sitemaps: {},
    closedRouteSet: false,
  };
  const declared: DeclaredAdditions = {
    routes: ["/offer-b"],
    folders: [],
    sitemapUrls: [],
    formEntries: ["offer/offer-b/lead"],
  };
  expect(compareSites(live, candidate, declared).pass).toBe(true);
  const undeclared = compareSites(live, candidate, { ...declared, formEntries: [] });
  expect(undeclared.pass).toBe(false);
  expect(undeclared.diffs.some((d) => d.detail.includes("offer/offer-b/lead"))).toBe(true);
});

type UnchangedFixtureCase = { name: string; mode: string; pass?: boolean; notBuilt?: string[] };

const unchangedFixtureCases = readdirSync(UNCHANGED_FIXTURES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const expectPath = path.join(UNCHANGED_FIXTURES_DIR, entry.name, "expect.json");
    return { name: entry.name, ...JSON.parse(readFileSync(expectPath, "utf8")) } as UnchangedFixtureCase;
  });

for (const fixtureCase of unchangedFixtureCases.filter((entry) => entry.mode === "compare")) {
  test(`gate wiring: ${fixtureCase.name} verdict loads declared additions through the join reader`, async () => {
    const fixture = await createFixture(`gate-wiring-${fixtureCase.name}`);
    const caseDir = path.join(UNCHANGED_FIXTURES_DIR, fixtureCase.name);
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
    const declared = await loadFixtureDeclaredAdditions(caseDir, fixture.root);
    const live = await captureFixtureSite(path.join(caseDir, "live"));
    const candidate = await captureFixtureSite(path.join(caseDir, "candidate"));
    const result = compareSites(live, candidate, declared);
    expect(result.pass).toBe(fixtureCase.pass);
    for (const route of fixtureCase.notBuilt ?? []) {
      expect(result.notBuilt).toContain(route);
    }
  }, 300000);
}

test("gate wiring: fixture sites with identical inputs are captured once", () => {
  const repeated: [string, number][] = [...fixtureSiteCaptureCounts].filter(([, count]) => count > 1);
  expect(repeated).toEqual([]);
});

test("gate wiring: URL capture equals dist capture", async () => {
  const fixtureCase = unchangedFixtureCases.find((entry) => entry.mode === "url-equality");
  if (fixtureCase === undefined) throw new Error("missing url-equality fixture");
  const distDir = path.join(UNCHANGED_FIXTURES_DIR, fixtureCase.name, "live", "dist");
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const byDist = await readDistSite(path.dirname(distDir));
  const served = await serveDistDir(distDir);
  let byUrl: SiteCapture;
  try {
    byUrl = await captureSite({ baseUrl: served.url, routes: Object.keys(byDist.routes), browser: sharedCaptureBrowser });
  } finally {
    served.close();
  }
  expect(Object.keys(byUrl.routes).sort()).toEqual(Object.keys(byDist.routes).sort());
  const signature = (response: { url: string; sha256: string }): string => `${new URL(response.url).pathname}=${response.sha256}`;
  for (const route of Object.keys(byDist.routes)) {
    const distRoute = byDist.routes[route];
    const urlRoute = byUrl.routes[route];
    expect(urlRoute).toBeDefined();
    if (urlRoute === undefined) continue;
    expect(urlRoute.htmlNormalized).toBe(distRoute.htmlNormalized);
    expect(urlRoute.documentStatus).toBe(distRoute.documentStatus);
    expect(urlRoute.responses.map(signature).sort()).toEqual(distRoute.responses.map(signature).sort());
    expect(urlRoute.formKeys).toEqual(distRoute.formKeys);
  }
  expect(byUrl.sitemaps).toEqual(byDist.sitemaps);
}, 300000);

// Minimal local HTTP server for capture-behavior tests: the handler owns
// every response, close() drops held sockets so bun:test can exit.
const serveHttp = async (
  handler: (req: http.IncomingMessage, res: http.ServerResponse) => void,
): Promise<{ url: string; server: http.Server; close: () => Promise<void> }> => {
  const server = http.createServer((req, res) => {
    res.on("error", () => undefined);
    handler(req, res);
  });
  server.on("connection", (socket) => socket.on("error", () => undefined));
  server.on("clientError", (err, socket) => socket.destroy());
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address();
  const url = "http://127.0.0.1:" + (typeof addr === "object" && addr !== null ? addr.port : 0);
  return {
    url,
    server,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
};

// D10 settle negative: once captureSite has rejected, flushing a held
// response must not surface a late rejection — every route handler is
// drained before the failure propagates.
const expectNoUnhandledRejection = async (): Promise<void> => {
  const late: unknown[] = [];
  const onUnhandled = (reason: unknown): void => {
    late.push(reason);
  };
  process.once("unhandledRejection", onUnhandled);
  for (let i = 0; i < 10; i += 1) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  process.removeListener("unhandledRejection", onUnhandled);
  expect(late).toEqual([]);
};

// capture-sw-settle helpers. The settle-bound proofs drive the bound
// themselves: the capture gets a sentinel settleTimeout no other code uses
// and the wrap catches exactly that delay, so no wall clock orders the
// events. The caught callback runs only through fire(), in a later turn
// through the real timer, never synchronously inside a page call. The wrap
// returns a real unref'd timer handle so the product's clearTimeout works
// and a regression that drops clearTimeout cannot strand the process.
const driveSettleBound = (
  sentinel: number,
): { fire: () => void; count: () => number; restore: () => void } => {
  const real: typeof setTimeout = globalThis.setTimeout;
  let caught: null | (() => void) = null;
  let count = 0;
  const wrapped = function (this: unknown, cb: (...args: never[]) => void, ms?: number, ...rest: unknown[]): ReturnType<typeof setTimeout> {
    if (ms === sentinel) {
      count += 1;
      caught = cb;
      const noop = real(() => undefined, ms) as unknown as { unref?: () => void };
      noop.unref?.();
      return noop as unknown as ReturnType<typeof setTimeout>;
    }
    return real.call(globalThis, cb, ms, ...rest);
  } as typeof setTimeout;
  globalThis.setTimeout = wrapped;
  return {
    fire: (): void => {
      const cb = caught;
      if (cb === null) throw new Error("settle bound not armed yet");
      real(() => cb(), 0);
    },
    count: (): number => count,
    restore: (): void => {
      globalThis.setTimeout = real;
    },
  };
};

// Holds the first main-frame page.evaluate of the context (the pageTask
// probe after goto) on a deferred promise that never reaches the browser;
// later evaluates pass through. context.close is wrapped so the release
// resolves the deferred with a valid page answer after the original close
// resolves, with a backstop release in test finallies. callsAfterClose
// counts evaluate and setViewportSize invocations issued once close began.
const createPageTaskHold = (): {
  wire: (context: BrowserContext) => void;
  entered: Promise<void>;
  callsAfterClose: () => number;
  wasHeldAtClose: () => boolean;
  release: () => void;
} => {
  let resolveEntered!: () => void;
  const entered: Promise<void> = new Promise<void>((resolve) => {
    resolveEntered = resolve;
  });
  let resolveHeld: null | ((value: unknown) => void) = null;
  let released = false;
  let closeBegan = false;
  let heldAtClose = false;
  let callsAfter = 0;
  const release = (): void => {
    if (released) return;
    released = true;
    resolveHeld?.({ counts: { fetch: 0, xhr: 0 }, loadDone: false });
  };
  return {
    entered,
    callsAfterClose: (): number => callsAfter,
    wasHeldAtClose: (): boolean => heldAtClose,
    release,
    wire: (context: BrowserContext): void => {
      context.on("page", (page: Page) => {
        const originalEvaluate = page.evaluate.bind(page);
        let firstHeld = false;
        page.evaluate = function (this: Page, ...args: unknown[]): unknown {
          if (closeBegan) callsAfter += 1;
          if (!firstHeld) {
            firstHeld = true;
            resolveEntered();
            return new Promise((resolve) => {
              resolveHeld = resolve;
            });
          }
          return (originalEvaluate as (...inner: unknown[]) => unknown)(...args);
        } as typeof page.evaluate;
        const originalSetViewportSize = page.setViewportSize.bind(page);
        page.setViewportSize = async (size: { width: number; height: number }): Promise<void> => {
          if (closeBegan) callsAfter += 1;
          await originalSetViewportSize(size);
        };
      });
      const originalClose = context.close.bind(context);
      context.close = async (...args: unknown[]): Promise<void> => {
        closeBegan = true;
        heldAtClose = resolveHeld !== null && !released;
        await originalClose(...args);
        release();
      };
    },
  };
};

// Drops listener registration for the context serviceworker event, so the
// product never observes an attach: the refusal must come from the page
// side alone. Registered listeners for every other event pass through.
const withholdServiceWorkerEvent = (context: BrowserContext): void => {
  const originalOn = context.on.bind(context);
  context.on = function (this: BrowserContext, ...args: unknown[]): unknown {
    if (args[0] === "serviceworker") return this;
    return (originalOn as (...inner: unknown[]) => unknown)(...args);
  } as typeof context.on;
};

test("capture reset asset rejects naming its URL and settles every handler", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  let slowRes: http.ServerResponse | undefined;
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>fetch("/app.js"); fetch("/slow.js");</script>',
      );
      return;
    }
    if (pathname === "/app.js") {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      req.socket.destroy();
      return;
    }
    if (pathname === "/slow.js") {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      slowRes = res;
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved despite reset /app.js");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    // observed: "asset fetch failed for <baseUrl>/app.js: fetch: aborted"
    expect(message).toContain(served.url + "/app.js");
    slowRes?.end("console.log('late');");
    await expectNoUnhandledRejection();
  } finally {
    await served.close();
  }
}, 300000);

test("capture cancels a fetched response disposed during its own context close", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  let bodyStarted: boolean = false;
  let releaseBody!: () => void;
  const contextClosed: Promise<void> = new Promise((resolve) => { releaseBody = resolve; });
  const served = await serveHttp((req, res) => {
    if (req.url === "/") {
      res.writeHead(200, { "content-type": "text/html" }).end(
        '<script>const controller = new AbortController(); fetch("/late", {signal: controller.signal}).catch(() => {});'
          + 'fetch("/abort").then(() => controller.abort());</script>',
      );
    } else if (req.url === "/abort") {
      const timer: ReturnType<typeof setInterval> = setInterval(() => {
        if (bodyStarted) {
          clearInterval(timer);
          res.end("abort");
        }
      }, 5);
      req.socket.on("close", () => clearInterval(timer));
    } else if (req.url === "/late" || req.url === "/sample") {
      res.end("retained bytes");
    } else {
      res.writeHead(404).end();
    }
  });
  const samplingContext = await request.newContext();
  const sample: APIResponse = await samplingContext.get(served.url + "/sample");
  const responsePrototype: APIResponse = Object.getPrototypeOf(sample);
  const originalBody: APIResponse["body"] = responsePrototype.body;
  const bodySpy = spyOn(responsePrototype, "body").mockImplementation(async function (this: APIResponse): Promise<Buffer> {
    if (this.url() === served.url + "/late") {
      bodyStarted = true;
      await contextClosed;
    }
    return originalBody.call(this);
  });
  // The shared lane browser owns the launch; the spy wraps its newContext
  // so context.close still resolves the held body. The timer fallback keeps
  // a regression in that release visible as a wrong capture instead of a
  // test timeout.
  setTimeout(() => releaseBody(), 5000).unref();
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (contextOptions): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(contextOptions);
    const originalClose: typeof context.close = context.close.bind(context);
    context.close = async (closeOptions): Promise<void> => {
      await originalClose(closeOptions);
      releaseBody();
    };
    return context;
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    expect(bodyStarted).toBe(true);
    expect(capture.routes["/"].responses.some((response) => new URL(response.url).pathname === "/late")).toBe(false);
  } finally {
    contextSpy.mockRestore();
    bodySpy.mockRestore();
    await samplingContext.dispose();
    await served.close();
  }
}, 300000);

test("capture records the sha256 of a zero-byte response", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script src="/empty.js"></script>',
      );
      return;
    }
    if (pathname === "/empty.js") {
      res.writeHead(200, { "content-type": "text/javascript" }).end();
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    const empty = capture.routes["/"].responses.find((r) => new URL(r.url).pathname === "/empty.js");
    expect(empty?.sha256).toBe(createHash("sha256").digest("hex"));
  } finally {
    await served.close();
  }
}, 300000);

test("capture fulfills the page with decoded gzip bytes and digests them", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const css = "#marker { --applied: yes }";
  const gzipped = gzipSync(Buffer.from(css));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><link rel="stylesheet" href="/style.css"><div id="marker"></div><script>'
          + 'if (getComputedStyle(document.getElementById("marker")).getPropertyValue("--applied").trim() === "yes") fetch("/style-applied");'
          + "</script>",
      );
      return;
    }
    if (pathname === "/style.css") {
      res.writeHead(200, { "content-type": "text/css", "content-encoding": "gzip" }).end(gzipped);
      return;
    }
    if (pathname === "/style-applied") {
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    const responses = capture.routes["/"].responses;
    const style = responses.find((r) => new URL(r.url).pathname === "/style.css");
    expect(style?.sha256).toBe(createHash("sha256").update(css).digest("hex"));
    expect(responses.some((r) => new URL(r.url).pathname === "/style-applied")).toBe(true);
  } finally {
    await served.close();
  }
}, 300000);

// registration-signal 2a (coverage guard): the held request is in flight
// before the worker script is answered, so a refusal that can arrive early
// never passes the drain half with nothing in flight. /sw.js is held until
// the server has /hold open; both responses are released in finally.
test("capture rejects naming a registered service worker and settles every handler", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  let holdRes: http.ServerResponse | undefined;
  let holdEnded = false;
  const endHold = (): void => {
    if (holdEnded) return;
    holdEnded = true;
    holdRes?.end("released");
  };
  let pendingSwRes: http.ServerResponse | undefined;
  const releaseSw = (): void => {
    const res = pendingSwRes;
    pendingSwRes = undefined;
    res?.end("self.addEventListener('fetch', () => undefined);");
  };
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/sw.js"); fetch("/hold");</script>',
      );
      return;
    }
    if (pathname === "/sw.js") {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      if (holdRes !== undefined) res.end("self.addEventListener('fetch', () => undefined);");
      else pendingSwRes = res;
      return;
    }
    if (pathname === "/hold") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.flushHeaders();
      holdRes = res;
      releaseSw();
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved despite service worker registration");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    // observed: "service worker registered during capture: <baseUrl>/sw.js"
    expect(message).toContain(served.url + "/sw.js");
    expect(holdRes).toBeDefined();
    endHold();
    await expectNoUnhandledRejection();
  } finally {
    endHold();
    releaseSw();
    await served.close();
  }
}, 300000);

// capture-sw-settle criterion 1: the browser's serviceworker event is
// withheld and nothing is held, so the refusal can only come from the
// page-side registration entries. Base resolves the capture (red); the
// head refuses naming the absolute script URL.
test("capture refuses a page-side service worker registration when the event never arrives", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/sw.js");</script>',
      );
      return;
    }
    if (pathname === "/sw.js") {
      res.writeHead(200, { "content-type": "text/javascript" }).end("self.addEventListener('fetch', () => undefined);");
      return;
    }
    res.writeHead(404).end();
  });
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    withholdServiceWorkerEvent(context);
    return context;
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved despite the withheld service worker event");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain(served.url + "/sw.js");
    await expectNoUnhandledRejection();
  } finally {
    contextSpy.mockRestore();
    await served.close();
  }
}, 300000);

// capture-sw-settle criterion 2: /sw.js and /hold are both held and the
// event is withheld, so register() stays pending. The test drives the
// bound itself (sentinel 1523456789): it fires only after the server saw
// /sw.js and two pageTask polls completed since, which guarantees the
// latest poll answer carries the pending entry on base and head alike —
// the inline script's register() call is a parser task that precedes the
// first completed poll after the sighting by renderer task order. Base
// names only /hold in the bound message (red); the head also names the
// pending registration's script URL.
test("capture's settle bound names a pending service worker registration by its script URL", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const sentinel = 1523456789;
  const driver = driveSettleBound(sentinel);
  let swSeenFlag = false;
  let holdRes: http.ServerResponse | undefined;
  let swRes: http.ServerResponse | undefined;
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/sw.js"); fetch("/hold");</script>',
      );
      return;
    }
    if (pathname === "/sw.js") {
      swSeenFlag = true;
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      swRes = res;
      return;
    }
    if (pathname === "/hold") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.flushHeaders();
      holdRes = res;
      return;
    }
    res.writeHead(404).end();
  });
  let pollsAfterSw = 0;
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    withholdServiceWorkerEvent(context);
    context.on("page", (page: Page) => {
      const originalEvaluate = page.evaluate.bind(page);
      page.evaluate = function (this: Page, ...args: unknown[]): unknown {
        return Promise.resolve((originalEvaluate as (...inner: unknown[]) => unknown)(...args)).then((value) => {
          if (swSeenFlag) {
            pollsAfterSw += 1;
            if (pollsAfterSw === 2) driver.fire();
          }
          return value;
        });
      } as typeof page.evaluate;
    });
    return context;
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser, settleTimeout: sentinel }).then(
      () => {
        throw new Error("captureSite resolved despite the held worker script");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain("did not settle");
    expect(message).toContain(served.url + "/hold");
    expect(message).toContain(served.url + "/sw.js");
    expect(message).toContain(String(sentinel));
    expect(driver.count()).toBe(1);
    await expectNoUnhandledRejection();
  } finally {
    driver.restore();
    contextSpy.mockRestore();
    swRes?.end("self.addEventListener('fetch', () => undefined);");
    holdRes?.end("released");
    await served.close();
  }
}, 300000);

// capture-sw-settle criterion 3: register() rejects because the script is
// a 404, the serviceworker event is delivered normally, and the page's own
// rejection handler runs. The capture must resolve: base refuses through
// onServiceWorker alone (red — a live probe on 2026-11-29 confirmed the
// event fires for the 404 script); the head excuses the rejected entry's
// attach and never refuses.
test("capture is not refused for a service worker whose register() rejects", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/sw.js").then('
          + "() => fetch('/sw-resolved?w=' + innerWidth), () => fetch('/sw-rejected?w=' + innerWidth));</script>",
      );
      return;
    }
    if (pathname === "/sw.js") {
      res.writeHead(404, { "content-type": "text/plain" }).end("gone");
      return;
    }
    if (pathname === "/sw-resolved" || pathname === "/sw-rejected") {
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    const responses = capture.routes["/"].responses;
    expect(responses.some((r) => new URL(r.url).pathname === "/sw-resolved")).toBe(false);
    for (const width of ["390", "1440"]) {
      expect(
        responses.some((r) => {
          const url = new URL(r.url);
          return url.pathname === "/sw-rejected" && url.searchParams.get("w") === width;
        }),
      ).toBe(true);
    }
    await expectNoUnhandledRejection();
  } finally {
    await served.close();
  }
}, 300000);

test("capture replays redirect statuses for the browser and digests non-redirect bodies", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const multiBody = "multi body bytes";
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      // The page proves the 302 was replayed by fetching /redirect-ok only
      // after reading the target bytes it received through the redirect.
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>'
          + 'fetch("/redirected").then((r) => r.text()).then((t) => {'
          + '  if (t === "target body") fetch("/redirect-ok");'
          + '}); fetch("/multi"); fetch("/target.txt");'
          + "</script>",
      );
      return;
    }
    if (pathname === "/redirected") {
      res.writeHead(302, { location: "/target.txt" }).end();
      return;
    }
    if (pathname === "/target.txt") {
      res.writeHead(200, { "content-type": "text/plain" }).end("target body");
      return;
    }
    if (pathname === "/redirect-ok") {
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    if (pathname === "/multi") {
      res.writeHead(300, { location: "/target.txt", "content-type": "text/plain" }).end(multiBody);
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    const responses = capture.routes["/"].responses;
    expect(responses.some((r) => new URL(r.url).pathname === "/redirected")).toBe(false);
    const target = responses.find((r) => new URL(r.url).pathname === "/target.txt");
    expect(target?.sha256).toBe(createHash("sha256").update("target body").digest("hex"));
    const multi = responses.find((r) => new URL(r.url).pathname === "/multi");
    expect(multi?.sha256).toBe(createHash("sha256").update(multiBody).digest("hex"));
    expect(responses.some((r) => new URL(r.url).pathname === "/redirect-ok")).toBe(true);
  } finally {
    await served.close();
  }
}, 300000);

test("capture resolves past a request the server never answers", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const imageSocketCloses: Promise<unknown>[] = [];
  let imageSeen = false;
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><h1>original</h1><script>'
          + '  new Image().src = "/hung.png";'
          + '  fetch("/gate").then(() => { location.href = "/second"; });'
          + "</script>",
      );
      return;
    }
    if (pathname === "/second") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<!doctype html><h1>second</h1>");
      return;
    }
    if (pathname === "/gate") {
      // Hold the gate until the image request has arrived, so navigation
      // always happens while /hung.png is pending.
      const release = (): void => {
        res.writeHead(200, { "content-type": "text/plain" }).end("go");
      };
      if (imageSeen) release();
      else {
        const check = setInterval(() => {
          if (imageSeen) {
            clearInterval(check);
            release();
          }
        }, 5);
        check.unref();
        req.socket.on("close", () => clearInterval(check));
      }
      return;
    }
    if (pathname === "/hung.png") {
      imageSeen = true;
      imageSocketCloses.push(new Promise((resolve) => req.socket.once("close", resolve)));
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    expect(capture.routes["/"].htmlNormalized).toContain("<h1>original</h1>");
    expect(capture.routes["/"].htmlNormalized).not.toContain("<h1>second</h1>");
    expect(capture.routes["/"].responses.some((r) => new URL(r.url).pathname === "/hung.png")).toBe(false);
    expect(imageSocketCloses.length).toBeGreaterThan(0);
    let timedOut = false;
    const guard = setTimeout(() => {
      timedOut = true;
    }, 10000);
    await Promise.race([
      Promise.all(imageSocketCloses),
      new Promise<void>((resolve) => {
        const tick = setInterval(() => {
          if (timedOut) {
            clearInterval(tick);
            resolve();
          }
        }, 10);
      }),
    ]);
    clearTimeout(guard);
    expect(timedOut).toBe(false);
  } finally {
    await served.close();
  }
}, 300000);

// capture-sw-settle criterion 4: on a real insecure distDir capture where
// navigator.serviceWorker naturally does not exist, a fetch started from
// a load handler is still recorded and awaited at both widths. The
// absence is proven behaviorally, not assumed: the page's load handler
// fetches /sw-absent or /sw-present by the real 'serviceWorker' in
// navigator check, and the capture must record /sw-absent only. Red on
// head 4513291bac — no insecure dist capture exists there, the capture
// runs secure and the page fetches /sw-present. Green on base and on the
// repaired head. The guard against the wrapper running without its
// presence check is the injection recorded in plan.md.
test("capture records a load-handler fetch on a dist capture with no service worker API", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const parent = await mkdtemp(path.join(tmpdir(), "capture-dist-no-sw-"));
  const distDir = path.join(parent, "dist");
  try {
    await mkdir(distDir, { recursive: true });
    await writeFile(
      path.join(distDir, "index.html"),
      "<!doctype html><script>addEventListener('load', () => {"
        + " fetch('/late.txt?w=' + innerWidth);"
        + " fetch(('serviceWorker' in navigator ? '/sw-present.txt' : '/sw-absent.txt') + '?w=' + innerWidth);"
        + " });</script>",
    );
    await writeFile(path.join(distDir, "late.txt"), "late");
    await writeFile(path.join(distDir, "sw-absent.txt"), "absent");
    await writeFile(path.join(distDir, "sw-present.txt"), "present");
    const capture = await captureSite({ distDir, browser: sharedCaptureBrowser, insecureDistOrigin: true });
    expect(capture.routes["/"].documentStatus).toBe(200);
    for (const width of ["390", "1440"]) {
      const record = capture.routes["/"].responses.find((response) => {
        const url: URL = new URL(response.url);
        return url.pathname === "/late.txt" && url.searchParams.get("w") === width;
      });
      expect(record?.sha256).toBe(createHash("sha256").update("late").digest("hex"));
      const absent = capture.routes["/"].responses.find((response) => {
        const url: URL = new URL(response.url);
        return url.pathname === "/sw-absent.txt" && url.searchParams.get("w") === width;
      });
      expect(absent?.sha256).toBe(createHash("sha256").update("absent").digest("hex"));
    }
    expect(capture.routes["/"].responses.some((response) => new URL(response.url).pathname === "/sw-present.txt")).toBe(false);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
}, 300000);

// capture-sw-settle review F1 reproduction: the unchanged-output gate
// captures built artifacts through captureSite's distDir mode, so a build
// that registers a service worker must be refused there. On head
// 37f97fc1a2 dist captures run at an insecure origin where registration
// cannot even start, the capture resolves, and this test is red — the
// join-prep gate passed exactly such a build in B's Chromium trace
// (implementation/check-review-b-classic-and-module-1795976415233-4157034.log).
test("capture refuses a dist capture whose built page registers a service worker", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const parent = await mkdtemp(path.join(tmpdir(), "capture-dist-sw-"));
  const distDir = path.join(parent, "dist");
  try {
    await mkdir(distDir, { recursive: true });
    await writeFile(
      path.join(distDir, "index.html"),
      "<!doctype html><script>navigator.serviceWorker.register('/sw.js');</script>",
    );
    await writeFile(path.join(distDir, "sw.js"), "self.addEventListener('fetch', () => undefined);");
    const failure = await captureSite({ distDir, browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved a dist page that registers a service worker");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain("service worker registered during capture");
    expect(message).toContain("/sw.js");
    await expectNoUnhandledRejection();
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
}, 300000);

// capture-sw-settle criterion 5: the refusal comes from a route handler
// failure. /app.js is held until the first pageTask evaluate is entered
// and then its socket is destroyed, so interception.fail always lands
// while that page call is held — no failure can predate the first poll.
// The held call is released from the context.close wrapper with a valid
// answer. Base then issues follow-up page calls after close began (red);
// the head issues zero and rejects naming /app.js without hanging.
test("capture issues no page call after close begins when a route handler failure refuses early", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const hold = createPageTaskHold();
  let appSocket: import("node:net").Socket | undefined;
  let appSeenResolve!: () => void;
  const appSeen: Promise<void> = new Promise<void>((resolve) => {
    appSeenResolve = resolve;
  });
  let slowRes: http.ServerResponse | undefined;
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>fetch("/app.js"); fetch("/slow.js");</script>',
      );
      return;
    }
    if (pathname === "/app.js") {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      appSocket = req.socket;
      appSeenResolve();
      return;
    }
    if (pathname === "/slow.js") {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      slowRes = res;
      return;
    }
    res.writeHead(404).end();
  });
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    hold.wire(context);
    return context;
  });
  const orchestration = (async (): Promise<void> => {
    await Promise.all([hold.entered, appSeen]);
    appSocket?.destroy();
  })();
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved despite the reset /app.js");
      },
      (err: unknown) => err,
    );
    await orchestration;
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain(served.url + "/app.js");
    expect(hold.wasHeldAtClose()).toBe(true);
    expect(hold.callsAfterClose()).toBe(0);
    slowRes?.end("console.log('late');");
    await expectNoUnhandledRejection();
  } finally {
    contextSpy.mockRestore();
    hold.release();
    slowRes?.end();
    await served.close();
  }
}, 300000);

// capture-sw-settle review F2 reproduction: a module worker with a static
// import registers only when its options reach the native call — probed
// 2026-11-29: classic parsing of a static import rejects the registration
// while { type: "module" } resolves. On head 37f97fc1a2 the wrapper drops
// the options argument, the registration rejects inside the capture, the
// page runs its rejection fetch, and this test is red: the capture
// resolves instead of refusing the worker that really registers.
test("capture refuses a module worker that registers only with its options", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/swmod.js", { type: "module" }).then('
          + "() => fetch('/mod-registered'), () => fetch('/mod-rejected'));</script>",
      );
      return;
    }
    if (pathname === "/swmod.js") {
      res.writeHead(200, { "content-type": "text/javascript" }).end(
        "import './swmod-dep.js';\nself.addEventListener('fetch', () => undefined);",
      );
      return;
    }
    if (pathname === "/swmod-dep.js") {
      res.writeHead(200, { "content-type": "text/javascript" }).end("globalThis.__swmodDep = 1;");
      return;
    }
    if (pathname === "/mod-registered" || pathname === "/mod-rejected") {
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved a page whose module worker registers");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain("service worker registered during capture");
    expect(message).toContain("/swmod.js");
    await expectNoUnhandledRejection();
  } finally {
    await served.close();
  }
}, 300000);

// capture-sw-settle review F3 reproduction: the top-level page's
// registration of /sw.js is pending forever because the worker script is
// never answered, while a same-origin iframe's registration of the same
// URL rejects at once under its worker-src 'none' policy. On head
// 37f97fc1a2 the one-by-one merge lets the iframe's rejection overwrite
// the live pending entry, quiet opens, the capture resolves, and this
// test is red — B reproduced exactly this in the trace
// implementation/check-review-b-pending-sibling-1795976356233-4155118.log.
// The fixed merge folds entries per poll, so the pending call always
// outranks its rejected sibling and the capture is refused at the driven
// bound naming the pending script URL.
test("capture's settle bound survives a rejected sibling registration of the same URL", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const sentinel = 1534567891;
  const driver = driveSettleBound(sentinel);
  let swSeenFlag = false;
  let rejectionSeen = false;
  let swRes: http.ServerResponse | undefined;
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/sw.js");</script><iframe src="/frame"></iframe>',
      );
      return;
    }
    if (pathname === "/frame") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": "worker-src 'none'" }).end(
        '<!doctype html><script>navigator.serviceWorker.register("/sw.js").then(undefined, () => fetch("/rejected-beacon"));</script>',
      );
      return;
    }
    if (pathname === "/rejected-beacon") {
      rejectionSeen = true;
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    if (pathname === "/sw.js") {
      swSeenFlag = true;
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      swRes = res;
      return;
    }
    res.writeHead(404).end();
  });
  let pollsAfterRejection = 0;
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    context.on("page", (page: Page) => {
      const originalEvaluate = page.evaluate.bind(page);
      page.evaluate = function (this: Page, ...args: unknown[]): unknown {
        return Promise.resolve((originalEvaluate as (...inner: unknown[]) => unknown)(...args)).then((value) => {
          // The beacon fetch starts in the entry-flip microtask, so one
          // completed poll after the beacon means the flip is already
          // merged on a broken head: the bound can only fire once quiet
          // really is open there, keeping both colours deterministic.
          if (swSeenFlag && rejectionSeen) {
            pollsAfterRejection += 1;
            if (pollsAfterRejection === 1) driver.fire();
          }
          return value;
        });
      } as typeof page.evaluate;
    });
    return context;
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser, settleTimeout: sentinel }).then(
      () => {
        throw new Error("captureSite resolved while a registration was still pending");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain("did not settle");
    expect(message).toContain(served.url + "/sw.js");
    expect(driver.count()).toBe(1);
    await expectNoUnhandledRejection();
  } finally {
    driver.restore();
    contextSpy.mockRestore();
    swRes?.end("self.addEventListener('fetch', () => undefined);");
    await served.close();
  }
}, 300000);

// capture-sw-settle review F4 reproduction: the route failure lands while
// the navigation's document text is still being read, before the first
// pageTask poll exists. The document text result is computed eagerly and
// held at the text() call; /app.js is reset once both the text read is
// entered and its request was seen. The held text is released from the
// context.close wrapper, so close always begins while the width loop sits
// at the document-read boundary. On head 37f97fc1a2 the loop proceeds
// into settle() without rechecking the abort and issues its first
// page.evaluate after close began — red; the fixed head checks the abort
// at the boundary and issues zero page calls after close.
test("capture issues no page call after close begins when a route failure lands before polling starts", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  let appSocket: import("node:net").Socket | undefined;
  let appSeenResolve!: () => void;
  const appSeen: Promise<void> = new Promise<void>((resolve) => {
    appSeenResolve = resolve;
  });
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>fetch("/app.js");</script>',
      );
      return;
    }
    if (pathname === "/app.js") {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.flushHeaders();
      appSocket = req.socket;
      appSeenResolve();
      return;
    }
    res.writeHead(404).end();
  });
  let closeBegan = false;
  let callsAfter = 0;
  let textEnteredResolve!: () => void;
  const textEntered: Promise<void> = new Promise<void>((resolve) => {
    textEnteredResolve = resolve;
  });
  let textRelease: null | (() => void) = null;
  let firstGoto = true;
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    context.on("page", (page: Page) => {
      const originalEvaluate = page.evaluate.bind(page);
      page.evaluate = function (this: Page, ...args: unknown[]): unknown {
        if (closeBegan) callsAfter += 1;
        return (originalEvaluate as (...inner: unknown[]) => unknown)(...args);
      } as typeof page.evaluate;
      const originalGoto = page.goto.bind(page);
      page.goto = async function (this: Page, ...args: unknown[]): Promise<unknown> {
        const nav = await (originalGoto as (...inner: unknown[]) => Promise<unknown>)(...args);
        if (firstGoto && nav !== null) {
          firstGoto = false;
          const response = nav as { text: () => Promise<string> };
          const originalText = response.text.bind(response);
          const eagerText = originalText();
          response.text = async (): Promise<string> => {
            const body = await eagerText;
            textEnteredResolve();
            await new Promise<void>((resolve) => {
              textRelease = (): void => resolve();
              if (closeBegan) resolve();
            });
            return body;
          };
        }
        return nav;
      } as typeof page.goto;
    });
    const originalClose = context.close.bind(context);
    context.close = async (...args: unknown[]): Promise<void> => {
      closeBegan = true;
      await originalClose(...args);
      textRelease?.();
    };
    return context;
  });
  const orchestration = (async (): Promise<void> => {
    await Promise.all([textEntered, appSeen]);
    appSocket?.destroy();
  })();
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser }).then(
      () => {
        throw new Error("captureSite resolved despite the reset /app.js");
      },
      (err: unknown) => err,
    );
    await orchestration;
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain(served.url + "/app.js");
    expect(callsAfter).toBe(0);
    await expectNoUnhandledRejection();
  } finally {
    contextSpy.mockRestore();
    textRelease?.();
    await served.close();
  }
}, 300000);

// capture-settle-signal criterion 1: a page that keeps starting a request
// more often than every 500 ms after load (a quiet window never opens, so
// networkidle can never fire) still finishes under request settlement and
// records its assets. Disk-mode fulfillment takes ~milliseconds, so the
// ~400 ms gaps are far longer than one request takes. The width-390
// document outlives the production 30 s bound; the 1440 document pings
// twice. The settleTimeout the caller sets must exceed the ping window.
test("capture records and finishes a page that pings past load without a quiet window", async () => {
  const parent = await mkdtemp(path.join(tmpdir(), "capture-settle-ping-"));
  const distDir = path.join(parent, "dist");
  const appJs = "document.title = 'ping-page';\n";
  try {
    await mkdir(distDir, { recursive: true });
    await writeFile(
      path.join(distDir, "index.html"),
      '<!doctype html><h1>ping-page</h1><script src="/app.js"></script><script>'
        + "const limit = innerWidth <= 400 ? 80 : 2; let n = 0;"
        + "const tick = () => { n += 1; fetch('/p.txt?w=' + innerWidth + '&i=' + n); if (n < limit) setTimeout(tick, 400); };"
        + "tick();"
        + "</script>",
    );
    await writeFile(path.join(distDir, "app.js"), appJs);
    await writeFile(path.join(distDir, "p.txt"), "ping");
    const capture = await captureSite({ distDir, browser: sharedCaptureBrowser, settleTimeout: 45_000 });
    const route = capture.routes["/"];
    expect(route.documentStatus).toBe(200);
    expect(route.htmlNormalized).toContain("ping-page");
    const app = route.responses.find((r) => new URL(r.url).pathname === "/app.js");
    expect(app?.sha256).toBe(createHash("sha256").update(appJs).digest("hex"));
    const pings = route.responses.filter((r) => new URL(r.url).pathname === "/p.txt");
    expect(pings.some((r) => new URL(r.url).searchParams.get("w") === "390")).toBe(true);
    expect(pings.some((r) => new URL(r.url).searchParams.get("w") === "1440")).toBe(true);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
}, 300000);

// capture-settle-trace: one recorder serving both capture-settle cases.
// Each case attaches it inside its newContext spy's context.on("page")
// listener, so its listeners register before captureRoute's on the same
// emitter and record Node-side arrival order; captureRoute's own cleanup
// leaves them attached, so the page close at context.close() and the test's
// captureSite-return mark end the trace. Page events after the close are
// teardown noise and are dropped so the trace always ends page close, then
// the captureSite return. The trace text is passed as the digest expect's
// message, so it prints only when a digest is missing.
const captureTrace = (): { attach: (page: Page) => void; mark: (label: string) => void; render: () => string } => {
  const events: Array<{ t: number; label: string }> = [];
  const t0 = Date.now();
  const mark = (label: string): void => {
    events.push({ t: Date.now(), label });
  };
  let pageClosed = false;
  const pageMark = (label: string): void => {
    if (!pageClosed) mark(label);
  };
  const attach = (page: Page): void => {
    const originalGoto: typeof page.goto = page.goto.bind(page);
    page.goto = async (url, gotoOptions): ReturnType<typeof page.goto> => {
      pageMark(`goto start ${url}`);
      return await originalGoto(url, gotoOptions);
    };
    const isMainDocument = (req: PlaywrightRequest): boolean => {
      try {
        return req.isNavigationRequest() && req.resourceType() === "document" && req.frame() === page.mainFrame();
      } catch {
        return false;
      }
    };
    page.on("request", (req: PlaywrightRequest) => {
      pageMark(`${isMainDocument(req) ? "main-document request" : "request"} ${req.url()}`);
    });
    page.on("requestfinished", (req: PlaywrightRequest) => {
      pageMark(`requestfinished ${req.url()}`);
    });
    page.on("requestfailed", (req: PlaywrightRequest) => {
      const failure = req.failure()?.errorText;
      pageMark(`requestfailed ${req.url()}${failure === undefined ? "" : ` (${failure})`}`);
    });
    page.on("load", () => {
      pageMark("load");
    });
    page.on("framenavigated", (frame: Frame) => {
      if (frame === page.mainFrame()) pageMark(`framenavigated ${frame.url()}`);
    });
    page.on("close", () => {
      pageClosed = true;
      mark("page close");
    });
  };
  const render = (): string =>
    "capture trace (ms from listener attach):\n" + events.map((event) => `+${event.t - t0}ms ${event.label}`).join("\n");
  return { attach, mark, render };
};

// capture-settle-signal criterion 2: a request started from the .then of a
// response that landed after load is waited for and recorded at both
// widths. A capture that only waits for load misses /b; the digests are
// computed from the bytes served here, not from a capture.
test("capture waits for a fetch chained off a delayed response at both widths", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const trace = captureTrace();
  const bodyFor = (label: string, width: string): string => `${label}-body-${width}`;
  const served = await serveHttp((req, res) => {
    const parsed = new URL(req.url ?? "/", "http://127.0.0.1");
    const pathname = parsed.pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><script>'
          + "fetch('/a?w=' + innerWidth).then(() => fetch('/b?w=' + innerWidth));"
          + "</script>",
      );
      return;
    }
    if (pathname === "/a") {
      setTimeout(() => res.writeHead(200, { "content-type": "text/plain" }).end(bodyFor("a", parsed.searchParams.get("w") ?? "?")), 250);
      return;
    }
    if (pathname === "/b") {
      res.writeHead(200, { "content-type": "text/plain" }).end(bodyFor("b", parsed.searchParams.get("w") ?? "?"));
      return;
    }
    res.writeHead(404).end();
  });
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    context.on("page", (page) => {
      trace.attach(page);
    });
    return context;
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    trace.mark("captureSite returned");
    const responses = capture.routes["/"].responses;
    for (const width of ["390", "1440"]) {
      for (const label of ["a", "b"]) {
        const record = responses.find((r) => {
          const u = new URL(r.url);
          return u.pathname === `/${label}` && u.searchParams.get("w") === width;
        });
        expect(record?.sha256, trace.render()).toBe(createHash("sha256").update(bodyFor(label, width)).digest("hex"));
      }
    }
  } finally {
    contextSpy.mockRestore();
    await served.close();
  }
}, 300000);

// capture-settle-signal criterion 3: a request that never finishes fails
// the capture at its settle bound, naming the route, the width and that
// request's URL — whether the request blocks load (img) or starts after it
// (load-event fetch). The bound defaults to 30 s.
test("capture fails its settle bound naming route, width and a load-blocking request", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><h1>hung</h1><img src="/hang.img">',
      );
      return;
    }
    if (pathname === "/hang.img") {
      res.writeHead(200, { "content-type": "image/png" });
      res.flushHeaders();
      return; // never answered
    }
    res.writeHead(404).end();
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser, settleTimeout: 1_000 }).then(
      () => {
        throw new Error("captureSite resolved despite the hung image");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain('"/"');
    expect(message).toContain("390");
    expect(message).toContain(served.url + "/hang.img");
  } finally {
    await served.close();
  }
}, 300000);

test("capture fails its settle bound naming route, width and a request hung after load", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        '<!doctype html><h1>hung</h1><script>'
          + "addEventListener('load', () => { fetch('/hang.txt'); });"
          + "</script>",
      );
      return;
    }
    if (pathname === "/hang.txt") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.flushHeaders();
      return; // never answered
    }
    res.writeHead(404).end();
  });
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser, settleTimeout: 1_000 }).then(
      () => {
        throw new Error("captureSite resolved despite the hung fetch");
      },
      (err: unknown) => err,
    );
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain('"/"');
    expect(message).toContain("390");
    expect(message).toContain(served.url + "/hang.txt");
  } finally {
    await served.close();
  }
}, 300000);

// capture-sw-settle criterion 6 (pending half): the busy loop and the
// 1800 ms clock are gone. The load handler still starts /hang.txt, but the
// blocked page task is the held pageTask evaluate. The test drives the
// bound itself (sentinel 1587654321): it fires only after the held call
// was entered and the server saw /hang.txt, so no latency can reorder the
// events — entered, bound fires, rejection, context.close, release. The
// rejection while the call is still held is the proof the bound does not
// wait for the task; the deliberate break (a capture that waits for it)
// hangs and goes red at the test's own timeout, shown in plan.md.
test("capture enforces its settle bound while a load handler blocks page tasks", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const sentinel = 1587654321;
  const driver = driveSettleBound(sentinel);
  const hold = createPageTaskHold();
  let hangSeenResolve!: () => void;
  const hangSeen: Promise<void> = new Promise<void>((resolve) => {
    hangSeenResolve = resolve;
  });
  const served = await serveHttp((req, res) => {
    const pathname: string = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        "<!doctype html><script>addEventListener('load', () => fetch('/hang.txt'));</script>",
      );
      return;
    }
    if (pathname === "/hang.txt") {
      hangSeenResolve();
      res.writeHead(200, { "content-type": "text/plain" });
      res.flushHeaders();
      return;
    }
    res.writeHead(404).end();
  });
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    hold.wire(context);
    return context;
  });
  const orchestration = (async (): Promise<void> => {
    await Promise.all([hold.entered, hangSeen]);
    driver.fire();
  })();
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser, settleTimeout: sentinel }).then(
      () => {
        throw new Error("captureSite resolved despite blocked page work");
      },
      (err: unknown) => err,
    );
    await orchestration;
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain('"/"');
    expect(message).toContain("390");
    expect(message).toContain(served.url + "/hang.txt");
    expect(message).toContain(String(sentinel));
    expect(hold.wasHeldAtClose()).toBe(true);
    expect(driver.count()).toBe(1);
    await expectNoUnhandledRejection();
  } finally {
    driver.restore();
    contextSpy.mockRestore();
    hold.release();
    await served.close();
  }
}, 300000);

test("capture waits for the current document load after a previous document loads during goto", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const served = await serveHttp((req, res) => {
    const pathname: string = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        "<!doctype html><body><script>"
          + "const frame = document.createElement('iframe'); document.body.append(frame);"
          + "frame.contentDocument.open(); frame.contentDocument.write('<h1>loading</h1>');"
          + "setTimeout(() => frame.contentDocument.close(), 250);"
          + "addEventListener('load', () => fetch('/loaded.txt?w=' + innerWidth));"
          + "</script>",
      );
      return;
    }
    if (pathname === "/previous") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<!doctype html><h1>previous</h1>");
      return;
    }
    if (pathname === "/loaded.txt") {
      res.writeHead(200, { "content-type": "text/plain" }).end("loaded");
      return;
    }
    res.writeHead(404).end();
  });
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const trace = captureTrace();
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    context.on("page", (page) => {
      // Attached before the previous-document wrapper so both real
      // navigations record a goto start in arrival order.
      trace.attach(page);
      const originalGoto: typeof page.goto = page.goto.bind(page);
      // Real navigations place the previous load inside capture's goto,
      // after its reset and before the current document commits.
      page.goto = async (url, gotoOptions): ReturnType<typeof page.goto> => {
        await Promise.all([page.waitForEvent("load"), originalGoto(served.url + "/previous")]);
        return await originalGoto(url, gotoOptions);
      };
    });
    return context;
  });
  try {
    const capture: SiteCapture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    trace.mark("captureSite returned");
    for (const width of ["390", "1440"]) {
      const record = capture.routes["/"].responses.find((response) => {
        const url: URL = new URL(response.url);
        return url.pathname === "/loaded.txt" && url.searchParams.get("w") === width;
      });
      expect(record?.sha256, trace.render()).toBe(createHash("sha256").update("loaded").digest("hex"));
    }
  } finally {
    contextSpy.mockRestore();
    await served.close();
  }
}, 300000);

test("capture settles a fetch the page starts inside its own load handler", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  // A request initiated while the load event dispatches is part of the
  // settled document's request chain: its requestWillBeSent can still be
  // in flight to Node when Node-side checks observe quiet, so settlement
  // must compare the renderer's started count against delivered events.
  const served = await serveHttp((req, res) => {
    const pathname: string = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        "<!doctype html><script>addEventListener('load', () => fetch('/late.txt?w=' + innerWidth));</script>",
      );
      return;
    }
    if (pathname === "/late.txt") {
      res.writeHead(200, { "content-type": "text/plain" }).end("late");
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture: SiteCapture = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser });
    for (const width of ["390", "1440"]) {
      const record = capture.routes["/"].responses.find((response) => {
        const url: URL = new URL(response.url);
        return url.pathname === "/late.txt" && url.searchParams.get("w") === width;
      });
      expect(record?.sha256).toBe(createHash("sha256").update("late").digest("hex"));
    }
  } finally {
    await served.close();
  }
}, 300000);

// The default settle bound is the named export captureRoute uses when the
// caller passes no settleTimeout; the value is asserted here so a change to
// the default fails without paying a real wait. The timeout path itself is
// covered by the short-bound tests above.
test("capture defaults its settle bound to the current 30 s", async () => {
  // Lazy like formFindingOwner: a missing export fails this test without
  // masking the file's other cases.
  const { DEFAULT_SETTLE_TIMEOUT_MS } = await import("../scripts/libraries/unchanged-output");
  expect(DEFAULT_SETTLE_TIMEOUT_MS).toBe(30_000);
});

// capture-observation-order criterion 1: request observation stalled
// past the old 100 ms quiet window while the page keeps answering — the
// capture must still record the page's requests at both widths. SIGSTOP
// on a private browser's network service delays every request event on
// the route-observation path; requests the page started during the stall
// queue and announce after resume. Two shapes are driven per width. The
// image request (new Image().src — a declarative kind the renderer-side
// fetch/XHR counters do not count) is initiated inside the stall: under
// the old rule the quiet window opens and closes before it ever
// announces, so it arrives during the next width's in-flight navigation
// and is pruned at that document's commit — lost, the same outcome as
// the production red. The scripted trio /a /b /loaded.txt are initiated
// right after resume: under the old rule the width's settle already
// returned, so they initiate on the next width's document (tagged 1440)
// or die with the previous one; under the order-proof rule they
// initiate ahead of the proof marker — the image's announcement and the
// trio's renderer counts keep settle open until all are observed. The
// witness browser is private to this test — stopping a process of
// sharedCaptureBrowser would stall every other case — and launchServer
// exposes the browser pid the network service is located under.
test("capture records requests whose observation stalls past the old quiet window", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const trace = captureTrace();
  const observe = { routeFetchCount: 0 };
  const served = await serveHttp((req, res) => {
    const parsed = new URL(req.url ?? "/", "http://127.0.0.1");
    const pathname = parsed.pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<!doctype html><h1>stalled observation</h1>");
      return;
    }
    if (pathname === "/a" || pathname === "/b" || pathname === "/loaded.txt") {
      res.writeHead(200, { "content-type": "text/plain" }).end(`${pathname.slice(1)}-body-${parsed.searchParams.get("w") ?? "?"}`);
      return;
    }
    if (pathname === "/img") {
      res.writeHead(200, { "content-type": "image/png" }).end(`img-body-${parsed.searchParams.get("w") ?? "?"}`);
      return;
    }
    res.writeHead(404).end();
  });

  const { launchOptionsEnv } = await import("../../_shared/libraries/browser-owner/index.mjs");
  const env: Record<string, string | undefined> = { ...process.env, ...launchOptionsEnv() };
  delete env.DBUS_SESSION_BUS_ADDRESS;
  const browserServer = await chromium.launchServer({ headless: true, env });
  const browser: import("@playwright/test").Browser = await chromium.connect(browserServer.wsEndpoint());
  const browserPid: number | undefined = browserServer.process().pid;
  if (browserPid === undefined) throw new Error("launchServer browser process has no pid");

  // The browser's own process tree, read from /proc. The host process table
  // grows with every other run on the machine and overflowed a `ps -e` buffer.
  const procRead = <T>(read: () => T, gone: T): T => {
    try {
      return read();
    } catch (error) {
      // A process of the tree can exit between its listing and the read.
      const code: string | undefined = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT" || code === "ESRCH") return gone;
      throw error;
    }
  };
  const childPids = (pid: number): number[] =>
    procRead((): string[] => readdirSync(`/proc/${pid}/task`), [])
      .flatMap((tid: string): string[] => procRead((): string => readFileSync(`/proc/${pid}/task/${tid}/children`, "utf8"), "").split(/\s+/))
      .filter((text: string): boolean => text !== "")
      .map(Number);
  const browserTree = (pid: number): Array<{ pid: number; args: string }> =>
    childPids(pid).flatMap((child: number): Array<{ pid: number; args: string }> => [
      { pid: child, args: procRead((): string => readFileSync(`/proc/${child}/cmdline`, "utf8"), "") },
      ...browserTree(child),
    ]);

  let networkPid = -1;
  const stalls: number[] = [];
  let stallRoundTrips = 0;
  const originalNewContext: typeof browser.newContext = browser.newContext.bind(browser);
  const newContextSpy = spyOn(browser, "newContext");
  try {
    // Warm one page so the network service exists before it is located.
    const warmup = await browser.newPage();
    await warmup.goto(`${served.url}/`);
    await warmup.close();
    for (let attempt = 0; attempt < 100 && networkPid === -1; attempt += 1) {
      const hit = browserTree(browserPid).find((row) => row.args.includes("network.mojom.NetworkService"));
      if (hit !== undefined) networkPid = hit.pid;
      else await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (networkPid === -1) throw new Error(`no network.mojom.NetworkService descendant of browser pid ${browserPid}`);

    // The stall driver attaches inside the newContext spy so its load
    // listener registers before captureRoute's: at each document's load it
    // stops the network service, proves the renderer still answers a
    // round-trip, initiates the three witness requests first inside the
    // stall, holds ~350 ms (past the old 100 ms window), then resumes.
    // SIGCONT and the trio gate also release on failure so a dead page
    // never leaves a stopped process behind.
    newContextSpy.mockImplementation(async (options): Promise<BrowserContext> => {
      const context: BrowserContext = await originalNewContext(options);
      context.on("page", (page: Page) => {
        trace.attach(page);
        page.on("load", () => {
          if (networkPid === -1) return;
          try {
            process.kill(networkPid, "SIGSTOP");
          } catch {
            return;
          }
          stalls.push(Date.now());
          void (async (): Promise<void> => {
            await page.evaluate(() => 1);
            stallRoundTrips += 1;
            await page.evaluate(async (): Promise<void> => {
              const w: number = innerWidth;
              const img = new Image();
              img.src = `/img?w=${w}`;
              const until: number = Date.now() + 350;
              while (Date.now() < until) await new Promise((resolve) => setTimeout(resolve, 0));
            });
            try {
              process.kill(networkPid, "SIGCONT");
            } catch {
              // service exited with the browser
            }
            // The trio initiate right after resume: past the old rule's
            // settle return (the viewport is already the next width's
            // and its document commits behind the stalled navigation),
            // inside the order proof's still-open epoch (same document).
            void page.evaluate((): void => {
              const w: number = innerWidth;
              void fetch(`/a?w=${w}`).then(() => fetch(`/b?w=${w}`)).catch(() => undefined);
              void fetch(`/loaded.txt?w=${w}`).catch(() => undefined);
            }).catch(() => undefined);
          })().catch(() => {
            try {
              process.kill(networkPid, "SIGCONT");
            } catch {
              // service exited with the browser
            }
          });
        });
      });
      return context;
    });

    const capture = await captureSite({ baseUrl: served.url, routes: ["/"], browser }, observe);
    trace.mark("captureSite returned");
    const responses = capture.routes["/"].responses;
    for (const width of ["390", "1440"]) {
      for (const label of ["a", "b", "loaded.txt", "img"]) {
        const record = responses.find((r) => {
          const u = new URL(r.url);
          return u.pathname === `/${label}` && u.searchParams.get("w") === width;
        });
        expect(record?.sha256, trace.render()).toBe(createHash("sha256").update(`${label}-body-${width}`).digest("hex"));
      }
    }
    // Criteria 1's stalls ran for both widths with the page answering
    // round-trips, and criterion 6: the order proof's own traffic never
    // appears in the result — no marker URL in responses and the fetch
    // count covers only requests that reached the server.
    expect(stalls.length).toBe(2);
    expect(stallRoundTrips).toBe(2);
    expect(responses.every((r) => !r.url.includes("capture-order"))).toBe(true);
    // routeFetchCount counts only real page requests: the document plus
    // /img, /a, /loaded.txt and /b at each of the two widths. The
    // sitemap probes and the warmup page reach the server but are not
    // route fetches, and marker requests are fulfilled locally before
    // the counter, so they can never appear here.
    expect(observe.routeFetchCount).toBe(10);
  } finally {
    newContextSpy.mockRestore();
    if (networkPid !== -1) {
      try {
        process.kill(networkPid, "SIGCONT");
      } catch {
        // already resumed or gone
      }
    }
    await browser.close();
    await browserServer.close();
    await served.close();
  }
}, 300000);

// capture-observation-order criteria 4 and 5: with a page task held
// blocked, the settle bound rejects without waiting for that task, leaves
// no unhandled rejection and cancels the pending order proof. The proof's
// page call queues behind the blocking task at the bound, and the bound
// message names only requests the capture observed — with nothing pending
// its list is empty and the proof's own marker is never named.
// capture-sw-settle criterion 6 (empty half): nothing is pending, so the
// bound message's unfinished-requests list is empty and the order proof's
// own marker is never named. The blocked page task is the held pageTask
// evaluate; the test drives the bound itself (sentinel 1598765432) and
// fires it once the held call was entered. Same order proof as the
// pending half, deliberate break identical, shown in plan.md.
test("capture enforces its settle bound while a page task blocks the order proof", async () => {
  globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => await originalFetch(input, init));
  const sentinel = 1598765432;
  const driver = driveSettleBound(sentinel);
  const hold = createPageTaskHold();
  const served = await serveHttp((req, res) => {
    const pathname: string = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<!doctype html><h1>passive</h1>");
      return;
    }
    res.writeHead(404).end();
  });
  const originalNewContext: typeof sharedCaptureBrowser.newContext = sharedCaptureBrowser.newContext.bind(sharedCaptureBrowser);
  const contextSpy = spyOn(sharedCaptureBrowser, "newContext").mockImplementation(async (options): Promise<BrowserContext> => {
    const context: BrowserContext = await originalNewContext(options);
    hold.wire(context);
    return context;
  });
  const orchestration = (async (): Promise<void> => {
    await hold.entered;
    driver.fire();
  })();
  try {
    const failure = await captureSite({ baseUrl: served.url, routes: ["/"], browser: sharedCaptureBrowser, settleTimeout: sentinel }).then(
      () => {
        throw new Error("captureSite resolved despite blocked page work");
      },
      (err: unknown) => err,
    );
    await orchestration;
    const message = String(failure instanceof Error ? failure.message : failure);
    expect(message).toContain('"/"');
    expect(message).toContain("390");
    expect(message).not.toContain("capture-order");
    expect(message).toMatch(/unfinished requests: (;|$)/);
    expect(message).toContain(String(sentinel));
    expect(hold.wasHeldAtClose()).toBe(true);
    expect(driver.count()).toBe(1);
    await expectNoUnhandledRejection();
  } finally {
    driver.restore();
    contextSpy.mockRestore();
    hold.release();
    await served.close();
  }
}, 300000);

test("gate wiring: buildAtCommit builds each recorded commit in its own worktree", async () => {
  const root: string = await mkdtemp(path.join(tmpdir(), "gate-build-at-commit-"));
  fixtureRoots.push(root);
  const repoDir = path.join(root, "repo");
  await mkdir(path.join(repoDir, "src-site"), { recursive: true });
  await gitInProject(repoDir, ["init", "-q"]);
  await gitInProject(repoDir, ["config", "user.email", "fixture@example.test"]);
  await gitInProject(repoDir, ["config", "user.name", "fixture"]);
  await writeFile(path.join(repoDir, "package.json"), JSON.stringify({ name: "fixture-build", scripts: { build: "bun emit.mjs" } }));
  await writeFile(
    path.join(repoDir, "emit.mjs"),
    'import { cpSync, mkdirSync } from "node:fs";\nmkdirSync("dist", { recursive: true });\ncpSync("src-site", "dist", { recursive: true });\n',
  );
  await writeFile(path.join(repoDir, "src-site", "index.html"), "<!doctype html><h1>v1</h1>\n");
  await gitInProject(repoDir, ["add", "-A"]);
  await gitInProject(repoDir, ["commit", "-qm", "v1"]);
  const shaV1 = await gitInProject(repoDir, ["rev-parse", "HEAD"]);
  await writeFile(path.join(repoDir, "src-site", "index.html"), "<!doctype html><h1>v2</h1>\n");
  await gitInProject(repoDir, ["commit", "-qam", "v2"]);
  const shaV2 = await gitInProject(repoDir, ["rev-parse", "HEAD"]);

  let distV1 = "";
  let distV2 = "";
  try {
    distV1 = await buildAtCommit(repoDir, shaV1);
    distV2 = await buildAtCommit(repoDir, shaV2);
    expect(await readFile(path.join(distV1, "index.html"), "utf8")).toContain("v1");
    expect(await readFile(path.join(distV2, "index.html"), "utf8")).toContain("v2");
  } finally {
    if (distV1 !== "") {
      await discardBuildTree(distV1);
      expect(existsSync(distV1)).toBe(false);
    }
    if (distV2 !== "") {
      await discardBuildTree(distV2);
      expect(existsSync(distV2)).toBe(false);
    }
  }
}, 300000);

// headers-single-writer criterion 4: the byte-compare is a static-runtime
// check. Divergent bytes halt static prep HEADERS_STALE leaving the source
// untouched; emdash prep skips the block entirely (no write, no halt).
test("prep halts HEADERS_STALE on divergent header bytes instead of copying (static)", async () => {
  const fixture: Fixture = await createFixture("prep-built-header-copy-static");
  const source = "/new/*\n  Content-Security-Policy: default-src 'none'\n";
  const distRoot: string = path.join(fixture.root, "published-dist");
  const built: string = "# published policy\r\n/*\r\n\tContent-Security-Policy: default-src 'self'\r\n\r\n/private/*\r\n  Cache-Control: no-store\r\n";
  await mkdir(distRoot, { recursive: true });
  await writeFile(path.join(distRoot, "_headers"), built);
  await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "public", "_headers"), source);
  const handoff: { inputs: { dist_root?: string } } = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8"));
  handoff.inputs.dist_root = repoRelativePath(distRoot);
  await writeJson(fixture.prepHandoffPath, handoff);

  const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
    () => { throw new Error("expected HEADERS_STALE halt"); },
    (reason) => reason as DeployHalt,
  );
  expect(error.code).toBe("HEADERS_STALE");
  expect(await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8")).toBe(source);
});

test("emdash prep skips the headers check entirely, leaving divergent source bytes", async () => {
  const fixture: Fixture = await createFixture("prep-built-header-copy-emdash");
  await writeEmdashPrepHandoff(fixture);
  await writeEmdashWorkerEntry(fixture.projectRoot);
  const source = "/new/*\n  Content-Security-Policy: default-src 'none'\n";
  const distRoot: string = path.join(fixture.root, "published-dist");
  const built: string = "# published policy\r\n/*\r\n\tContent-Security-Policy: default-src 'self'\r\n\r\n/private/*\r\n  Cache-Control: no-store\r\n";
  await mkdir(distRoot, { recursive: true });
  await writeFile(path.join(distRoot, "_headers"), built);
  await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "public", "_headers"), source);
  const handoff: { inputs: { dist_root?: string } } = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8"));
  handoff.inputs.dist_root = repoRelativePath(distRoot);
  await writeJson(fixture.prepHandoffPath, handoff);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));
  expect(await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8")).toBe(source);
});

test("capture settles a CSP-restricted document without allowing its blocked assets", async () => {
  const distDir: string = await mkdtemp(path.join(tmpdir(), "capture-csp-"));
  const policy: string = REVIEW_CSP_CASES.find((fixture) => fixture.name === "default-only-none")!.inputPolicies[0];
  const html: string = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}"><h1>Static content</h1><img src="/blocked.png">`;
  const blockedBody: string = "blocked asset";
  try {
    await writeFile(path.join(distDir, "index.html"), html);
    await writeFile(path.join(distDir, "blocked.png"), blockedBody);
    const observe: { routeFetchCount: number } = { routeFetchCount: 0 };
    const capture: SiteCapture = await captureSite({ distDir, browser: sharedCaptureBrowser, settleTimeout: 1_000 }, observe);
    expect(capture.routes["/"].documentStatus).toBe(200);
    expect(capture.routes["/"].responses.map((response) => response.sha256)).toEqual([
      createHash("sha256").update(html).digest("hex"),
    ]);
    expect(capture.routes["/"].htmlNormalized).toBe(html);
    expect(observe.routeFetchCount).toBe(0);
  } finally {
    await rm(distDir, { recursive: true, force: true });
  }
}, 300000);

// Chromium keeps %2F-joined dot segments in the request URL ("/%2E%2E%2F"
// arrives verbatim), so resolveDistFile sees "/../secret.txt" after the
// handler's decodeURIComponent. Literal "/../" and "/%2E%2E/" spellings are
// normalized away by the URL parser before the request is made.
test("disk capture refuses an encoded traversal request that escapes the dist root", async () => {
  const parent = await mkdtemp(path.join(tmpdir(), "disk-capture-traversal-"));
  const distDir = path.join(parent, "dist");
  let servedDist: { url: string; close: () => void } | undefined;
  try {
    await mkdir(distDir, { recursive: true });
    await writeFile(path.join(parent, "secret.txt"), "outside-the-dist-root");
    await writeFile(
      path.join(distDir, "index.html"),
      '<!doctype html><img src="/%2E%2E%2Fsecret.txt"><script>fetch("/%2E%2E%2Fsecret.txt").catch(() => undefined);</script>',
    );
    const capture = await captureSite({ distDir, browser: sharedCaptureBrowser });
    const notFoundSha = createHash("sha256").update(Buffer.from("Not found")).digest("hex");
    const secretSha = createHash("sha256").update(Buffer.from("outside-the-dist-root")).digest("hex");
    const responses = capture.routes["/"].responses;
    const traversal = responses.filter((r) => decodeURIComponent(new URL(r.url).pathname).split("/").includes(".."));
    expect(traversal.length).toBeGreaterThanOrEqual(1);
    for (const r of traversal) expect(r.sha256).toBe(notFoundSha);
    expect(responses.some((r) => r.sha256 === secretSha)).toBe(false);
    // The server path refuses the same spellings: http.get sends the raw
    // request path, so the traversal reaches serveDistDir undecoded.
    servedDist = await serveDistDir(distDir);
    const port = Number(new URL(servedDist.url).port);
    for (const reqPath of ["/%2E%2E%2Fsecret.txt", "/../secret.txt"]) {
      const status = await new Promise<number>((resolve, reject) => {
        const req = http.get({ host: "127.0.0.1", port, path: reqPath }, (res) => {
          res.resume();
          res.on("end", () => resolve(res.statusCode ?? 0));
        });
        req.on("error", reject);
      });
      expect(status).toBe(404);
    }
  } finally {
    servedDist?.close();
    await rm(parent, { recursive: true, force: true });
  }
}, 300000);

test("disk capture resolveDistFile returns 404 for traversal pathnames", async () => {
  const parent = await mkdtemp(path.join(tmpdir(), "disk-capture-resolve-"));
  const distDir = path.join(parent, "dist");
  try {
    await mkdir(distDir, { recursive: true });
    await writeFile(path.join(parent, "secret.txt"), "outside-the-dist-root");
    await writeFile(path.join(distDir, "index.html"), "<!doctype html><h1>ok</h1>");
    expect(resolveDistFile(distDir, "/../secret.txt")).toEqual({ status: 404 });
    expect(resolveDistFile(distDir, decodeURIComponent("/%2e%2e%2fsecret.txt"))).toEqual({ status: 404 });
    expect(resolveDistFile(distDir, "/index.html").status).toBe(200);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
}, 300000);

// The page's only non-local requests are fetches to a second origin with a
// per-width query so each navigation records a distinct external URL and
// every route.fetch lands exactly once in responses.
test("disk capture resolves local requests without route.fetch and matches server capture", async () => {
  const parent = await mkdtemp(path.join(tmpdir(), "disk-capture-external-"));
  const distDir = path.join(parent, "dist");
  const externalBody = "external-asset-bytes";
  const servedExternal = await serveHttp((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (pathname === "/asset.txt") {
      res.writeHead(200, { "content-type": "text/plain" }).end(externalBody);
      return;
    }
    res.writeHead(404).end();
  });
  const observe = { routeFetchCount: 0 };
  let servedDist: { url: string; close: () => void } | undefined;
  try {
    await mkdir(distDir, { recursive: true });
    await writeFile(
      path.join(distDir, "index.html"),
      '<!doctype html><script>fetch("' + servedExternal.url + '/asset.txt?w=" + innerWidth).catch(() => undefined);</script>'
        + '<img src="/missing.png">',
    );
    const capture = await captureSite({ distDir, browser: sharedCaptureBrowser }, observe);
    const externalSha = createHash("sha256").update(externalBody).digest("hex");
    const notFoundSha = createHash("sha256").update(Buffer.from("Not found")).digest("hex");
    const diskResponses = capture.routes["/"].responses;
    const externalRecords = diskResponses.filter((r) => new URL(r.url).origin === new URL(servedExternal.url).origin);
    expect(externalRecords.length).toBeGreaterThanOrEqual(1);
    for (const r of externalRecords) expect(r.sha256).toBe(externalSha);
    expect(observe.routeFetchCount).toBe(externalRecords.length);
    const missing = diskResponses.find((r) => new URL(r.url).pathname === "/missing.png");
    expect(missing?.sha256).toBe(notFoundSha);

    servedDist = await serveDistDir(distDir);
    const byUrl = await captureSite({ baseUrl: servedDist.url, routes: Object.keys(capture.routes), browser: sharedCaptureBrowser });
    const signature = (r: { url: string; sha256: string }): string => {
      const u = new URL(r.url);
      return u.pathname + u.search + "=" + r.sha256;
    };
    for (const route of Object.keys(capture.routes)) {
      const urlRoute = byUrl.routes[route];
      expect(urlRoute).toBeDefined();
      if (urlRoute === undefined) continue;
      expect(urlRoute.documentStatus).toBe(capture.routes[route].documentStatus);
      expect(urlRoute.responses.map(signature).sort()).toEqual(capture.routes[route].responses.map(signature).sort());
    }
  } finally {
    servedDist?.close();
    await servedExternal.close();
    await rm(parent, { recursive: true, force: true });
  }
}, 300000);

// ---------------------------------------------------------------------------
// shared-test-browser: one Playwright browser for the whole file. Every
// captureSite below (and in captureFixtureSite) runs on it with a fresh
// context per route; two launch-boundary cases keep their own seam.
// ---------------------------------------------------------------------------

let sharedCaptureBrowser: import("@playwright/test").Browser;
const launchSharedCaptureBrowser = async (): Promise<import("@playwright/test").Browser> => {
  const { chromium: pw } = await import("@playwright/test");
  return pw.launch({ headless: true });
};
beforeAll(async () => {
  sharedCaptureBrowser = await launchSharedCaptureBrowser();
});
// When a test times out, bun kills every child process of the test process,
// this browser included, and isConnected() still reads true right after.
// Open a context before each test and relaunch when that fails, so one
// timeout fails one test and not every capture test after it. The old
// browser is closed first: it may still be running when a context fails
// for another reason.
beforeEach(async () => {
  const alive: boolean = await sharedCaptureBrowser.newContext().then(
    async (context: BrowserContext): Promise<boolean> => {
      await context.close();
      return true;
    },
    (): boolean => false,
  );
  if (!alive) {
    await sharedCaptureBrowser.close();
    sharedCaptureBrowser = await launchSharedCaptureBrowser();
  }
});
afterAll(async () => {
  await sharedCaptureBrowser?.close();
});

test("captureSite runs on the injected browser and opens a fresh context per route", async () => {
  const launchSpy = spyOn(chromium, "launch");
  const ctxSpy = spyOn(sharedCaptureBrowser, "newContext");
  const served = await serveHttp((req, res) => {
    if (req.url === "/" || req.url === "/two") {
      res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><h1>r</h1>");
      return;
    }
    res.writeHead(404).end();
  });
  try {
    const capture = await captureSite({ baseUrl: served.url, routes: ["/", "/two"], browser: sharedCaptureBrowser });
    expect(Object.keys(capture.routes).sort()).toEqual(["/", "/two"]);
    expect(launchSpy).not.toHaveBeenCalled();
    expect(ctxSpy).toHaveBeenCalledTimes(2);
    for (const call of ctxSpy.mock.calls) expect(call).toEqual([]);
  } finally {
    launchSpy.mockRestore();
    ctxSpy.mockRestore();
    await served.close();
  }
}, 300000);

test("captureSite rejects once with the launch error when its browser cannot start", async () => {
  const failure = await captureSite({ baseUrl: "http://127.0.0.1:1", routes: ["/"], launchOptions: { executablePath: "/nonexistent/browser/shared-test-browser" } }).then(
    () => {
      throw new Error("captureSite resolved despite an unlaunchable browser");
    },
    (err: unknown) => err,
  );
  expect(String(failure instanceof Error ? failure.message : failure)).toMatch(
    /executable.*exist|launch|ENOENT|browser/i,
  );
}, 300000);

test("two contexts on the shared browser cannot see each other's cookies, storage or service workers", async () => {
  const served = await serveHttp((req, res) => {
    const pathname = req.url ?? "/";
    if (pathname === "/sw.js") {
      res.writeHead(200, { "content-type": "text/javascript" }).end("self.addEventListener('fetch', () => undefined);");
      return;
    }
    res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html>");
  });
  try {
    const first = await sharedCaptureBrowser.newContext();
    const second = await sharedCaptureBrowser.newContext();
    try {
      const setter = await first.newPage();
      await setter.goto(served.url + "/");
      await setter.evaluate(() => {
        document.cookie = "probe-cookie=set";
        localStorage.setItem("probe-store", "set");
        void navigator.serviceWorker.register("/sw.js");
      });
      await setter.waitForTimeout(400);
      const own = await setter.evaluate(async () => ({
        cookie: document.cookie,
        store: localStorage.getItem("probe-store"),
        workers: (await navigator.serviceWorker.getRegistrations()).length,
      }));
      expect(own).toEqual({ cookie: "probe-cookie=set", store: "set", workers: 1 });
      const reader = await second.newPage();
      await reader.goto(served.url + "/");
      const isolated = await reader.evaluate(async () => ({
        cookie: document.cookie,
        store: localStorage.getItem("probe-store"),
        workers: (await navigator.serviceWorker.getRegistrations()).length,
      }));
      expect(isolated).toEqual({ cookie: "", store: null, workers: 0 });
    } finally {
      await first.close();
      await second.close();
    }
  } finally {
    await served.close();
  }
}, 300000);

const uploadFormsYamlPathFor = (fixture: Fixture): string =>
  path.join(fixture.root, ".spec", "workspaces", "website", "deliverables", "development", "forms", "forms.yaml");

const writeFormsYaml = async (fixture: Fixture, entries: Array<Record<string, unknown>>): Promise<void> => {
  await writeYaml(uploadFormsYamlPathFor(fixture), {
    $schema: "forms-config-v1",
    generated: "2026-10-16",
    forms: entries,
  });
};

const uploadFormsEntry = { provider: "formspark", form_id: "Up1a2b3c", form_key: "site/contact", name: "Lead capture", owner: "site", action: "https://submit-form.com/Up1a2b3c", source: "/", source_ref: "/.spec/shared/business/integrations/formspark.yaml", file_upload_field: "crtezi" };
const plainFormsEntry = { provider: "formspark", form_id: "Pl1a2b3c", form_key: "site/contact", name: "Lead capture", owner: "site", action: "https://submit-form.com/Pl1a2b3c", source: "/", source_ref: "/.spec/shared/business/integrations/formspark.yaml" };

const seedDeployConfig = async (fixture: Fixture, options: { uploads?: { bucket_name: string } } = {}): Promise<void> => {
  const baseline = load(await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "static-baseline", "deploy.yaml"), "utf8")) as ProjectDeployConfig;
  const seeded: ProjectDeployConfig = {
    ...baseline,
    worker: {
      ...baseline.worker,
      ...(options.uploads === undefined ? {} : { uploads: options.uploads }),
    },
  };
  await writeYaml(fixture.projectConfigPath, seeded);
};

describe("uploads record and kit", () => {
  const KIT_FILES = ["upload-worker.mjs", "upload-settings.json"] as const;
  const kitFileBytes = async (name: string): Promise<Buffer> =>
    readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "kit", name));

  const seedUploadedProject = async (fixture: Fixture): Promise<void> => {
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  };

  test("upload HEAD checks use the nested project copy instead of repository-root files", async () => {
    const repoRoot: string = await mkdtemp(path.join(tmpdir(), "upload-nested-head-"));
    const projectRoot: string = path.join(repoRoot, "website");
    try {
      await mkdir(projectRoot);
      await gitInProject(repoRoot, ["init", "-q"]);
      await gitInProject(repoRoot, ["config", "user.email", "fixture@example.test"]);
      await gitInProject(repoRoot, ["config", "user.name", "fixture"]);
      for (const name of [...KIT_FILES, "media-range.mjs"]) {
        await writeFile(path.join(projectRoot, name), await kitFileBytes(name));
      }
      await gitInProject(repoRoot, ["add", "website"]);
      await gitInProject(repoRoot, ["commit", "-qm", "nested upload kit"]);

      await expect(assertUploadKitHeadBytes(projectRoot, "validation/upload-kit")).resolves.toBeUndefined();

      for (const name of KIT_FILES) {
        await writeFile(path.join(repoRoot, name), await kitFileBytes(name));
      }
      await writeFile(path.join(projectRoot, "upload-settings.json"), "{}\n");
      await gitInProject(repoRoot, ["add", "-A"]);
      await gitInProject(repoRoot, ["commit", "-qm", "nested drift with correct root copies"]);
      await writeFile(path.join(projectRoot, "upload-settings.json"), await kitFileBytes("upload-settings.json"));

      await expect(assertUploadKitHeadBytes(projectRoot, "validation/upload-kit")).rejects.toMatchObject({
        code: "UPLOAD_KIT_MISMATCH",
        context: { file: "upload-settings.json", state: "head_differs" },
      });
    } finally {
      await rm(repoRoot, { recursive: true, force: true });
    }
  });

  test("prep records worker.uploads and copies the kit files byte-identical, then preserves the recorded bucket", async () => {
    const fixture = await createFixture("upload-prep-records");
    await writeFormsYaml(fixture, [uploadFormsEntry]);

    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect((config.worker as { uploads?: { bucket_name: string } }).uploads).toEqual({ bucket_name: "fixture-site-uploads" });
    for (const name of KIT_FILES) {
      expect(await readFile(path.join(fixture.projectRoot, name))).toEqual(await kitFileBytes(name));
    }

    const custom = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    (custom.worker as { uploads?: { bucket_name: string } }).uploads = { bucket_name: "custom-bucket-9" };
    await writeYaml(fixture.projectConfigPath, custom);

    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const rerun = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect((rerun.worker as { uploads?: { bucket_name: string } }).uploads).toEqual({ bucket_name: "custom-bucket-9" });
    expect(await readFile(fixture.projectConfigPath, "utf8")).toContain("custom-bucket-9");
  });

  for (const variant of ["field-removed", "forms-absent"] as const) {
    test(`prep halts UPLOAD_DECLARATION_MISSING before any write on a stale record (${variant})`, async () => {
      const fixture = await createFixture(`upload-stale-${variant}`);
      if (variant === "field-removed") {
        await writeFormsYaml(fixture, [plainFormsEntry]);
      }
      await seedDeployConfig(fixture, { uploads: { bucket_name: "fixture-site-uploads" } });
      const distRoot = path.join(fixture.root, "published-dist");
      await mkdir(distRoot, { recursive: true });
      await writeFile(path.join(distRoot, "_headers"), "/* fresh-headers\n");
      await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
      await writeFile(path.join(fixture.projectRoot, "public", "_headers"), "/* kept-headers\n");
      const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
      handoff.inputs.dist_root = repoRelativePath(distRoot);
      await writeJson(fixture.prepHandoffPath, handoff);
      const configBefore = await readFile(fixture.projectConfigPath, "utf8");

      const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
        () => { throw new Error("expected stale-record halt"); },
        (reason) => reason as DeployHalt,
      );

      expect(error).toBeInstanceOf(DeployHalt);
      expect(error.code).toBe("UPLOAD_DECLARATION_MISSING");
      expect(error.message).toContain("fixture-site-uploads");
      expect(error.message).toContain("removed");
      expect(error.message).toContain("missing or stale");
      expect(await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8")).toBe("/* kept-headers\n");
      expect(await readFile(fixture.projectConfigPath, "utf8")).toBe(configBefore);
      expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
      for (const name of KIT_FILES) {
        expect(existsSync(path.join(fixture.projectRoot, name))).toBe(false);
      }
      const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
      expect(deployError.error_code).toBe("UPLOAD_DECLARATION_MISSING");
    });
  }

  test("prep passes without worker.uploads after the stale record is cleared", async () => {
    const fixture = await createFixture("upload-record-cleared");
    await seedDeployConfig(fixture);
    await writeFormsYaml(fixture, [plainFormsEntry]);

    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect("uploads" in config.worker).toBe(false);
    expect(await readFile(fixture.projectConfigPath, "utf8"))
      .toBe(await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "test", "fixtures", "static-baseline", "deploy.yaml"), "utf8"));
    for (const name of KIT_FILES) {
      expect(existsSync(path.join(fixture.projectRoot, name))).toBe(false);
    }
  });

  test("prep repairs a drifted kit file to the framework original", async () => {
    const fixture = await createFixture("upload-prep-repair");
    await seedUploadedProject(fixture);
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), "// drifted\n");

    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    expect(await readFile(path.join(fixture.projectRoot, "upload-worker.mjs"))).toEqual(await kitFileBytes("upload-worker.mjs"));
  });

  test("bring_up halts UPLOAD_KIT_MISMATCH on a changed working kit file before the local deploy", async () => {
    const fixture = await createFixture("upload-bring-up-working-drift");
    await seedUploadedProject(fixture);
    await writeFile(path.join(fixture.projectRoot, "upload-settings.json"), "{}\n");
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({
      code: "UPLOAD_KIT_MISMATCH",
    });

    expect(spawnedCmds.every((cmd) => !cmd.includes("wrangler"))).toBe(true);
    expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
  });

  test("bring_up halts UPLOAD_KIT_MISMATCH naming an uncommitted kit file before its first deploy", async () => {
    const fixture = await createFixture("upload-bring-up-uncommitted");
    await seedUploadedProject(fixture);
    await gitInProject(fixture.projectRoot, ["init", "-q"]);
    await gitInProject(fixture.projectRoot, ["config", "user.email", "fixture@example.test"]);
    await gitInProject(fixture.projectRoot, ["config", "user.name", "fixture"]);
    await gitInProject(fixture.projectRoot, ["add", "-A"]);
    await gitInProject(fixture.projectRoot, ["reset", "-q", "upload-settings.json"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "site without kit"]);
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath)).then(
      () => { throw new Error("expected uncommitted kit halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error.code).toBe("UPLOAD_KIT_MISMATCH");
    expect(error.message).toContain("upload-settings.json");
    expect(spawnedCmds.every((cmd) => !cmd.includes("wrangler"))).toBe(true);
  });

  test("review_deploy halts UPLOAD_KIT_MISMATCH on a changed working kit file before any write", async () => {
    const fixture = await createFixture("upload-review-working-drift");
    await prepareUploadReviewFixture(fixture);
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), "// drifted\n");
    const events: string[] = [];

    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), successfulReviewDependencies(events))).rejects.toMatchObject({
      code: "UPLOAD_KIT_MISMATCH",
    });

    expect(events).toEqual([]);
    expect(existsSync(path.join(fixture.logsDir, "workers-review-deploy.json"))).toBe(false);
  });

  test("review_deploy commit list carries both kit files and halts on committed drift before the push", async () => {
    const fixture = await createFixture("upload-review-commit-list");
    await prepareUploadReviewFixture(fixture);
    await writeFile(path.join(fixture.projectRoot, "upload-settings.json"), "{}\n");
    await gitInProject(fixture.projectRoot, ["add", "upload-settings.json"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "drifted kit"]);
    await writeFile(path.join(fixture.projectRoot, "upload-settings.json"), await kitFileBytes("upload-settings.json"));
    const events: string[] = [];

    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), successfulReviewDependencies(events))).rejects.toMatchObject({
      code: "UPLOAD_KIT_MISMATCH",
    });

    const commitLine = events.find((event) => event.startsWith("commit:"));
    expect(commitLine).toBeDefined();
    const committedFiles = (commitLine ?? "").slice("commit:".length).split(",");
    expect(committedFiles).toContain("upload-worker.mjs");
    expect(committedFiles).toContain("upload-settings.json");
    expect(events).not.toContain("push");
  });

  test("go_live halts UPLOAD_KIT_MISMATCH on a changed working kit file before DNS mutation", async () => {
    const fixture = await createFixture("upload-go-live-working-drift");
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), "// drifted\n");
    const deletedRecordIds: string[] = [];
    const client = createRollbackClient([], deletedRecordIds, [], "active");

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      commitExactFiles: async () => "review-off-commit",
      pushProductionBranch: async () => { throw new Error("push reached"); },
      verifyRemoteProductionCommit: async () => true,
    })).rejects.toMatchObject({ code: "UPLOAD_KIT_MISMATCH" });

    expect(deletedRecordIds).toEqual([]);
  });

  test("review-off commit list carries both kit files and halts on committed drift before the push", async () => {
    const fixture = await createFixture("upload-review-off-commit-list");
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await initProjectGit(fixture);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds.production_trigger_uuid = "production-trigger-1";
    config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    await writeYaml(fixture.projectConfigPath, config);
    await gitInProject(fixture.projectRoot, ["add", "-A"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "site"]);
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), "// drifted\n");
    await gitInProject(fixture.projectRoot, ["add", "upload-worker.mjs"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "drifted kit"]);
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), await kitFileBytes("upload-worker.mjs"));
    const commitFiles: string[][] = [];
    const events: string[] = [];

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => ({
        ...createRollbackClient([], [], [], "active"),
        triggerBuild: async () => "review-off-build",
        buildStatus: async () => "success",
        buildCommit: async () => "review-off-commit",
      }),
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      commitExactFiles: async (input) => {
        commitFiles.push(input.files);
        events.push(`commit:${input.files.join(",")}`);
        return "review-off-commit";
      },
      pushProductionBranch: async () => {
        events.push("push");
        return true;
      },
      verifyRemoteProductionCommit: async () => true,
    })).rejects.toMatchObject({ code: "UPLOAD_KIT_MISMATCH" });

    expect(commitFiles).toHaveLength(1);
    expect(commitFiles[0]).toContain("upload-worker.mjs");
    expect(commitFiles[0]).toContain("upload-settings.json");
    expect(events).not.toContain("push");
  });

  test("join prep halts UPLOAD_KIT_MISMATCH on a changed working kit file for an upload hub", async () => {
    const fixture = await createFixture("upload-join-prep-working-drift");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    (config.worker as { uploads?: { bucket_name: string } }).uploads = { bucket_name: "fixture-site-uploads" };
    await writeYaml(fixture.projectConfigPath, config);
    for (const name of KIT_FILES) {
      await writeFile(path.join(fixture.projectRoot, name), await kitFileBytes(name));
    }
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), "// drifted\n");
    installJoinFetch();

    await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
      code: "UPLOAD_KIT_MISMATCH",
    });

    expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(false);
    const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(persisted.live_commit_sha).toBe("a".repeat(40));
  });

  test("join bring_up halts UPLOAD_KIT_MISMATCH on committed kit drift at its entry", async () => {
    const fixture = await createFixture("upload-join-bring-up-head-drift");
    const { candidateSha } = await materializeJoinRepo(fixture.projectRoot);
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    (config.worker as { uploads?: { bucket_name: string } }).uploads = { bucket_name: "fixture-site-uploads" };
    await writeYaml(fixture.projectConfigPath, config);
    for (const name of KIT_FILES) {
      await writeFile(path.join(fixture.projectRoot, name), await kitFileBytes(name));
    }
    await gitInProject(fixture.projectRoot, ["add", "-A"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "kit files"]);
    await writeFile(path.join(fixture.projectRoot, "upload-settings.json"), "{}\n");
    await gitInProject(fixture.projectRoot, ["add", "upload-settings.json"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "drifted kit"]);
    await writeFile(path.join(fixture.projectRoot, "upload-settings.json"), await kitFileBytes("upload-settings.json"));
    installJoinFetch({ branchHead: candidateSha });
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({
      code: "UPLOAD_KIT_MISMATCH",
    });

    expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
  });
});

describe("upload deploy config", () => {
  const uploadKitFiles = ["upload-worker.mjs", "upload-settings.json", "media-range.mjs"] as const;
  const uploadKitBytes = async (name: string): Promise<Buffer> =>
    readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "kit", name));
  const uploadFormsEntry = { provider: "formspark", form_id: "Up1a2b3c", form_key: "site/contact", name: "Lead capture", owner: "site", action: "https://submit-form.com/Up1a2b3c", source: "/", source_ref: "/.spec/shared/business/integrations/formspark.yaml", file_upload_field: "crtezi" };
  const uploadWorkerFields = {
    main: "upload-worker.mjs",
    run_worker_first: ["/_uploads", "/_uploads/*", ...EXPECTED_MEDIA_PATTERNS],
    r2_bucket_name: "fixture-site-uploads",
    r2_binding: "UPLOADS",
    ratelimit_bindings: ["UPLOAD_IP_LIMIT", "UPLOAD_SITE_LIMIT", "DOWNLOAD_IP_LIMIT"],
  };

  const writeUploadForms = async (fixture: Fixture): Promise<void> => {
    await writeYaml(path.join(fixture.root, ".spec", "workspaces", "website", "deliverables", "development", "forms", "forms.yaml"), {
      $schema: "forms-config-v1",
      generated: "2026-10-16",
      forms: [uploadFormsEntry],
    });
  };

  const seedUploadedProject = async (fixture: Fixture): Promise<void> => {
    await writeUploadForms(fixture);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
  };

  const readWranglerConfig = async (fixture: Fixture): Promise<Record<string, unknown>> =>
    JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as Record<string, unknown>;

  const installUploadProbeFetch = (
    requests: CloudflareRequest[],
    overrides: { postStatus?: number; postBody?: string; getStatus?: number; getHeaders?: Record<string, string> } = {},
    events?: string[],
  ): void => {
    globalThis.fetch = fixtureFetch(async (url: FetchInput, init?: FetchInit) => {
      const request = { method: init?.method ?? "GET", url: String(url), body: init?.body === undefined ? null : String(init.body) };
      requests.push(request);
      const parsed = new URL(request.url);
      if (parsed.pathname === "/_uploads" && request.method === "POST") {
        events?.push(`upload-post:${parsed.host}`);
        return new Response(overrides.postBody ?? JSON.stringify({ url: `${parsed.origin}/_uploads/2026-10-16/11111111-2222-4333-8444-555555555555.dxf` }), {
          status: overrides.postStatus ?? 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (parsed.pathname.startsWith("/_uploads/") && request.method === "GET") {
        events?.push(`upload-get:${parsed.host}`);
        return new Response("probe-bytes", {
          status: overrides.getStatus ?? 200,
          headers: overrides.getHeaders ?? {
            "content-disposition": 'attachment; filename="tamdoma-upload-probe.dxf"',
            "x-content-type-options": "nosniff",
            "x-robots-tag": "noindex",
            "cache-control": "private, no-store",
          },
        });
      }
      return new Response("unexpected fetch", { status: 500 });
    });
  };

  const seededUploadGoLiveClient = (
    events: string[],
    overrides: { occupied?: DnsRecord[]; reviewOff?: boolean } = {},
  ): CfRestClient => {
    const occupied = overrides.occupied ?? [];
    const deleted: string[] = [];
    const restored: DnsRecord[] = [];
    return {
      ...createRollbackClient(occupied, deleted, restored, "active"),
      triggerBuild: async () => {
        events.push("trigger-build");
        return "review-off-build";
      },
      buildStatus: async () => "success",
      buildCommit: async () => "review-off-commit",
      deleteDnsRecord: async (_zoneId: string, recordId: string) => {
        events.push(`dns-delete:${recordId}`);
        deleted.push(recordId);
        return recordId;
      },
      attachCustomDomain: async (_config: ProjectDeployConfig, hostname: string) => {
        events.push(`attach:${hostname}`);
        return "active";
      },
    };
  };

  test("prep emits the upload render for a recorded worker.uploads", async () => {
    const fixture = await createFixture("upload-prep-render");
    await seedUploadedProject(fixture);

    const wranglerConfig = await readWranglerConfig(fixture);
    expect(wranglerConfig.main).toBe(uploadWorkerFields.main);
    expect(wranglerConfig.assets).toEqual({ directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: uploadWorkerFields.run_worker_first });
    expect(wranglerConfig.r2_buckets).toEqual([{ binding: uploadWorkerFields.r2_binding, bucket_name: uploadWorkerFields.r2_bucket_name }]);
    expect((wranglerConfig.ratelimits as Array<{ name: string }>).map((entry) => entry.name)).toEqual(uploadWorkerFields.ratelimit_bindings);
  });

  test("review render of an upload site is byte-identical to a plain site's", async () => {
    const fixture = await createFixture("upload-review-render-plain");
    await seedUploadedProject(fixture);
    const uploadConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    uploadConfig.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    const plainConfig: ProjectDeployConfig = {
      ...uploadConfig,
      worker: { ...uploadConfig.worker, uploads: undefined },
    };

    const uploadRender = wranglerReviewConfigFromProject(uploadConfig);
    const plainRender = wranglerReviewConfigFromProject(plainConfig);

    expect(JSON.stringify(uploadRender)).toBe(JSON.stringify(plainRender));
    expect(uploadRender.main).toBe("lens-review-worker.mjs");
    expect("r2_buckets" in uploadRender).toBe(false);
    expect("ratelimits" in uploadRender).toBe(false);
    expect(uploadRender.assets.run_worker_first).toBe(true);
  });

  test("plain review render preserves the base revision bytes", async (): Promise<void> => {
    const fixture: Fixture = await createFixture("plain-review-render-base");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const baseRender: WranglerReviewConfigCandidate = {
      name: "fixture-site",
      compatibility_date: "2026-06-11",
      assets: { directory: "./dist", not_found_handling: "404-page", binding: "ASSETS", run_worker_first: true },
      main: "lens-review-worker.mjs",
    };

    expect(JSON.stringify(wranglerReviewConfigFromProject({
      ...config,
      review: { mode: "on", wrapper_path: "lens-review-worker.mjs" },
    }), null, 2)).toBe(JSON.stringify(baseRender, null, 2));
  });

  test("go-live committed wrangler.jsonc carries upload fields beside routes", async () => {
    const fixture = await createFixture("upload-go-live-render");
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await installWranglerReplayStub();
    const requests: CloudflareRequest[] = [];
    installUploadProbeFetch(requests);
    const events: string[] = [];

    const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => seededUploadGoLiveClient(events),
      fetchServedCsp: servedCspFetch(),
    });

    const wranglerConfig = await readWranglerConfig(fixture);
    expect(wranglerConfig.main).toBe(uploadWorkerFields.main);
    expect((wranglerConfig.assets as { run_worker_first?: unknown }).run_worker_first).toEqual(uploadWorkerFields.run_worker_first);
    expect(wranglerConfig.r2_buckets).toEqual([{ binding: uploadWorkerFields.r2_binding, bucket_name: uploadWorkerFields.r2_bucket_name }]);
    expect(wranglerConfig.routes).toEqual([
      { pattern: "www.example.test", custom_domain: true },
      { pattern: "example.test", custom_domain: true },
    ]);
    expect(wranglerConfig.workers_dev).toBe(false);
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("review-off of an upload site writes upload fields and emits the upload static_config_proof", async () => {
    const fixture = await createFixture("upload-review-off-proof");
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await installUploadBringUpStubs([], []);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds.production_trigger_uuid = "production-trigger-1";
    config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    await writeYaml(fixture.projectConfigPath, config);
    const requests: CloudflareRequest[] = [];
    installUploadProbeFetch(requests);
    const events: string[] = [];

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => seededUploadGoLiveClient(events),
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      commitExactFiles: async () => "review-off-commit",
      pushProductionBranch: async () => true,
      verifyRemoteProductionCommit: async () => true,
      probeReviewWidget: successfulReviewOffProbe,
      fetchServedCsp: servedCspFetch(),
      checkMediaRange: async () => ({ status: "none", commit_sha: "review-off-commit" }),
    })).resolves.toMatchObject({ deploy_action: "go_live" });

    const wranglerConfig = await readWranglerConfig(fixture);
    expect(wranglerConfig.main).toBe(uploadWorkerFields.main);
    expect((wranglerConfig.assets as { run_worker_first?: unknown }).run_worker_first).toEqual(uploadWorkerFields.run_worker_first);
    expect(wranglerConfig.r2_buckets).toEqual([{ binding: uploadWorkerFields.r2_binding, bucket_name: uploadWorkerFields.r2_bucket_name }]);
    const proof = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-review-off.json"), "utf8")) as { static_config_proof: Record<string, unknown> };
    expect(proof.static_config_proof).toEqual({
      main: uploadWorkerFields.main,
      run_worker_first: uploadWorkerFields.run_worker_first,
      r2_binding: uploadWorkerFields.r2_binding,
      ratelimit_bindings: uploadWorkerFields.ratelimit_bindings,
    });
    expect(validateWithSchema(deployLogSchema, proof)).toBe(true);
  });

  const uploadReviewOffCandidate = (): Record<string, unknown> => ({
    name: "fixture-site",
    compatibility_date: "2026-06-11",
    main: uploadWorkerFields.main,
    assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: uploadWorkerFields.run_worker_first },
    r2_buckets: [{ binding: uploadWorkerFields.r2_binding, bucket_name: uploadWorkerFields.r2_bucket_name }],
    ratelimits: uploadWorkerFields.ratelimit_bindings.map((name) => ({ name, namespace_id: "x", simple: { limit: 10, period: 60 } })),
  });

  const assertStaticUploadReviewOffConfig = (
    deployCore as unknown as { assertStaticUploadReviewOffConfig?: (candidate: Record<string, unknown>) => void }
  ).assertStaticUploadReviewOffConfig ?? ((candidate: Record<string, unknown>) => {
    void candidate;
    throw new Error("assertStaticUploadReviewOffConfig is not implemented");
  });

  test("assertStaticUploadReviewOffConfig halts REVIEW_MODE_ACTIVE when an upload field is missing", async () => {
    const valid = uploadReviewOffCandidate();
    expect(() => assertStaticUploadReviewOffConfig(valid)).not.toThrow();
    const variants: Record<string, Record<string, unknown>> = {
      main: { ...valid, main: undefined },
      binding: { ...valid, assets: { ...(valid.assets as object), binding: undefined } },
      run_worker_first: { ...valid, assets: { ...(valid.assets as object), run_worker_first: undefined } },
      r2_buckets: { ...valid, r2_buckets: [] },
      ratelimits: { ...valid, ratelimits: [] },
      foreign_main: { ...valid, main: "media-worker.mjs" },
      media_only_patterns: { ...valid, assets: { ...(valid.assets as object), run_worker_first: [...EXPECTED_MEDIA_PATTERNS] } },
      added_path: { ...valid, assets: { ...(valid.assets as object), run_worker_first: [...(valid.assets as { run_worker_first: string[] }).run_worker_first, "/video/*"] } },
    };
    for (const [field, candidate] of Object.entries(variants)) {
      expect(
        () => assertStaticUploadReviewOffConfig(candidate),
        `missing ${field}`,
      ).toThrow(expect.objectContaining({ code: "REVIEW_MODE_ACTIVE" }));
    }
  });

  test("bring_up creates the upload bucket and lifecycle rule before the first deploy", async () => {
    const fixture = await createFixture("upload-bring-up-bucket");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const spawnedCmds: string[][] = [];
    await installUploadBringUpStubs(spawnedCmds, ["empty", "configured"]);
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const bucketCreate = spawnedCmds.findIndex((cmd) => cmd.includes("r2") && cmd.includes("create"));
    const lifecycleAdd = spawnedCmds.findIndex((cmd) => cmd.includes("lifecycle") && cmd.includes("add"));
    const deploy = spawnedCmds.findIndex((cmd) => cmd.includes("deploy"));
    expect(bucketCreate).toBeGreaterThanOrEqual(0);
    expect(lifecycleAdd).toBeGreaterThanOrEqual(0);
    expect(deploy).toBeGreaterThanOrEqual(0);
    expect(bucketCreate).toBeLessThan(deploy);
    expect(lifecycleAdd).toBeLessThan(deploy);
    const addArgs = spawnedCmds[lifecycleAdd];
    expect(addArgs.join(" ")).toContain("expire-30d");
    expect(addArgs.join(" ")).toContain("--expire-days 30");
    expect(addArgs.join(" ")).toContain("--force");
  });

  test("bring_up adds the expiry rule exactly once on the recorded lists, whose default multipart rule never counts", async () => {
    const fixture = await createFixture("upload-bring-up-recorded-lifecycle");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const spawnedCmds: string[][] = [];
    await installUploadBringUpStubs(spawnedCmds, ["empty", "configured"]);
    const remote = await bareRemoteFor(fixture);

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const lifecycleCalls = spawnedCmds.filter((cmd) => cmd.includes("lifecycle"));
    expect(lifecycleCalls.map((cmd) => cmd.slice(1).join(" "))).toEqual([
      "r2 bucket lifecycle list fixture-site-uploads",
      "r2 bucket lifecycle add fixture-site-uploads expire-30d --expire-days 30 --force",
      "r2 bucket lifecycle list fixture-site-uploads",
    ]);
    const firstList = evidence.wrangler_invocations?.find((invocation) => invocation.args.slice(0, 4).join(" ") === "r2 bucket lifecycle list");
    expect(firstList?.stdout).toContain("Default Multipart Abort Rule");
    expect(firstList?.stdout).toContain("wrangler 4.143.1");
  });

  test("bring_up skips create and add when the bucket and rule already exist", async () => {
    const fixture = await createFixture("upload-bring-up-existing");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const spawnedCmds: string[][] = [];
    await installUploadBringUpStubs(spawnedCmds, ["configured"], ["fixture-site-uploads"]);
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    expect(spawnedCmds.some((cmd) => cmd.includes("deploy"))).toBe(true);
    expect(spawnedCmds.filter((cmd) => cmd.includes("r2") && cmd.includes("create"))).toHaveLength(0);
    expect(spawnedCmds.filter((cmd) => cmd.includes("lifecycle") && cmd.includes("add"))).toHaveLength(0);
  });

  test("bring_up halts UPLOAD_BUCKET_SETUP_FAILED when the re-list still lacks the rule", async () => {
    const fixture = await createFixture("upload-bring-up-rule-missing");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const spawnedCmds: string[][] = [];
    await installUploadBringUpStubs(spawnedCmds, ["empty", "empty"]);
    const remote = await bareRemoteFor(fixture);

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote))).rejects.toMatchObject({
      code: "UPLOAD_BUCKET_SETUP_FAILED",
    });

    expect(spawnedCmds.some((cmd) => cmd.includes("deploy"))).toBe(false);
  });

  test("dry-run bring_up records the bucket and lifecycle invocations and does not halt", async () => {
    const fixture = await createFixture("upload-bring-up-dry-run");
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

    expect(evidence.dry_run).toBe(true);
    const invocations = evidence.wrangler_invocations.map((invocation) => invocation.args.join(" "));
    expect(invocations.some((args) => args.includes("r2 bucket create"))).toBe(true);
    expect(invocations.some((args) => args.includes("r2 bucket lifecycle add") && args.includes("expire-30d"))).toBe(true);
  });

  for (const reviewState of ["never", "off"] as const) {
    test(`go_live runs the upload probe before the first DNS mutation and probes production after attach (review ${reviewState})`, async () => {
      const fixture = await createFixture(`upload-go-live-probe-${reviewState}`);
      await seedUploadedProject(fixture);
      await commitFixtureProject(fixture, "upload site");
      await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
      if (reviewState === "off") {
        const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
        config.review = {
          mode: "off",
          wrapper_path: "lens-review-worker.mjs",
          build_evidence_path: path.join(fixture.logsDir, "workers-review-off.json"),
          probe_evidence_path: path.join(fixture.logsDir, "workers-review-off.json"),
        };
        await writeYaml(fixture.projectConfigPath, config);
      }
      const requests: CloudflareRequest[] = [];
      const events: string[] = [];
      installUploadProbeFetch(requests, {}, events);
      const occupied: DnsRecord = { id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 };

      const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => seededUploadGoLiveClient(events, { occupied: [occupied] }),
        fetchServedCsp: servedCspFetch(),
      });

      expect(events.indexOf("upload-post:fixture-site.tamdoma.workers.dev")).toBeGreaterThanOrEqual(0);
      expect(events.indexOf("upload-get:fixture-site.tamdoma.workers.dev")).toBeGreaterThan(events.indexOf("upload-post:fixture-site.tamdoma.workers.dev"));
      expect(events.indexOf("dns-delete:old-a")).toBeGreaterThan(events.indexOf("upload-get:fixture-site.tamdoma.workers.dev"));
      expect(events.indexOf("attach:www.example.test")).toBeGreaterThan(events.indexOf("dns-delete:old-a"));
      expect(events.indexOf("upload-post:www.example.test")).toBeGreaterThan(events.indexOf("attach:example.test"));
      expect(events.indexOf("upload-get:www.example.test")).toBeGreaterThan(events.indexOf("upload-post:www.example.test"));
      const workersDevPost = requests.find((request) => request.url === "https://fixture-site.tamdoma.workers.dev/_uploads");
      expect(workersDevPost?.body).not.toBeNull();
      expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
    });
  }

  test("go_live runs the upload probe after the review-off build and widget probe when review was on", async () => {
    const fixture = await createFixture("upload-go-live-probe-review-on");
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds.production_trigger_uuid = "production-trigger-1";
    config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    await writeYaml(fixture.projectConfigPath, config);
    const requests: CloudflareRequest[] = [];
    const events: string[] = [];
    installUploadProbeFetch(requests, {}, events);
    const occupied: DnsRecord = { id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 };

    await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => seededUploadGoLiveClient(events, { occupied: [occupied] }),
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      commitExactFiles: async () => "review-off-commit",
      pushProductionBranch: async () => true,
      verifyRemoteProductionCommit: async () => true,
      probeReviewWidget: async () => {
        events.push("widget-probe");
        return await successfulReviewOffProbe();
      },
      checkMediaRange: async () => ({ status: "none", commit_sha: "review-off-commit" }),
      fetchServedCsp: servedCspFetch(),
    });

    expect(events.indexOf("trigger-build")).toBeGreaterThanOrEqual(0);
    expect(events.indexOf("widget-probe")).toBeGreaterThan(events.indexOf("trigger-build"));
    expect(events.indexOf("upload-post:fixture-site.tamdoma.workers.dev")).toBeGreaterThan(events.indexOf("widget-probe"));
    expect(events.indexOf("dns-delete:old-a")).toBeGreaterThan(events.indexOf("upload-get:fixture-site.tamdoma.workers.dev"));
    expect(events.indexOf("upload-post:www.example.test")).toBeGreaterThan(events.indexOf("dns-delete:old-a"));
  });

  test.each(["POST", "GET"] as const)("go_live upload probe times out a stalled %s before DNS mutation", async (stalledMethod: "POST" | "GET"): Promise<void> => {
    const fixture: Fixture = await createFixture(`upload-go-live-probe-timeout-${stalledMethod}`);
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
    const events: string[] = [];
    const stalledSignals: AbortSignal[] = [];
    const timeout: typeof AbortSignal.timeout = AbortSignal.timeout;
    const timeoutSpy: ReturnType<typeof spyOn<typeof AbortSignal, "timeout">> = spyOn(AbortSignal, "timeout").mockImplementation((): AbortSignal => timeout(5));
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit): Promise<Response> => {
      const url: URL = new URL(String(input));
      const method: string = init?.method ?? "GET";
      if (method !== stalledMethod) {
        return Response.json({ url: `${url.origin}/_uploads/2026-10-16/11111111-2222-4333-8444-555555555555.dxf` });
      }
      const signal: AbortSignal | null | undefined = init?.signal;
      if (signal === undefined || signal === null) throw new Error("stalled probe has no abort signal");
      stalledSignals.push(signal);
      signal.throwIfAborted();
      return await new Promise<Response>((_resolve, reject): void => {
        signal.addEventListener("abort", (): void => reject(signal.reason), { once: true });
      });
    });

    try {
      await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: (): CfRestClient => seededUploadGoLiveClient(events),
        fetchServedCsp: servedCspFetch(),
      })).rejects.toMatchObject({ code: "UPLOAD_PROBE_FAILED" });
      expect(stalledSignals).toHaveLength(1);
      expect(stalledSignals[0].aborted).toBe(true);
      expect(stalledSignals[0].reason.name).toBe("TimeoutError");
      expect(timeoutSpy).toHaveBeenCalledWith(30000);
      expect(events.filter((event: string): boolean => event.startsWith("dns-delete") || event.startsWith("attach"))).toHaveLength(0);
    } finally {
      timeoutSpy.mockRestore();
    }
  });

  test("go_live halts UPLOAD_PROBE_FAILED on a failed upload POST without touching DNS", async () => {
    const fixture = await createFixture("upload-go-live-probe-post-fail");
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
    const requests: CloudflareRequest[] = [];
    installUploadProbeFetch(requests, { postStatus: 500, postBody: "server error" });
    const events: string[] = [];

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => seededUploadGoLiveClient(events),
      fetchServedCsp: servedCspFetch(),
    })).rejects.toMatchObject({ code: "UPLOAD_PROBE_FAILED" });

    expect(events.filter((event) => event.startsWith("dns-delete") || event.startsWith("attach"))).toHaveLength(0);
  });

  test("go_live halts UPLOAD_PROBE_FAILED on a download reply without the required headers", async () => {
    const fixture = await createFixture("upload-go-live-probe-get-fail");
    await seedUploadedProject(fixture);
    await commitFixtureProject(fixture, "upload site");
    await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
    const requests: CloudflareRequest[] = [];
    installUploadProbeFetch(requests, { getHeaders: { "content-type": "application/octet-stream" } });
    const events: string[] = [];

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => seededUploadGoLiveClient(events),
      fetchServedCsp: servedCspFetch(),
    })).rejects.toMatchObject({ code: "UPLOAD_PROBE_FAILED" });

    expect(events.filter((event) => event.startsWith("dns-delete") || event.startsWith("attach"))).toHaveLength(0);
  });

  test("join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields", { timeout: 30000 }, async () => {
    const fixture = await createFixture("upload-join-keeps-wrangler");
    const { liveSha } = await materializeJoinRepo(fixture.projectRoot);
    await writeJoinFixture(fixture, { live_commit_sha: liveSha });
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    (config.worker as { uploads?: { bucket_name: string } }).uploads = { bucket_name: "fixture-site-uploads" };
    await writeYaml(fixture.projectConfigPath, config);
    for (const name of uploadKitFiles) {
      await writeFile(path.join(fixture.projectRoot, name), await uploadKitBytes(name));
    }
    await writeFile(path.join(fixture.projectRoot, "wrangler.jsonc"), `${JSON.stringify({
      name: "fixture-site",
      compatibility_date: "2026-06-11",
      main: uploadWorkerFields.main,
      assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: uploadWorkerFields.run_worker_first },
      r2_buckets: [{ binding: uploadWorkerFields.r2_binding, bucket_name: uploadWorkerFields.r2_bucket_name }],
      ratelimits: [
        { name: "UPLOAD_IP_LIMIT", namespace_id: "911101", simple: { limit: 10, period: 60 } },
        { name: "UPLOAD_SITE_LIMIT", namespace_id: "911102", simple: { limit: 30, period: 60 } },
        { name: "DOWNLOAD_IP_LIMIT", namespace_id: "911103", simple: { limit: 120, period: 60 } },
      ],
      routes: [
        { pattern: "www.example.test", custom_domain: true },
        { pattern: "example.test", custom_domain: true },
      ],
      workers_dev: false,
    }, null, 2)}\n`);
    await gitInProject(fixture.projectRoot, ["add", "-A"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "upload wrangler"]);
    const candidateSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    installJoinFetch({ branchHead: candidateSha, deployments: [{ id: "dep-join-1", created_on: "2999-01-01T00:00:00.000Z" }] });
    Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;

    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await writeJson(path.join(fixture.logsDir, "workers-prep.json"), {
      candidate_sha: candidateSha,
      prep_at: "2026-10-01T09:00:00.000Z",
      emitted_optional_routes: [],
    });
    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

    const wranglerConfig = await readWranglerConfig(fixture);
    expect(wranglerConfig.main).toBe(uploadWorkerFields.main);
    expect((wranglerConfig.assets as { run_worker_first?: unknown }).run_worker_first).toEqual(uploadWorkerFields.run_worker_first);
    expect(wranglerConfig.r2_buckets).toEqual([{ binding: uploadWorkerFields.r2_binding, bucket_name: uploadWorkerFields.r2_bucket_name }]);
    expect((wranglerConfig.ratelimits as Array<{ name: string }>).map((entry) => entry.name)).toEqual(uploadWorkerFields.ratelimit_bindings);
  });
});

const prepareUploadReviewFixture = async (fixture: Fixture): Promise<void> => {
  const formsPath = path.join(fixture.root, ".spec", "workspaces", "website", "deliverables", "development", "forms", "forms.yaml");
  await writeYaml(formsPath, {
    $schema: "forms-config-v1",
    generated: "2026-10-16",
    forms: [{ provider: "formspark", form_id: "Up1a2b3c", form_key: "site/contact", name: "Lead capture", owner: "site", action: "https://submit-form.com/Up1a2b3c", source: "/", source_ref: "/.spec/shared/business/integrations/formspark.yaml", file_upload_field: "crtezi" }],
  });
  await prepareReviewDeployFixture(fixture);
};

const initProjectGit = async (fixture: Fixture): Promise<void> => {
  await gitInProject(fixture.projectRoot, ["init", "-q"]);
  await gitInProject(fixture.projectRoot, ["config", "user.email", "fixture@example.test"]);
  await gitInProject(fixture.projectRoot, ["config", "user.name", "fixture"]);
};

describe("upload scope guards", () => {
  test("upload scope: emdash prep with an upload declaration halts UPLOAD_SCOPE_UNSUPPORTED before any write", async () => {
    const fixture = await createFixture("scope-emdash-declared");
    await writeEmdashPrepHandoff(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    const distRoot = path.join(fixture.root, "published-dist");
    await mkdir(distRoot, { recursive: true });
    await writeFile(path.join(distRoot, "_headers"), "/* fresh-headers\n");
    await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
    await writeFile(path.join(fixture.projectRoot, "public", "_headers"), "/* kept-headers\n");
    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
    handoff.inputs.dist_root = repoRelativePath(distRoot);
    await writeJson(fixture.prepHandoffPath, handoff);

    const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
      () => { throw new Error("expected upload scope halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("UPLOAD_SCOPE_UNSUPPORTED");
    expect(error.context.mode).toBe("emdash");
    expect(error.message).toContain("emdash prep");
    expect(error.message).toContain("locally");
    expect(await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8")).toBe("/* kept-headers\n");
    expect(existsSync(fixture.projectConfigPath)).toBe(false);
    expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
    const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string; context?: Record<string, unknown> };
    expect(deployError.error_code).toBe("UPLOAD_SCOPE_UNSUPPORTED");
    expect(deployError.context?.mode).toBe("emdash");
  });

  test("upload scope: emdash prep with a recorded bucket halts UPLOAD_SCOPE_UNSUPPORTED before the stale-record halt", async () => {
    const fixture = await createFixture("scope-emdash-recorded");
    await writeEmdashPrepHandoff(fixture);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await seedDeployConfig(fixture, { uploads: { bucket_name: "fixture-site-uploads" } });
    const distRoot = path.join(fixture.root, "published-dist");
    await mkdir(distRoot, { recursive: true });
    await writeFile(path.join(distRoot, "_headers"), "/* fresh-headers\n");
    await mkdir(path.join(fixture.projectRoot, "public"), { recursive: true });
    await writeFile(path.join(fixture.projectRoot, "public", "_headers"), "/* kept-headers\n");
    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { dist_root?: string } };
    handoff.inputs.dist_root = repoRelativePath(distRoot);
    await writeJson(fixture.prepHandoffPath, handoff);
    const configBefore = await readFile(fixture.projectConfigPath, "utf8");

    const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
      () => { throw new Error("expected upload scope halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("UPLOAD_SCOPE_UNSUPPORTED");
    expect(error.context.mode).toBe("emdash");
    expect(error.context.bucket_name).toBe("fixture-site-uploads");
    expect(error.message).toContain("emdash prep");
    expect(await readFile(fixture.projectConfigPath, "utf8")).toBe(configBefore);
    expect(await readFile(path.join(fixture.projectRoot, "public", "_headers"), "utf8")).toBe("/* kept-headers\n");
    expect(existsSync(path.join(fixture.projectRoot, "wrangler.jsonc"))).toBe(false);
    const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
    expect(deployError.error_code).toBe("UPLOAD_SCOPE_UNSUPPORTED");
  });

  test("upload scope: join prep halts UPLOAD_SCOPE_UNSUPPORTED naming the offer when its forms declare uploads", async () => {
    const fixture = await createFixture("scope-join-declared");
    await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    (config.worker as { uploads?: { bucket_name: string } }).uploads = { bucket_name: "fixture-site-uploads" };
    await writeYaml(fixture.projectConfigPath, config);
    await writeFile(path.join(fixture.projectRoot, "upload-worker.mjs"), "// drifted\n");
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    installJoinFetch();

    const error = await runPrep(repoRelativePath(fixture.prepHandoffPath)).then(
      () => { throw new Error("expected upload scope halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect(error.code).toBe("UPLOAD_SCOPE_UNSUPPORTED");
    expect(error.context.mode).toBe("join");
    expect(error.context.offer_slug).toBe("offer-b");
    expect(error.context.bucket_name).toBe("fixture-site-uploads");
    const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(persisted.live_commit_sha).toBe("a".repeat(40));
    expect(existsSync(path.join(fixture.logsDir, "unchanged-output.json"))).toBe(false);
    expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(false);
  });

  test("upload scope: static create with an upload declaration and offer_slug but no recorded hub succeeds", async () => {
    const fixture = await createFixture("scope-create-declared");
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: Record<string, unknown> };
    handoff.inputs.offer_slug = "offer-b";
    await writeJson(fixture.prepHandoffPath, handoff);

    const evidence = await runPrep(repoRelativePath(fixture.prepHandoffPath));

    expect(evidence.deploy_action).toBe("prep");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect((config.worker as { uploads?: { bucket_name: string } }).uploads).toEqual({ bucket_name: "fixture-site-uploads" });
    expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(true);
    for (const name of ["upload-worker.mjs", "upload-settings.json"]) {
      expect(existsSync(path.join(fixture.projectRoot, name))).toBe(true);
    }
  });
});

describe("bring-up source proof", () => {
  const nonDryBringUpHandoff = async (fixture: Fixture): Promise<void> => {
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
  };

  const spawnedGit = (spawnedCmds: string[][], verb: string): string[][] =>
    spawnedCmds.filter((cmd) => cmd.includes("git") && cmd.includes(verb));

  test("bring_up pushes and proves the source commit before any Cloudflare call", async () => {
    const fixture = await createFixture("source-proof-order");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    const remote = await bareRemoteFor(fixture);
    await gitInProject(fixture.projectRoot, ["push", "-q", remote, "HEAD:main"]);
    await writeFile(path.join(fixture.projectRoot, "ahead.txt"), "ahead of remote\n");
    await gitInProject(fixture.projectRoot, ["add", "-A"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "source ahead of remote"]);
    await nonDryBringUpHandoff(fixture);
    const spawnedCmds: string[][] = [];
    const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub(spawnedCmds);
    let requestsAtVerify = -1;

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      ...bringUpRemoteDeps(remote),
      verifyRemoteProductionCommit: async (input) => {
        requestsAtVerify = requests.length;
        return await verifyRemoteProductionCommit(input);
      },
    });

    const headSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    const remoteTip = await gitInProject(remote, ["rev-parse", "refs/heads/main"]);
    expect(remoteTip).toBe(headSha);
    expect(requestsAtVerify).toBe(0);
    const verifyIndex = spawnedCmds.findIndex((cmd) => cmd.includes("git") && cmd.includes("ls-remote"));
    expect(verifyIndex).toBeGreaterThanOrEqual(0);
    expect(spawnedGit(spawnedCmds, "push")).toHaveLength(1);
    const earlySurface = spawnedCmds.slice(0, verifyIndex).filter((cmd) => !cmd.includes("git") && !cmd.includes("--version"));
    expect(earlySurface).toEqual([]);
    expect(evidence.commit_sha).toBe(headSha);
    expect(evidence.remote_commit_verified).toBe(true);
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("bring_up pins its build to the proven source commit and records it even when HEAD moves during the build", async () => {
    const fixture = await createFixture("source-proof-pinned-build");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    const remote = await bareRemoteFor(fixture);
    await nonDryBringUpHandoff(fixture);
    const requests = await installLiveBringUpStubs(
      () => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }),
      undefined,
      [],
      {
        onFirstBuildGet: async () => {
          await writeFile(path.join(fixture.projectRoot, "late.txt"), "late commit while the build runs\n");
          await gitInProject(fixture.projectRoot, ["add", "-A"]);
          await gitInProject(fixture.projectRoot, ["commit", "-qm", "late local commit"]);
        },
      },
    );
    await installUploadSpawnStub();

    const sha1 = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const buildPosts = requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers/production-trigger-1/builds"));
    expect(buildPosts).toHaveLength(1);
    expect(JSON.parse(buildPosts[0]!.body as string)).toEqual({ branch: "main", commit_hash: sha1 });
    const sha2 = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    expect(sha2).not.toBe(sha1);
    const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(persisted.live_commit_sha).toBe(sha1);
  });

  for (const recorded of ["0000000000000000000000000000000000000000", ""] as const) {
    test(`bring_up halts BUILD_COMMIT_MISMATCH when the build record carries ${recorded === "" ? "no" : "a different"} commit`, async () => {
      const fixture = await createFixture(`source-proof-mismatch-${recorded === "" ? "empty" : "different"}`);
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await commitFixtureProject(fixture, "site");
      const remote = await bareRemoteFor(fixture);
      await nonDryBringUpHandoff(fixture);
      await installLiveBringUpStubs(
        () => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }),
        undefined,
        [],
        { recordedCommit: recorded },
      );
      await installUploadSpawnStub();

      const sha1 = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
      const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)).then(
        () => { throw new Error("expected BUILD_COMMIT_MISMATCH"); },
        (reason) => reason as DeployHalt,
      );

      expect(error.code).toBe("BUILD_COMMIT_MISMATCH");
      expect(error.context).toMatchObject({ build_uuid: "build-1", expected: sha1, recorded });
      const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8")) as { error_code: string };
      expect(deployError.error_code).toBe("BUILD_COMMIT_MISMATCH");
      expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
      const persisted = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      expect(persisted.live_commit_sha).toBeUndefined();
      expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
    });
  }

  test("bring_up pushes and proves the source commit before the upload bucket setup", async () => {
    const fixture = await createFixture("source-proof-uploads");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "upload site");
    const remote = await bareRemoteFor(fixture);
    await gitInProject(fixture.projectRoot, ["push", "-q", remote, "HEAD:main"]);
    await writeFile(path.join(fixture.projectRoot, "ahead.txt"), "ahead of remote\n");
    await gitInProject(fixture.projectRoot, ["add", "-A"]);
    await gitInProject(fixture.projectRoot, ["commit", "-qm", "source ahead of remote"]);
    await nonDryBringUpHandoff(fixture);
    const spawnedCmds: string[][] = [];
    const requests = await installUploadBringUpStubs(spawnedCmds, ["configured"], ["fixture-site-uploads"]);
    let requestsAtVerify = -1;

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      ...bringUpRemoteDeps(remote),
      verifyRemoteProductionCommit: async (input) => {
        requestsAtVerify = requests.length;
        return await verifyRemoteProductionCommit(input);
      },
    });

    const pushIndex = spawnedCmds.findIndex((cmd) => cmd.includes("git") && cmd.includes("push"));
    const deployIndex = spawnedCmds.findIndex((cmd) => cmd.includes("deploy") && !cmd.includes("git"));
    expect(pushIndex).toBeGreaterThanOrEqual(0);
    expect(deployIndex).toBeGreaterThan(pushIndex);
    expect(requestsAtVerify).toBe(0);
    const headSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    expect(await gitInProject(remote, ["rev-parse", "refs/heads/main"])).toBe(headSha);
  });

  test("bring_up halts GITHUB_PUSH_FAILED on a diverged remote without touching Cloudflare", async () => {
    const fixture = await createFixture("source-proof-diverged");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    await nonDryBringUpHandoff(fixture);
    const spawnedCmds: string[][] = [];
    const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub(spawnedCmds);
    const remote = await bareRemoteFor(fixture);
    const racing = path.join(fixture.root, "racing");
    await gitInProject(fixture.root, ["clone", "-q", remote, racing]);
    await gitInProject(racing, ["config", "user.email", "fixture@example.test"]);
    await gitInProject(racing, ["config", "user.name", "fixture"]);
    await writeFile(path.join(racing, "racing.txt"), "racing\n");
    await gitInProject(racing, ["add", "-A"]);
    await gitInProject(racing, ["commit", "-qm", "racing commit"]);
    await gitInProject(racing, ["push", "-q", "origin", "HEAD:main"]);
    const remoteTip = await gitInProject(remote, ["rev-parse", "refs/heads/main"]);

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)).then(
      () => { throw new Error("expected diverged push halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error.code).toBe("GITHUB_PUSH_FAILED");
    expect(await gitInProject(remote, ["rev-parse", "refs/heads/main"])).toBe(remoteTip);
    expect(requests).toHaveLength(0);
    expect(spawnedGit(spawnedCmds, "push")).toHaveLength(0);
  });

  test("bring_up halts REMOTE_COMMIT_MISMATCH with neutral wording when the remote tip moves after push", async () => {
    const fixture = await createFixture("source-proof-mismatch");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    await nonDryBringUpHandoff(fixture);
    const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      ...bringUpRemoteDeps(remote),
      pushProductionBranch: async (input) => {
        const pushed = await pushProductionBranch(input);
        await gitInProject(fixture.projectRoot, ["commit", "--allow-empty", "-qm", "racing local commit"]);
        await gitInProject(fixture.projectRoot, ["push", "-q", remote, "HEAD:main"]);
        return pushed;
      },
    }).then(
      () => { throw new Error("expected remote mismatch halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error.code).toBe("REMOTE_COMMIT_MISMATCH");
    expect(error.message).not.toContain("review commit");
    expect(requests).toHaveLength(0);
  });

  test("bring_up halts SOURCE_COMMIT_FAILED on a dirty or missing source tree before any push", async () => {
    for (const variant of ["tracked-edit", "untracked"] as const) {
      const fixture = await createFixture(`source-proof-dirty-${variant}`);
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await commitFixtureProject(fixture, "site");
      if (variant === "tracked-edit") {
        await writeFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "// edited\n");
      } else {
        await writeFile(path.join(fixture.projectRoot, "scratch-note.txt"), "untracked\n");
      }
      await nonDryBringUpHandoff(fixture);
      const spawnedCmds: string[][] = [];
      const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
      await installUploadSpawnStub(spawnedCmds);
      const remote = await bareRemoteFor(fixture);

      const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)).then(
        () => { throw new Error("expected dirty source halt"); },
        (reason) => reason as DeployHalt,
      );

      expect(error.code).toBe("SOURCE_COMMIT_FAILED");
      expect(error.context).toMatchObject({ reason: "dirty_source" });
      expect(error.context.project_root).toBe(path.resolve(fixture.projectRoot));
      expect(error.context.repo_subdirectory).toBe("/");
      expect(requests).toHaveLength(0);
      expect(spawnedGit(spawnedCmds, "push")).toHaveLength(0);
      expect(spawnedGit(spawnedCmds, "ls-remote")).toHaveLength(0);
    }
  });

  test("bring_up halts SOURCE_COMMIT_FAILED missing_tree when repo_subdirectory is absent from HEAD", async () => {
    const fixture = await createFixture("source-proof-missing-tree");
    const prepHandoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
    prepHandoff.inputs.repo_subdirectory = "project";
    prepHandoff.inputs.output_dir = "project/dist";
    await writeJson(fixture.prepHandoffPath, prepHandoff);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await writeFile(path.join(fixture.root, ".gitignore"), "project/\n");
    await gitInProject(fixture.root, ["init", "-q"]);
    await gitInProject(fixture.root, ["config", "user.email", "fixture@example.test"]);
    await gitInProject(fixture.root, ["config", "user.name", "fixture"]);
    await gitInProject(fixture.root, ["add", "-A"]);
    await gitInProject(fixture.root, ["commit", "-qm", "repo without site tree"]);
    // The form-delivery gate runs before the source-tree proof: seed the
    // build output so the run reaches the missing-tree assertion.
    await writeDistPages(fixture.projectRoot, { "favicon.svg": "<svg></svg>" });
    await nonDryBringUpHandoff(fixture);
    const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    const error = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)).then(
      () => { throw new Error("expected missing tree halt"); },
      (reason) => reason as DeployHalt,
    );

    expect(error.code).toBe("SOURCE_COMMIT_FAILED");
    expect(error.context).toMatchObject({ reason: "missing_tree", repo_subdirectory: "project" });
    expect(requests).toHaveLength(0);
  });

  test("bring_up ignores dirty files outside repo_subdirectory", async () => {
    const fixture = await createFixture("source-proof-outside-dirty");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    const prepHandoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { repo_subdirectory?: string; output_dir: string } };
    prepHandoff.inputs.repo_subdirectory = "project";
    prepHandoff.inputs.output_dir = "project/dist";
    await writeJson(fixture.prepHandoffPath, prepHandoff);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await gitInProject(fixture.root, ["init", "-q"]);
    await gitInProject(fixture.root, ["config", "user.email", "fixture@example.test"]);
    await gitInProject(fixture.root, ["config", "user.name", "fixture"]);
    await gitInProject(fixture.root, ["add", "-A"]);
    await gitInProject(fixture.root, ["commit", "-qm", "repo with site tree"]);
    await writeFile(path.join(fixture.root, "outside.txt"), "dirty outside\n");
    await nonDryBringUpHandoff(fixture);
    const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const headSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    expect(await gitInProject(remote, ["rev-parse", "refs/heads/main"])).toBe(headSha);
    expect(requests.length).toBeGreaterThan(0);
  });

  test("bring_up rerun pushes nothing when the remote tip already equals HEAD", async () => {
    const fixture = await createFixture("source-proof-rerun");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    await nonDryBringUpHandoff(fixture);
    const spawnedCmds: string[][] = [];
    await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub(spawnedCmds);
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));
    const pushesAfterFirstRun = spawnedCmds.length;
    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    expect(spawnedCmds.slice(pushesAfterFirstRun).filter((cmd) => cmd.includes("git") && cmd.includes("push"))).toHaveLength(0);
    const headSha = await gitInProject(fixture.projectRoot, ["rev-parse", "HEAD"]);
    expect(await gitInProject(remote, ["rev-parse", "refs/heads/main"])).toBe(headSha);
    expect(evidence.commit_sha).toBe(headSha);
  });

  test("bring_up dry run runs no git command on a non-git project root and claims no proof", async () => {
    const fixture = await createFixture("source-proof-dry-non-git");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));

    expect(evidence.dry_run).toBe(true);
    expect("commit_sha" in evidence).toBe(false);
    expect("remote_commit_verified" in evidence).toBe(false);
    expect(spawnedCmds.filter((cmd) => cmd.includes("git"))).toHaveLength(0);
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("REST dry run sends no commit pin and reads no build record", async () => {
    let fetches = 0;
    globalThis.fetch = fixtureFetch(async () => {
      fetches += 1;
      return new Response("{}", { status: 500 });
    });
    const client = createCfRestClient({
      label: "primary",
      cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
      cf_api_token_env: "CF_WORKERS_API_TOKEN",
      github_owner: "tamdoma",
      github_provider_account_id: "123456",
      workers_dev_subdomain: "tamdoma",
      resolved_account_id: "account-1",
      resolved_api_token: "super-secret-workers-token",
      resolved_build_token_uuid: "build-token-1",
    }, true);

    await expect(client.triggerBuild("trigger-1", "main", "0123456789abcdef0123456789abcdef01234567")).resolves.toBe("dry-run-build");
    await expect(client.buildCommit("build-1")).resolves.toBe("");
    expect(fetches).toBe(0);
  });

});

describe("media delivery", () => {
  const stubCheckedMedia = {
    status: "checked" as const,
    results: [{
      path: "public/clip.mp4",
      url: "https://fixture-site.tamdoma.workers.dev/clip.mp4",
      range: "bytes=50-99",
      status: 206,
      content_range: "bytes 50-99/100",
      bytes: 50,
      bytes_equal: true,
      length: 100,
      commit_sha: "commit-sha-1",
    }, {
      path: "public/clip.mp4",
      url: "https://fixture-site.tamdoma.workers.dev/clip.mp4",
      range: "bytes=-100",
      status: 206,
      content_range: "bytes 0-99/100",
      bytes: 100,
      bytes_equal: true,
      length: 100,
      commit_sha: "commit-sha-1",
    }],
  };

  test("review_deploy records the media check through the schema writer and halts before success on failure", async () => {
    const fixture = await createFixture("media-review-deploy");
    await prepareReviewDeployFixture(fixture);
    const evidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      checkMediaRange: async () => stubCheckedMedia,
    });
    expect(evidence.media).toEqual(stubCheckedMedia);
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
    const persisted = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-review-deploy.json"), "utf8"));
    expect(persisted.media).toEqual(stubCheckedMedia);
    expect(validateWithSchema(deployLogSchema, persisted)).toBe(true);
  });

  test("review_deploy media failure writes only the deploy error and no success evidence", async () => {
    const fixture = await createFixture("media-review-deploy-failure");
    await prepareReviewDeployFixture(fixture);
    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      checkMediaRange: async () => {
        throw new DeployHalt("MEDIA_RANGE_FAILED", "deployed media window differs; the deployment is live", "validation/media-range", { url: "https://fixture-site.tamdoma.workers.dev/clip.mp4" });
      },
    })).rejects.toMatchObject({ code: "MEDIA_RANGE_FAILED" });
    expect(existsSync(path.join(fixture.logsDir, "workers-review-deploy.json"))).toBe(false);
    const deployError = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
    expect(deployError.error_code).toBe("MEDIA_RANGE_FAILED");
    expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  });

  test("review_deploy dry run records media not-checked", async () => {
    const fixture = await createFixture("media-review-deploy-dry");
    await prepareReviewDeployFixture(fixture);
    const handoff = JSON.parse(await readFile(fixture.reviewDeployHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    handoff.inputs.dry_run = true;
    await writeJson(fixture.reviewDeployHandoffPath, handoff);
    const evidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      probeReviewWidget: async () => { throw new Error("dry run invoked the review probe"); },
    });
    expect(evidence.media).toEqual({ status: "not-checked", reason: "dry_run" });
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("bring_up records the media check in the build evidence", async () => {
    const fixture = await createFixture("media-bring-up");
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    const bringUpHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete bringUpHandoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, bringUpHandoff);
    await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);
    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      ...bringUpRemoteDeps(remote),
      checkMediaRange: async () => stubCheckedMedia,
    });
    expect(evidence.media).toEqual(stubCheckedMedia);
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
    const persisted = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-bring-up.json"), "utf8"));
    expect(persisted.media).toEqual(stubCheckedMedia);
  });

  test("bring_up dry run records media not-checked", async () => {
    const fixture = await createFixture("media-bring-up-dry");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath));
    expect(evidence.media).toEqual({ status: "not-checked", reason: "dry_run" });
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("go_live records the media check and a go-live media failure leaves deploy-error without success evidence", async () => {
    const fixture = await createFixture("media-go-live");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.live_commit_sha = "live-commit-sha-1";
    await writeYaml(fixture.projectConfigPath, config);
    await installWranglerReplayStub();
    const client = createRollbackClient([], [], [], "active");
    const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      fetchServedCsp: servedCspFetch(),
      checkMediaRange: async () => stubCheckedMedia,
    });
    expect(evidence.media).toEqual(stubCheckedMedia);
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
    const persisted = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-go-live.json"), "utf8"));
    expect(persisted.media).toEqual(stubCheckedMedia);
  });

  test("go_live without a recorded live commit records media not-checked", async () => {
    const fixture = await createFixture("media-go-live-no-commit");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await installWranglerReplayStub();
    const client = createRollbackClient([], [], [], "active");
    const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      fetchServedCsp: servedCspFetch(),
    });
    expect(evidence.media).toEqual({ status: "not-checked", reason: "no_live_commit" });
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("go_live dry run records media not-checked", async () => {
    const fixture = await createFixture("media-go-live-dry");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await seedGoLiveSmoke(fixture);
    await writePublishedBuildIdentity(fixture);
    installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
    const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath));
    expect(evidence.media).toEqual({ status: "not-checked", reason: "dry_run" });
    expect(validateWithSchema(deployLogSchema, evidence)).toBe(true);
  });

  test("review-off evidence records the media check and its halt blocks the proof write", async () => {
    const fixture = await createFixture("media-review-off");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  await commitFixtureProject(fixture, "site");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds.production_trigger_uuid = "production-trigger-1";
    config.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    await writeYaml(fixture.projectConfigPath, config);
    const client: CfRestClient = {
      ...createRollbackClient([
        { id: "old-a", name: "www.example.test", type: "A", content: "203.0.113.10", proxied: true, ttl: 300 },
      ], [], [], "active"),
      triggerBuild: async () => "review-off-build",
      buildStatus: async () => "success",
      buildCommit: async () => "review-off-commit",
      deleteDnsRecord: async () => { throw new Error("fixture DNS mutation reached"); },
    };
    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      commitExactFiles: async () => "review-off-commit",
      pushProductionBranch: async () => true,
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      verifyRemoteProductionCommit: async () => true,
      probeReviewWidget: successfulReviewOffProbe,
      checkMediaRange: async () => stubCheckedMedia,
    })).rejects.toThrow("fixture DNS mutation reached");
    const proof = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-review-off.json"), "utf8")) as { media?: unknown };
    expect(proof.media).toEqual(stubCheckedMedia);
    expect(validateWithSchema(deployLogSchema, proof)).toBe(true);

    const failing = await createFixture("media-review-off-fail");
    await prepareConfirmedGoLiveConfig(failing, "config_declared");
    await commitFixtureProject(failing, "site");
    const failingConfig = load(await readFile(failing.projectConfigPath, "utf8")) as ProjectDeployConfig;
    failingConfig.builds.production_trigger_uuid = "production-trigger-1";
    failingConfig.review = { mode: "on", wrapper_path: "lens-review-worker.mjs" };
    await writeYaml(failing.projectConfigPath, failingConfig);
    await expect(runGoLive(repoRelativePath(failing.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => client,
      commitExactFiles: async () => "review-off-commit",
      pushProductionBranch: async () => true,
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      verifyRemoteProductionCommit: async () => true,
      probeReviewWidget: successfulReviewOffProbe,
      checkMediaRange: async () => {
        throw new DeployHalt("MEDIA_RANGE_FAILED", "review-off media window differs; the deployment is live", "validation/media-range");
      },
    })).rejects.toMatchObject({ code: "MEDIA_RANGE_FAILED" });
    expect(existsSync(path.join(failing.logsDir, "workers-review-off.json"))).toBe(false);
    const deployError = JSON.parse(await readFile(path.join(failing.logsDir, "workers-deploy-error.json"), "utf8"));
    expect(deployError.error_code).toBe("MEDIA_RANGE_FAILED");
    expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  });

  test("go-live renderer emits the media worker config for a static site with and without uploads", async () => {
    const fixture = await createFixture("media-render");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const { wranglerGoLiveConfigFromProject } = deployCore as typeof deployCore & {
      wranglerGoLiveConfigFromProject: (config: ProjectDeployConfig) => Record<string, unknown>;
    };
    const staticRender = wranglerGoLiveConfigFromProject(config);
    expect(staticRender.main).toBe("media-worker.mjs");
    expect(staticRender.assets).toEqual({ directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: EXPECTED_MEDIA_PATTERNS });

    const uploadConfig: ProjectDeployConfig = {
      ...config,
      worker: { ...config.worker, uploads: { bucket_name: "fixture-site-uploads" } },
    };
    const uploadRender = wranglerGoLiveConfigFromProject(uploadConfig);
    expect(uploadRender.main).toBe("upload-worker.mjs");
    expect(uploadRender.assets).toEqual({
      directory: "./dist",
      binding: "ASSETS",
      not_found_handling: "404-page",
      run_worker_first: ["/_uploads", "/_uploads/*", ...EXPECTED_MEDIA_PATTERNS],
    });
  });

  test("a clean checkout of a real prep-plus-review commit bundles every installed entry, static with media and without", async () => {
    for (const withMedia of [true, false]) {
      const fixture = await createFixture(`media-install-static-${withMedia}`);
      if (withMedia) {
        await mkdir(path.join(fixture.projectRoot, "public", "media"), { recursive: true });
        await writeFile(path.join(fixture.projectRoot, "public", "media", "clip.mp4"), Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70]));
      }
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await commitFixtureProject(fixture, "site");
      const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
      config.builds.production_trigger_uuid = "production-trigger-1";
      await writeYaml(fixture.projectConfigPath, config);
      await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
        ...successfulReviewDependencies(),
        commitExactFiles,
      });
      const worktree = path.join(fixture.root, "committed");
      await gitInProject(fixture.projectRoot, ["worktree", "add", "--detach", worktree, "HEAD"]);
      try {
        for (const entry of [...MEDIA_KIT_FILES, "lens-review-worker.mjs"]) {
          expect(existsSync(path.join(worktree, entry)), `${entry} committed`).toBe(true);
        }
        for (const entry of ["media-worker.mjs", "lens-review-worker.mjs"]) {
          const bundle = await Bun.build({
            entrypoints: [path.join(worktree, entry)],
            target: "browser",
            format: "esm",
          });
          expect(bundle.success, `${entry} bundles from a clean checkout (${String(bundle.logs)})`).toBe(true);
        }
      } finally {
        await gitInProject(fixture.projectRoot, ["worktree", "remove", "--force", worktree]);
      }
    }
  });

  test("a clean checkout of an upload prep commit bundles the upload entry with the media module", async () => {
    const fixture = await createFixture("media-install-upload");
    await writeFormsYaml(fixture, [uploadFormsEntry]);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "upload site");
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds.production_trigger_uuid = "production-trigger-1";
    await writeYaml(fixture.projectConfigPath, config);
    await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      commitExactFiles,
    });
    const worktree = path.join(fixture.root, "committed-upload");
    await gitInProject(fixture.projectRoot, ["worktree", "add", "--detach", worktree, "HEAD"]);
    try {
      for (const entry of ["upload-worker.mjs", "upload-settings.json", "media-range.mjs"]) {
        expect(existsSync(path.join(worktree, entry)), `${entry} committed`).toBe(true);
      }
      const bundle = await Bun.build({
        entrypoints: [path.join(worktree, "upload-worker.mjs")],
        target: "browser",
        format: "esm",
      });
      expect(bundle.success, `upload worker bundles from a clean checkout (${String(bundle.logs)})`).toBe(true);
    } finally {
      await gitInProject(fixture.projectRoot, ["worktree", "remove", "--force", worktree]);
    }
  });
});

test("go_live checks media on the canonical origin after workers.dev is disabled", async () => {
  const fixture: Fixture = await createFixture("media-go-live-canonical");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.live_commit_sha = "live-commit-sha-1";
  await writeYaml(fixture.projectConfigPath, config);
  await installWranglerReplayStub();
  const checkedOrigins: string[] = [];
  await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
    checkMediaRange: async (_root: string, commit: string, baseUrl: string) => {
      checkedOrigins.push(baseUrl);
      return { status: "none", commit_sha: commit };
    },
  });
  expect(config.worker.workers_dev_post_go_live).toBe("disable_after_config_sync");
  expect(checkedOrigins).toEqual([`https://${config.worker.canonical_host}`]);
});

test("go_live media failure leaves completion unset and writes only failure evidence", async () => {
  const fixture: Fixture = await createFixture("media-go-live-no-false-completion");
  await prepareConfirmedGoLiveConfig(fixture, "config_declared");
  const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  config.live_commit_sha = "live-commit-sha-1";
  await writeYaml(fixture.projectConfigPath, config);
  await installWranglerReplayStub();
  await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
    checkMediaRange: async () => {
      throw new DeployHalt("MEDIA_RANGE_FAILED", "media failed; the deployment is live", "validation/media-range");
    },
  })).rejects.toMatchObject({ code: "MEDIA_RANGE_FAILED" });
  const persisted: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
  expect(persisted.go_live.completed_at).toBeUndefined();
  expect(existsSync(path.join(fixture.logsDir, "workers-go-live.json"))).toBe(false);
  const error: { error_code: string } = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
  expect(error.error_code).toBe("MEDIA_RANGE_FAILED");
  expect(validateWithSchema(deployErrorSchema, error)).toBe(true);
});

test.each(["bring_up", "bring_up_head", "review_deploy", "go_live"] as const)("%s rejects drifted static media kit bytes before deployment", async (phase: "bring_up" | "bring_up_head" | "review_deploy" | "go_live") => {
  const fixture: Fixture = await createFixture(`media-kit-drift-${phase}`);
  if (phase === "bring_up" || phase === "bring_up_head") {
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const handoff: { inputs: { dry_run?: boolean } } = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8"));
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    await installUploadSpawnStub();
    await commitFixtureProject(fixture, "site");
    const entry: string = path.join(fixture.projectRoot, "media-worker.mjs");
    const kitBytes: Buffer = await readFile(entry);
    await writeFile(entry, "export default {};\n");
    if (phase === "bring_up_head") {
      await commitFixtureProject(fixture, "drifted media entry");
      await writeFile(entry, kitBytes);
    }
    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "MEDIA_KIT_MISMATCH" });
  } else if (phase === "review_deploy") {
    await prepareReviewDeployFixture(fixture);
    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      commitExactFiles: async (input) => {
        const entry: string = path.join(fixture.projectRoot, "media-worker.mjs");
        const kitBytes: Buffer = await readFile(entry);
        await writeFile(entry, "export default {};\n");
        const commit: string = await commitExactFiles(input);
        await writeFile(entry, kitBytes);
        return commit;
      },
      pushProductionBranch: async () => { throw new Error("deployment reached before media head guard"); },
    })).rejects.toMatchObject({ code: "MEDIA_KIT_MISMATCH" });
  } else {
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await writeFile(path.join(fixture.projectRoot, "media-worker.mjs"), "export default {};\n");
    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => createRollbackClient([], [], [], "active"),
    })).rejects.toMatchObject({ code: "MEDIA_KIT_MISMATCH" });
  }
});

test("deployed CLI and go-live fail excluded redirect loops as not observed after five hops", async () => {
  const fixture: Fixture = await createFixture("deployed-hop-limit");
  await prepareConfirmedGoLiveConfig(fixture, "api_preserved");
  const handoff: Record<string, unknown> = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8"));
  await writeGoLiveMap(fixture, handoff);
  const mapPath: string = path.join(fixture.root, "approved-redirect-map.json");
  await writeJson(mapPath, { version: "1.0.0", origin: "https://www.example.test", route_patterns: [], entries: [{ source: "/retired", disposition: "excluded", confirmed: true, reason: "Retired" }] });
  const tls: TlsFixture = await tlsFixture(fixture, {
    hosts: ["www.example.test", "example.test"],
    handler: (request: http.IncomingMessage, response: http.ServerResponse): void => {
      const requestPath: string = request.url as string;
      if (requestPath.startsWith("/retired")) response.writeHead(301, { location: requestPath }).end();
      else if (request.headers.host === "example.test") response.writeHead(301, { location: "https://www.example.test/" }).end();
      else response.writeHead(200).end("ok");
    },
  });
  const httpServer: http.Server = http.createServer((_request: http.IncomingMessage, response: http.ServerResponse): void => {
    response.writeHead(301, { location: "https://www.example.test/" }).end();
  });
  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  try {
    const httpPort: number = (httpServer.address() as { port: number }).port;
    const caPath: string = path.join(fixture.root, "pin-ca.pem");
    await writeFile(caPath, tls.ca);
    const script: string = path.resolve(import.meta.dir, "../../test-verify/scripts/verify-deployed-redirects.ts");
    const child: ReturnType<typeof realSpawn> = realSpawn([process.execPath, script, "--approved-map", mapPath, "--canonical-host", "www.example.test"], {
      env: { ...process.env, VERIFY_DEPLOYED_REDIRECTS_PIN: JSON.stringify({
        "www.example.test": { ip: "127.0.0.1", https_port: tls.port, http_port: httpPort, ca_file: caPath },
      }) },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exit]: [string, string, number] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    const result: GoLiveEvidence | DeployHalt = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies({
      resolver_entries: defaultResolverEntries().map((entry) => ({ ...entry, a: ["127.0.0.1"] })),
      probe_tls: createTlsProbe({ ca: tls.ca, port: tls.port }),
      probe_routes: createRouteProbe({ ca: tls.ca, port: tls.port, port_http: httpPort }),
    }), {
      createCfRestClient: () => createRollbackClient([], [], [], "active"),
      fetchServedCsp: servedCspFetch(),
    }).catch((error: Error) => {
      if (error instanceof DeployHalt) return error;
      throw error;
    });
    expect(stderr).toBe("");
    expect({ cli_exit: exit, go_live_code: result instanceof DeployHalt ? result.code : "completed" }).toEqual({ cli_exit: 1, go_live_code: "OLD_URL_CHECK_FAILED" });
    const cliVerdict: Pick<OldUrlCheckVerdict, "verdict" | "urls"> = JSON.parse(stdout);
    const failure: { old_url_verdict: OldUrlCheckVerdict } = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8"));
    for (const verdict of [cliVerdict, failure.old_url_verdict]) {
      expect(verdict.verdict).toBe("FAIL");
      const loops: OldUrlCheckVerdict["urls"] = verdict.urls.filter((entry) => entry.disposition === "excluded");
      expect(loops).toHaveLength(2);
      for (const loop of loops) {
        expect(loop.result).toBe("not observed");
        expect(loop.hops).toHaveLength(5);
        expect(loop.hops.every((hop) => hop.status === 301)).toBe(true);
      }
    }
  } finally {
    await tls.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
});

test("deployed CLI checks a single declared alias and rejects its temporary hop", async () => {
  const fixture: Fixture = await createFixture("deployed-cli-single-alias");
  const tls: TlsFixture = await tlsFixture(fixture, {
    hosts: ["www.example.test", "example.test"],
    handler: (request: http.IncomingMessage, response: http.ServerResponse): void => {
      if (request.headers.host === "example.test") response.writeHead(302, { location: "https://www.example.test/" }).end();
      else response.writeHead(200).end("ok");
    },
  });
  const httpServer: http.Server = http.createServer((_request: http.IncomingMessage, response: http.ServerResponse): void => {
    response.writeHead(301, { location: "https://www.example.test/" }).end();
  });
  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  try {
    const httpPort: number = (httpServer.address() as { port: number }).port;
    const mapPath: string = path.join(fixture.root, "approved-map.json");
    await writeJson(mapPath, { version: "1.0.0", origin: "https://www.example.test", route_patterns: [], entries: [{ source: "/live", disposition: "live-route" }] });
    const caPath: string = path.join(fixture.root, "pin-ca.pem");
    await writeFile(caPath, tls.ca);
    const script: string = path.resolve(import.meta.dir, "../../test-verify/scripts/verify-deployed-redirects.ts");
    const child: ReturnType<typeof realSpawn> = realSpawn([process.execPath, script, "--approved-map", mapPath, "--canonical-host", "www.example.test", "--host", "example.test"], {
      env: { ...process.env, VERIFY_DEPLOYED_REDIRECTS_PIN: JSON.stringify({
        "www.example.test": { ip: "127.0.0.1", https_port: tls.port, http_port: httpPort, ca_file: caPath },
        "example.test": { ip: "127.0.0.1", https_port: tls.port, ca_file: caPath },
      }) },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exit]: [string, string, number] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    expect(stderr).toBe("");
    expect(exit).toBe(1);
    const verdict: { verdict: string; urls: Array<{ url: string; result: string }> } = JSON.parse(stdout);
    expect(verdict.verdict).toBe("FAIL");
    expect(verdict.urls).toContainEqual(expect.objectContaining({ url: "https://example.test/", result: "fail" }));
  } finally {
    await tls.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
});

test("route probe accepts its verified canonical host with only aliases declared", async () => {
  const fixture: Fixture = await createFixture("route-probe-canonical-host");
  const tls: TlsFixture = await tlsFixture(fixture);
  try {
    const probe: CustomDomainReadinessDependencies["probeRoutes"] = createRouteProbe({ ca: tls.ca, port: tls.port });
    for (const declaredHosts of [[], ["example.test"]]) {
      const observations: Awaited<ReturnType<typeof probe>> = await probe({
        hostname: "www.example.test",
        address: "127.0.0.1",
        route_paths: [],
        declared_hosts: declaredHosts,
        requests: [{ url: "https://www.example.test/live" }],
        resolveVerifiedAddress: async () => { throw new Error("canonical host already has a verified address"); },
      });
      expect(observations).toEqual([{ path: "https://www.example.test/live", status: 200, hops: [{ status: 200 }] }]);
    }
  } finally {
    await tls.close();
  }
});

test("route probe records hops across scheme and host changes", async () => {
  const fixture = await createFixture("route-probe-hops");
  const handler = (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse): void => {
    const host = String(request.headers.host ?? "").split(":")[0];
    const url = String(request.url ?? "/");
    if (host === "www.example.test" && url === "/old") {
      response.writeHead(301, { location: "/new" }).end();
      return;
    }
    if (host === "www.example.test" && (url === "/new" || url === "/")) {
      response.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    if (host === "example.test") {
      response.writeHead(301, { location: `https://www.example.test${url}` }).end();
      return;
    }
    if (host === "outside.example.test") {
      response.writeHead(200).end("outside");
      return;
    }
    response.writeHead(404).end();
  };
  const tls = await tlsFixture(fixture, { hosts: ["www.example.test", "example.test", "outside.example.test"], handler });
  const httpServer = http.createServer((request, response) => {
    const url = String(request.url ?? "/");
    response.writeHead(301, { location: `https://www.example.test${url}` }).end();
  });
  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const httpPort = (httpServer.address() as { port: number }).port;
  try {
    const probe = createRouteProbe({ ca: tls.ca, port: tls.port, port_http: httpPort });
    const resolveVerifiedAddress = async (host: string): Promise<string | null> => host === "example.test" ? "127.0.0.1" : null;
    const observations = await probe({
      hostname: "www.example.test",
      address: "127.0.0.1",
      route_paths: [],
      declared_hosts: ["www.example.test", "example.test"],
      requests: [
        { url: "http://www.example.test/old" },
        { url: "https://example.test/old" },
        { url: "https://outside.example.test/out" },
      ],
      resolveVerifiedAddress,
    });
    expect(observations).toHaveLength(3);
    const httpHops = observations[0].hops ?? [];
    expect(httpHops.map((hop) => hop.status)).toEqual([301, 301, 200]);
    expect(httpHops[0].location).toBe("https://www.example.test/old");
    expect(httpHops[1].location).toBe("/new");
    const hostChange = observations[1].hops ?? [];
    expect(hostChange.map((hop) => hop.status)).toEqual([301, 301, 200]);
    expect(hostChange[0].location).toBe("https://www.example.test/old");
    const refused = observations[2].hops ?? [];
    expect(refused).toEqual([]);
    expect(observations[2].status).toBe(0);
    expect(observations.every((entry) => Array.isArray(entry.hops))).toBe(true);
  } finally {
    await tls.close();
    httpServer.close();
  }
});

test("route probe keeps readiness observations free of hops", async () => {
  const fixture = await createFixture("route-probe-readiness-shape");
  const tls = await tlsFixture(fixture, { hosts: ["www.example.test"] });
  try {
    const probe = createRouteProbe({ ca: tls.ca, port: tls.port });
    const observations = await probe({
      hostname: "www.example.test",
      address: "127.0.0.1",
      route_paths: ["/"],
      resolveVerifiedAddress: async () => null,
    });
    expect(observations).toEqual([{ path: "/", status: 200 }]);
    const readiness = await collectCustomDomainReadiness({
      hostname: "www.example.test",
      expected_target: "fixture-site.tamdoma.workers.dev",
      zone_id: "zone-1",
      route_paths: ["/"],
      dry_run: false,
    }, {
      authoritativeDns: async (input) => ({ hostname: input.hostname, expected_target: input.expected_target, observed_target: input.expected_target, matches_expected: true, placeholder_backed: false }),
      resolvePublicAddresses: async () => defaultResolverEntries().map((entry) => ({ ...entry, a: ["127.0.0.1"] })),
      probeTls: createTlsProbe({ ca: tls.ca, port: tls.port }),
      probeRoutes: probe,
      certificatePacks: async () => ({ status: "available", hosts: ["www.example.test"] }),
    });
    expect(readiness.readiness.skipped).toBe(false);
    if (!readiness.readiness.skipped) {
      expect(readiness.readiness.verdict).toBe("ready");
      expect(readiness.readiness.routes).toEqual([{ path: "/", status: 200 }]);
    }
  } finally {
    await tls.close();
  }
});

const writeGoLiveMap = async (fixture: Fixture, handoff: Record<string, unknown>): Promise<void> => {
  const mapPath = path.join(fixture.root, "approved-redirect-map.json");
  await writeJson(mapPath, {
    version: "1.0.0",
    origin: "https://www.example.test",
    route_patterns: [],
    entries: [
      { source: "/old", disposition: "redirect", target: "/new", reason: "Moved" },
      { source: "/retired", disposition: "excluded", confirmed: true, reason: "Retired" },
    ],
  });
  const inventoryPath = path.join(fixture.root, "existing-url-inventory.json");
  await writeJson(inventoryPath, { version: "1.1.0", origin: "https://www.example.test", sources: [], entries: [] });
  const inputs = handoff.inputs as Record<string, unknown>;
  inputs.approved_redirect_map_path = repoRelativePath(mapPath);
  inputs.existing_url_inventory_path = repoRelativePath(inventoryPath);
  await writeJson(fixture.goLiveHandoffPath, handoff);
};

test("go_live runs the deployed-redirect check when the handoff carries the map", async () => {
  const failingFixture = await createFixture("go-live-old-url-fail");
  await prepareConfirmedGoLiveConfig(failingFixture, "api_preserved");
  const failingHandoff = JSON.parse(await readFile(failingFixture.goLiveHandoffPath, "utf8")) as Record<string, unknown>;
  await writeGoLiveMap(failingFixture, failingHandoff);
  const probeCalls: Array<{ route_paths: string[]; requests?: string[] }> = [];
  const failError = await runGoLive(repoRelativePath(failingFixture.goLiveHandoffPath), readinessDependencies({
    probe_routes_calls: probeCalls,
    request_hops: {
      "https://www.example.test/old": [{ status: 301, location: "/new" }, { status: 200 }],
      "https://www.example.test/old/": [{ status: 302, location: "/new" }, { status: 200 }],
    },
  }), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
  }).then(
    () => { throw new Error("go-live unexpectedly passed with a 302 old-URL hop"); },
    (caught: unknown) => caught as DeployHalt,
  );
  expect(failError).toBeInstanceOf(DeployHalt);
  expect(failError.code).toBe("OLD_URL_CHECK_FAILED");
  expect(String(failError.context.failed_urls)).toContain("https://www.example.test/old/");
  const deployError = JSON.parse(await readFile(path.join(failingFixture.logsDir, "workers-deploy-error.json"), "utf8")) as {
    error_code: string;
    context?: { failed_urls?: string };
    old_url_verdict?: { verdict: string; urls: Array<{ url: string; result: string }> };
  };
  expect(deployError.error_code).toBe("OLD_URL_CHECK_FAILED");
  expect(String(deployError.context?.failed_urls)).toContain("https://www.example.test/old/");
  expect(deployError.old_url_verdict?.verdict).toBe("FAIL");
  expect(validateWithSchema(deployErrorSchema, deployError)).toBe(true);
  expect(probeCalls.length).toBe(2);

  const passFixture = await createFixture("go-live-old-url-pass");
  await prepareConfirmedGoLiveConfig(passFixture, "api_preserved");
  const passHandoff = JSON.parse(await readFile(passFixture.goLiveHandoffPath, "utf8")) as Record<string, unknown>;
  await writeGoLiveMap(passFixture, passHandoff);
  const passEvidence = await runGoLive(repoRelativePath(passFixture.goLiveHandoffPath), readinessDependencies({
    request_hops: {
      "https://www.example.test/old": [{ status: 301, location: "/new" }, { status: 200 }],
      "https://www.example.test/old/": [{ status: 301, location: "/new" }, { status: 200 }],
      "https://www.example.test/retired": [{ status: 404 }],
      "https://www.example.test/retired/": [{ status: 404 }],
      "http://www.example.test/": [{ status: 301, location: "https://www.example.test/" }, { status: 200 }],
      "http://www.example.test/old": [{ status: 301, location: "https://www.example.test/old" }, { status: 301, location: "/new" }, { status: 200 }],
      "https://example.test/": [{ status: 301, location: "https://www.example.test/" }, { status: 200 }],
      "https://example.test/old": [{ status: 301, location: "https://www.example.test/old" }, { status: 301, location: "/new" }, { status: 200 }],
    },
  }), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
  });
  expect(passEvidence.old_url_check).toBe("run");
  expect(passEvidence.old_url_verdict?.verdict).toBe("PASS");
  expect(String(passEvidence.old_url_verdict?.next_step)).toContain("existing-url-inventory.json");
  expect(String(passEvidence.old_url_verdict?.next_step)).toContain("Search Console");
  expect(validateWithSchema(deployLogSchema, passEvidence)).toBe(true);

  const noneFixture = await createFixture("go-live-old-url-absent");
  await prepareConfirmedGoLiveConfig(noneFixture, "api_preserved");
  const noneCalls: Array<{ route_paths: string[]; requests?: string[] }> = [];
  const noneEvidence = await runGoLive(repoRelativePath(noneFixture.goLiveHandoffPath), readinessDependencies({ probe_routes_calls: noneCalls }), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
  });
  expect(noneEvidence.old_url_check).toBe("not requested");
  expect(noneEvidence.old_url_verdict).toBeUndefined();
  expect(noneCalls.every((call) => call.requests === undefined || call.requests.length === 0)).toBe(true);
  expect(validateWithSchema(deployLogSchema, noneEvidence)).toBe(true);

  const dryFixture = await createFixture("go-live-old-url-dry");
  await runPrep(repoRelativePath(dryFixture.prepHandoffPath));
  await seedGoLiveSmoke(dryFixture);
  await writePublishedBuildIdentity(dryFixture);
  const dryHandoff = JSON.parse(await readFile(dryFixture.goLiveHandoffPath, "utf8")) as Record<string, unknown>;
  await writeGoLiveMap(dryFixture, dryHandoff);
  const dryCalls: Array<{ route_paths: string[]; requests?: string[] }> = [];
  const dryEvidence = await runGoLive(repoRelativePath(dryFixture.goLiveHandoffPath), readinessDependencies({ probe_routes_calls: dryCalls }), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
  });
  expect(dryEvidence.old_url_check).toBe("skipped (dry run)");
  expect(dryCalls.every((call) => call.requests === undefined || call.requests.length === 0)).toBe(true);
  expect(validateWithSchema(deployLogSchema, dryEvidence)).toBe(true);

  const unconfirmedFixture = await createFixture("go-live-old-url-unconfirmed");
  await runPrep(repoRelativePath(unconfirmedFixture.prepHandoffPath));
  await seedGoLiveSmoke(unconfirmedFixture);
  await writePublishedBuildIdentity(unconfirmedFixture);
  const unconfirmedHandoff = JSON.parse(await readFile(unconfirmedFixture.goLiveHandoffPath, "utf8")) as Record<string, unknown>;
  (unconfirmedHandoff.inputs as Record<string, unknown>).confirm_cutover = false;
  delete (unconfirmedHandoff.inputs as Record<string, unknown>).dry_run;
  await writeGoLiveMap(unconfirmedFixture, unconfirmedHandoff);
  const unconfirmedCalls: Array<{ route_paths: string[]; requests?: string[] }> = [];
  const unconfirmedEvidence = await runGoLive(repoRelativePath(unconfirmedFixture.goLiveHandoffPath), readinessDependencies({ probe_routes_calls: unconfirmedCalls }), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
  });
  expect(unconfirmedEvidence.old_url_check).toBe("skipped (cutover not confirmed)");
  expect(unconfirmedCalls.every((call) => call.requests === undefined || call.requests.length === 0)).toBe(true);
  expect(validateWithSchema(deployLogSchema, unconfirmedEvidence)).toBe(true);

  const readinessFixture = await createFixture("go-live-old-url-readiness-fail");
  await prepareConfirmedGoLiveConfig(readinessFixture, "api_preserved");
  const readinessHandoff = JSON.parse(await readFile(readinessFixture.goLiveHandoffPath, "utf8")) as Record<string, unknown>;
  await writeGoLiveMap(readinessFixture, readinessHandoff);
  const readinessCalls: Array<{ route_paths: string[]; requests?: string[] }> = [];
  await expect(runGoLive(repoRelativePath(readinessFixture.goLiveHandoffPath), readinessDependencies({ route_status: 503, probe_routes_calls: readinessCalls }), {
    createCfRestClient: () => createRollbackClient([], [], [], "active"),
    fetchServedCsp: servedCspFetch(),
  })).rejects.toMatchObject({ code: "CUSTOM_DOMAIN_HTTP_FAILED" });
  expect(readinessCalls.every((call) => call.requests === undefined || call.requests.length === 0)).toBe(true);
  const readinessError = JSON.parse(await readFile(path.join(readinessFixture.logsDir, "workers-deploy-error.json"), "utf8")) as { old_url_verdict?: unknown };
  expect(readinessError.old_url_verdict).toBeUndefined();
});

test("join go-live records the old-URL check as not run", async () => {
  const fixture = await createFixture("join-old-url-not-run");
  await writeJoinFixture(fixture, { live_commit_sha: "a".repeat(40) });
  await reserveJoinOffers(fixture);
  const { goLive } = await runJoinPhases(fixture, {
    routeStatuses: { "/offer-a/privacy": 404, "/offer-b/privacy": 404 },
  });
  expect(goLive.old_url_check).toBe("not run (join mode)");
  const persisted = JSON.parse(await readFile(path.join(fixture.logsDir, "workers-go-live.json"), "utf8")) as JoinGoLiveEvidence;
  expect(persisted.old_url_check).toBe("not run (join mode)");
  expect(validateWithSchema(deployLogSchema, persisted)).toBe(true);
});

describe("form delivery gate", () => {
  const passingFormDelivery = {
    dist_root: "",
    policy_status: "headers" as const,
    pages: ["/"],
    findings: [],
    violations: [],
    aborted_requests: [],
    skipped_forms: [],
  };
  const failingFormDelivery = {
    ...passingFormDelivery,
    findings: [{
      page: "/",
      form_index: 0,
      form_action: "https://submit-form.com/lead-1",
      reason: "no_post",
      detail: "submit sent no POST",
      violations: [{ violatedDirective: "connect-src", blockedURI: "https://api.botpoison.com/challenge" }],
    }],
  };
  const formDeliveryDist = async (fixture: Fixture): Promise<void> => {
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><body><form method="POST" action="https://submit-form.com/lead-1"><input type="text" name="name" required><button type="submit">Send</button></form></body></html>',
      "_headers": "/*\n  Content-Security-Policy: default-src 'self'",
    });
  };
  const runFormDeliveryCli = async (distRoot: string): Promise<typeof passingFormDelivery> => {
    const proc = realSpawn(["bun", path.join(checkoutRoot, ".claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts"), distRoot], {
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, exit] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
    if (exit !== 0) throw new Error(`verify-form-delivery exited ${exit}: ${stdout}`);
    return JSON.parse(stdout) as typeof passingFormDelivery;
  };

  test("bring_up halts FORM_DELIVERY_FAILED before wrangler or GitHub access", async () => {
    const fixture = await createFixture("form-delivery-bring-up-failed");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await formDeliveryDist(fixture);
    await commitFixtureProject(fixture, "site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);
    const calls: string[] = [];

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      resolveTransportRemote: async () => { calls.push("remote"); return { mode: "configured", name: "origin" }; },
      verifyFormDelivery: async () => failingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" });

    expect(calls).toEqual([]);
    expect(spawnedCmds.filter((cmd) => cmd.some((arg) => arg.includes("wrangler")))).toEqual([]);
  });

  test("bring_up halts FORM_DELIVERY_DIST_MISSING when the build root is absent", async () => {
    const fixture = await createFixture("form-delivery-bring-up-missing");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
    const calls: string[] = [];

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      resolveTransportRemote: async () => { calls.push("remote"); return { mode: "configured", name: "origin" }; },
      verifyFormDelivery: async () => passingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_DIST_MISSING" });

    expect(calls).toEqual([]);
  });

  test("bring_up dry run never invokes the form-delivery check", async () => {
    const fixture = await createFixture("form-delivery-bring-up-dry");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const calls: string[] = [];

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
    });

    expect(evidence.dry_run).toBe(true);
    expect(calls).toEqual([]);
  });

  test("bring_up outside the website workspace halts FORM_DELIVERY_FAILED before wrangler or GitHub access", async () => {
    const fixture = await createFixture("form-delivery-bring-up-landing-failed");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await formDeliveryDist(fixture);
    await commitFixtureProject(fixture, "site");
    const landingConfigPath = path.join(fixture.root, ".spec", "workspaces", "landing-pages", "infrastructure", "deploy.yaml");
    await mkdir(path.dirname(landingConfigPath), { recursive: true });
    await cp(fixture.projectConfigPath, landingConfigPath);
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { project_config_path: string; dry_run?: boolean } };
    handoff.inputs.project_config_path = repoRelativePath(landingConfigPath);
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);
    const calls: string[] = [];

    await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      resolveTransportRemote: async () => { calls.push("remote"); return { mode: "configured", name: "origin" }; },
      verifyFormDelivery: async () => failingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" });

    expect(calls).toEqual([]);
    expect(spawnedCmds.filter((cmd) => cmd.some((arg) => arg.includes("wrangler")))).toEqual([]);
  });

  test("bring_up outside the website workspace dry run never invokes the form-delivery check", async () => {
    const fixture = await createFixture("form-delivery-bring-up-landing-dry");
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    const landingConfigPath = path.join(fixture.root, ".spec", "workspaces", "landing-pages", "infrastructure", "deploy.yaml");
    await mkdir(path.dirname(landingConfigPath), { recursive: true });
    await cp(fixture.projectConfigPath, landingConfigPath);
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { project_config_path: string } };
    handoff.inputs.project_config_path = repoRelativePath(landingConfigPath);
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const calls: string[] = [];

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
    });

    expect(evidence.dry_run).toBe(true);
    expect(calls).toEqual([]);
  });

  test("review_deploy halts FORM_DELIVERY_FAILED before the remote read and config writes", async () => {
    const fixture = await createFixture("form-delivery-review-failed");
    await prepareReviewDeployFixture(fixture);
    await formDeliveryDist(fixture);
    const events: string[] = [];
    const configBefore = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
    const wranglerBefore = existsSync(wranglerPath) ? await readFile(wranglerPath, "utf8") : null;

    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(events),
      resolveTransportRemote: async () => { events.push("remote"); return { mode: "configured", name: "origin" }; },
      verifyFormDelivery: async () => failingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" });

    expect(events).toEqual([]);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(config).toEqual(configBefore);
    const wranglerAfter = existsSync(wranglerPath) ? await readFile(wranglerPath, "utf8") : null;
    expect(wranglerAfter).toEqual(wranglerBefore);
  });

  test("review_deploy halts FORM_DELIVERY_DIST_MISSING when the build root is absent", async () => {
    const fixture = await createFixture("form-delivery-review-missing");
    await prepareReviewDeployFixture(fixture);
    await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
    const events: string[] = [];

    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(events),
      verifyFormDelivery: async () => passingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_DIST_MISSING" });

    expect(events).toEqual([]);
  });

  test.each(["bring_up", "review_deploy", "go_live"] as const)("%s halts FORM_DELIVERY_DIST_MISSING through the default verifier", async (route) => {
    // The production entry points pass no seam: a missing or empty build
    // output must halt the same way the injected tests prove.
    const fixture = await createFixture(`form-delivery-default-missing-${route}`);
    if (route === "bring_up") {
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await commitFixtureProject(fixture, "site");
      await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
      const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
      delete handoff.inputs.dry_run;
      await writeJson(fixture.bringUpHandoffPath, handoff);
      await expect(runBringUp(repoRelativePath(fixture.bringUpHandoffPath))).rejects.toMatchObject({ code: "FORM_DELIVERY_DIST_MISSING" });
    } else if (route === "review_deploy") {
      await prepareReviewDeployFixture(fixture);
      await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
      await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath))).rejects.toMatchObject({ code: "FORM_DELIVERY_DIST_MISSING" });
    } else {
      await prepareConfirmedGoLiveConfig(fixture, "config_declared");
      await commitFixtureProject(fixture, "site");
      await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
      installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
      await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => createRollbackClient([], [], [], "active"),
      })).rejects.toMatchObject({ code: "FORM_DELIVERY_DIST_MISSING" });
    }
  });

  test("review_deploy dry run never invokes the form-delivery check", async () => {
    const fixture = await createFixture("form-delivery-review-dry");
    await prepareReviewDeployFixture(fixture);
    const handoff = JSON.parse(await readFile(fixture.reviewDeployHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    handoff.inputs.dry_run = true;
    await writeJson(fixture.reviewDeployHandoffPath, handoff);
    const calls: string[] = [];

    await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
    });

    expect(calls).toEqual([]);
  });

  test("review_deploy on an emdash runtime never invokes the form-delivery check", async () => {
    const fixture: Fixture = await createFixture("form-delivery-review-emdash");
    await prepareReviewDeployFixture(fixture);
    const config: ProjectDeployConfig = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const runtimeConfig: ProjectDeployConfig = joinProjectConfig({ runtime: "emdash" });
    await writeYaml(fixture.projectConfigPath, { ...config, worker: { ...config.worker, ...runtimeConfig.worker } });
    await formDeliveryDist(fixture);
    const calls: string[] = [];

    const evidence: ReviewDeployEvidence = await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      verifyFormDelivery: async () => { calls.push("verify"); return { ...passingFormDelivery, limits: "" }; },
    });

    expect({ action: evidence.deploy_action, calls }).toEqual({ action: "review_deploy", calls: [] });
  });

  test("review_deploy outside the website workspace halts FORM_DELIVERY_FAILED before the remote read and config writes", async () => {
    const fixture = await createFixture("form-delivery-review-landing");
    await prepareReviewDeployFixture(fixture);
    await formDeliveryDist(fixture);
    const landingConfigPath = path.join(fixture.root, ".spec", "workspaces", "landing-pages", "infrastructure", "deploy.yaml");
    await mkdir(path.dirname(landingConfigPath), { recursive: true });
    await cp(fixture.projectConfigPath, landingConfigPath);
    const handoff = JSON.parse(await readFile(fixture.reviewDeployHandoffPath, "utf8")) as { inputs: { project_config_path: string } };
    handoff.inputs.project_config_path = repoRelativePath(landingConfigPath);
    await writeJson(fixture.reviewDeployHandoffPath, handoff);
    const events: string[] = [];
    const configBefore = load(await readFile(landingConfigPath, "utf8")) as ProjectDeployConfig;
    const wranglerPath = path.join(fixture.projectRoot, "wrangler.jsonc");
    const wranglerBefore = existsSync(wranglerPath) ? await readFile(wranglerPath, "utf8") : null;
    const calls: string[] = [];

    await expect(runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(events),
      resolveTransportRemote: async () => { events.push("remote"); return { mode: "configured", name: "origin" }; },
      verifyFormDelivery: async () => { calls.push("verify"); return failingFormDelivery; },
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" });

    expect(calls).toEqual(["verify"]);
    expect(events).toEqual([]);
    const config = load(await readFile(landingConfigPath, "utf8")) as ProjectDeployConfig;
    expect(config).toEqual(configBefore);
    const wranglerAfter = existsSync(wranglerPath) ? await readFile(wranglerPath, "utf8") : null;
    expect(wranglerAfter).toEqual(wranglerBefore);
  });

  test("review_deploy outside the website workspace dry run never invokes the form-delivery check", async () => {
    const fixture = await createFixture("form-delivery-review-landing-dry");
    await prepareReviewDeployFixture(fixture);
    const landingConfigPath = path.join(fixture.root, ".spec", "workspaces", "landing-pages", "infrastructure", "deploy.yaml");
    await mkdir(path.dirname(landingConfigPath), { recursive: true });
    await cp(fixture.projectConfigPath, landingConfigPath);
    const handoff = JSON.parse(await readFile(fixture.reviewDeployHandoffPath, "utf8")) as { inputs: { project_config_path: string; dry_run?: boolean } };
    handoff.inputs.project_config_path = repoRelativePath(landingConfigPath);
    handoff.inputs.dry_run = true;
    await writeJson(fixture.reviewDeployHandoffPath, handoff);
    const calls: string[] = [];

    await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
      ...successfulReviewDependencies(),
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
    });

    expect(calls).toEqual([]);
  });

  test("go_live confirmed halts FORM_DELIVERY_FAILED before DNS mutation", async () => {
    const fixture = await createFixture("form-delivery-go-live-failed");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await commitFixtureProject(fixture, "site");
    await formDeliveryDist(fixture);
    const deletedIds: string[] = [];
    const calls: string[] = [];
    const staleRecord = { id: "stale-a", name: "www.example.test", type: "A", content: "203.0.113.9", proxied: true, ttl: 1 };

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => createRollbackClient([staleRecord], deletedIds, [], "active"),
      resolveTransportRemote: async () => { calls.push("remote"); return { mode: "configured", name: "origin" }; },
      verifyFormDelivery: async () => failingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" });

    expect(deletedIds).toEqual([]);
    expect(calls).toEqual([]);
  });

  test("go_live confirmed halts FORM_DELIVERY_DIST_MISSING when the build root is absent", async () => {
    const fixture = await createFixture("form-delivery-go-live-missing");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await rm(path.join(fixture.projectRoot, "dist"), { recursive: true, force: true });
    const deletedIds: string[] = [];

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => createRollbackClient([], deletedIds, [], "active"),
      verifyFormDelivery: async () => passingFormDelivery,
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_DIST_MISSING" });

    expect(deletedIds).toEqual([]);
  });

  test.each(["dry", "unconfirmed"] as const)("go_live %s never invokes the form-delivery check", async (mode) => {
    const fixture = await createFixture(`form-delivery-go-live-${mode}`);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await seedGoLiveSmoke(fixture);
    await writePublishedBuildIdentity(fixture);
    installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
    const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean; confirm_cutover?: boolean } };
    if (mode === "dry") handoff.inputs.dry_run = true;
    else { delete handoff.inputs.dry_run; handoff.inputs.confirm_cutover = false; }
    await writeJson(fixture.goLiveHandoffPath, handoff);
    const calls: string[] = [];

    await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => createRollbackClient([], [], [], "active"),
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
    });

    expect(calls).toEqual([]);
  });

  test("go_live on an emdash runtime never invokes the form-delivery check", async () => {
    const fixture = await createFixture("form-delivery-go-live-emdash");
    await prepareEmdashGoLiveFixture(fixture, "disable_after_config_sync");
    const calls: string[] = [];

    await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => emdashGoLiveClient(),
      fetchServedCsp: servedCspFetch(),
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
      ...emdashGoLiveGitFakes(),
    });

    expect(calls).toEqual([]);
  });

  test("go_live outside the website workspace halts FORM_DELIVERY_FAILED before review-off and DNS mutation, after the DNS preview", async () => {
    const fixture = await createFixture("form-delivery-go-live-landing");
    await prepareConfirmedGoLiveConfig(fixture, "config_declared");
    await commitFixtureProject(fixture, "site");
    await formDeliveryDist(fixture);
    const landingConfigPath = path.join(fixture.root, ".spec", "workspaces", "landing-pages", "infrastructure", "deploy.yaml");
    await mkdir(path.dirname(landingConfigPath), { recursive: true });
    await cp(fixture.projectConfigPath, landingConfigPath);
    const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { project_config_path: string } };
    handoff.inputs.project_config_path = repoRelativePath(landingConfigPath);
    await writeJson(fixture.goLiveHandoffPath, handoff);
    const deletedIds: string[] = [];
    const calls: string[] = [];
    const staleRecord = { id: "stale-a", name: "www.example.test", type: "A", content: "203.0.113.9", proxied: true, ttl: 1 };
    const baseClient = createRollbackClient([staleRecord], deletedIds, [], "active");
    const baseDnsRecords = baseClient.dnsRecords;

    await expect(runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => ({
        ...baseClient,
        dnsRecords: async (...args: Parameters<CfRestClient["dnsRecords"]>) => { calls.push("dnsPreview"); return await baseDnsRecords(...args); },
      }),
      fetchServedCsp: servedCspFetch(),
      verifyFormDelivery: async () => { calls.push("verify"); return failingFormDelivery; },
    })).rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" });

    expect(calls.filter((call) => call === "dnsPreview").length > 0).toBe(true);
    expect(calls.indexOf("verify") > calls.indexOf("dnsPreview")).toBe(true);
    expect(deletedIds).toEqual([]);
  });

  test.each(["dry", "unconfirmed"] as const)("go_live outside the website workspace %s never invokes the form-delivery check", async (mode) => {
    const fixture = await createFixture(`form-delivery-go-live-landing-${mode}`);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await seedGoLiveSmoke(fixture);
    await writePublishedBuildIdentity(fixture);
    const landingConfigPath = path.join(fixture.root, ".spec", "workspaces", "landing-pages", "infrastructure", "deploy.yaml");
    await mkdir(path.dirname(landingConfigPath), { recursive: true });
    await cp(fixture.projectConfigPath, landingConfigPath);
    installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });
    const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { project_config_path: string; dry_run?: boolean; confirm_cutover?: boolean } };
    handoff.inputs.project_config_path = repoRelativePath(landingConfigPath);
    if (mode === "dry") handoff.inputs.dry_run = true;
    else { delete handoff.inputs.dry_run; handoff.inputs.confirm_cutover = false; }
    await writeJson(fixture.goLiveHandoffPath, handoff);
    const calls: string[] = [];

    await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
      createCfRestClient: () => createRollbackClient([], [], [], "active"),
      verifyFormDelivery: async () => { calls.push("verify"); return passingFormDelivery; },
    });

    expect(calls).toEqual([]);
  });

  test.each(["bring_up", "review_deploy", "go_live"] as const)("%s runs the real check over the local dist through the seam", async (route) => {
    const fixture = await createFixture(`form-delivery-real-${route}`);
    if (route === "bring_up") {
      await runPrep(repoRelativePath(fixture.prepHandoffPath));
      await formDeliveryDist(fixture);
      await commitFixtureProject(fixture, "site");
      const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
      delete handoff.inputs.dry_run;
      await writeJson(fixture.bringUpHandoffPath, handoff);
      const distRoot = path.join(fixture.projectRoot, "dist");
      const realImpl = async (root: string): Promise<typeof passingFormDelivery> => await runFormDeliveryCli(root);
      const spawnedCmds: string[][] = [];
      await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
      await installUploadSpawnStub(spawnedCmds);
      const remote = await bareRemoteFor(fixture);
      const seen: string[] = [];

      await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
        ...bringUpRemoteDeps(remote),
        verifyFormDelivery: async (root) => { seen.push(root); return await realImpl(root); },
      });

      expect(seen).toEqual([distRoot]);
    } else if (route === "review_deploy") {
      await prepareReviewDeployFixture(fixture);
      await formDeliveryDist(fixture);
      const distRoot = path.join(fixture.projectRoot, "dist");
      const seen: string[] = [];

      await runReviewDeploy(repoRelativePath(fixture.reviewDeployHandoffPath), {
        ...successfulReviewDependencies(),
        verifyFormDelivery: async (root) => { seen.push(root); return await runFormDeliveryCli(root); },
      });

      expect(seen).toEqual([distRoot]);
    } else {
      await prepareConfirmedGoLiveConfig(fixture, "config_declared");
      await commitFixtureProject(fixture, "site");
      await formDeliveryDist(fixture);
      const distRoot = path.join(fixture.projectRoot, "dist");
      const deletedIds: string[] = [];
      const seen: string[] = [];
      const client = createRollbackClient([], deletedIds, [], "active");
      installDnsRecordsFetch({ "www.example.test": [], "example.test": [] });

      await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), {
        createCfRestClient: () => client,
        fetchServedCsp: servedCspFetch(),
        verifyFormDelivery: async (root) => { seen.push(root); return await runFormDeliveryCli(root); },
      });

      expect(seen).toEqual([distRoot]);
    }
  });
});

// trigger-build-variables leaf: build_env prep input, trigger environment-variable
// PATCHes, MISSING_ENV gating and secret redaction. Static proofs observe the
// real createCfRestClient against the recorded fake transport; EmDash proofs do
// the same through installEmdashCfChain.
describe("trigger build variables", () => {
  const BUILD_ENV_NAMES = ["SHOPIFY_STOREFRONT_TOKEN", "PUBLIC_STOREFRONT_DOMAIN"] as const;

  const setBuildEnvInputs = async (handoffPath: string, names: readonly string[]): Promise<void> => {
    const handoff = JSON.parse(await readFile(handoffPath, "utf8")) as { inputs: Record<string, unknown> };
    handoff.inputs.build_env = [...names];
    await writeJson(handoffPath, handoff);
  };

  const envPatches = (requests: CloudflareRequest[]): CloudflareRequest[] =>
    requests.filter((request) => request.method === "PATCH" && request.url.includes("/environment_variables"));

  const parsedBody = (request: CloudflareRequest): Record<string, { value: string; is_secret: boolean }> =>
    JSON.parse(request.body ?? "{}") as Record<string, { value: string; is_secret: boolean }>;

  const prepareStaticBuildEnvFixture = async (
    fixture: Fixture,
    buildEnv: readonly string[] | undefined,
  ): Promise<CloudflareRequest[]> => {
    await writeDistPages(fixture.projectRoot, {
      "index.html": '<html><head><meta name="robots" content="noindex"></head></html>',
    });
    if (buildEnv !== undefined) await setBuildEnvInputs(fixture.prepHandoffPath, buildEnv);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await commitFixtureProject(fixture, "site");
    const handoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, handoff);
    const requests = await installLiveBringUpStubs(() => new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } }));
    return requests;
  };

  const prepareEmdashBuildEnvGoLiveFixture = async (
    fixture: Fixture,
    buildEnv: readonly string[],
  ): Promise<void> => {
    await writeEmdashPrepHandoff(fixture);
    await setBuildEnvInputs(fixture.prepHandoffPath, buildEnv);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await writeEmdashRegistry(fixture);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const emdash = config.worker.emdash ?? (() => { throw new Error("emdash prep wrote no worker.emdash"); })();
    config.worker.emdash = {
      ...emdash,
      resources: {
        d1_database_id: EMDASH_FIXTURE_IDS.d1_database_id,
        session_kv_id: EMDASH_FIXTURE_IDS.session_kv_id,
        worker_tag: EMDASH_FIXTURE_IDS.worker_tag,
      },
    };
    config.builds = { repo_connection_uuid: "repo-connection-1", production_trigger_uuid: "production-trigger-1" };
    config.worker.workers_dev_post_go_live = "disable_after_config_sync";
    config.go_live = {
      durability_model: "config_declared",
      config_sync_smoke: {
        durability_model: "config_declared",
        workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
        smoke_target: "https://fixture-site.tamdoma.workers.dev/",
        observed_at: "2026-06-11T00:00:00.000Z",
      },
    };
    await writeYaml(fixture.projectConfigPath, config);
    const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete handoff.inputs.dry_run;
    await writeJson(fixture.goLiveHandoffPath, handoff);
    await writeJson(path.join(fixture.projectRoot, "src", "emdash", "csp-policy.json"), {
      contributions: [],
      contributions_sha256: null,
      header: PUBLISHED_CSP_HEADER,
    });
    await commitFixtureProject(fixture, "site");
  };

  type EmdashChainOptions = {
    patchFailureBody?: string;
    patchFailureStatus?: number;
    mismatchedTriggerVariable?: "SITE" | "BUN_VERSION";
    dnsRows?: DnsRecord[];
    siteUrl?: string;
    siteFetch?: (input: FetchInput, init?: FetchInit) => Promise<Response>;
  };

  const installEmdashCfChain = (requests: CloudflareRequest[], options: EmdashChainOptions = {}): void => {
    let pinned = "";
    const patchedEntries: Record<string, { value: string; is_secret: boolean }> = {};
    const json = (result: unknown, status = 200): Response =>
      new Response(JSON.stringify({ success: status < 400, result, errors: [] }), { status });
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
      const url = String(input);
      const request: CloudflareRequest = { method: init?.method ?? "GET", url, body: init?.body === undefined ? null : String(init.body) };
      requests.push(request);
      if (url.startsWith("https://fixture-site.tamdoma.workers.dev/")) {
        if (options.siteFetch !== undefined) return options.siteFetch(input, init);
        return new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } });
      }
      if (url.includes("/workers/scripts/fixture-site/settings")) {
        return json({
          bindings: [
            { type: "plain_text", name: "EMDASH_SITE_URL", text: options.siteUrl ?? "https://fixture-site.tamdoma.workers.dev" },
            { type: "send_email", name: "EMAIL" },
          ],
        });
      }
      if (url.endsWith("/workers/scripts")) return json([{ id: "fixture-site", tag: EMDASH_FIXTURE_IDS.worker_tag }]);
      if (url.includes("/builds/repos/connections")) return json({ repo_connection_uuid: "repo-connection-1" });
      if (url.includes("/builds/tokens")) return json([{ build_token_uuid: "build-token-1" }]);
      if (url.endsWith("/builds/triggers") && request.method === "POST") {
        return json({ trigger_uuid: url.includes("preview") ? "preview-trigger-1" : "production-trigger-1" });
      }
      if (url.match(/\/builds\/triggers\/[^/]+$/) && request.method === "DELETE") return json({});
      if (url.includes("/environment_variables") && request.method === "PATCH") {
        if (options.patchFailureBody !== undefined) {
          return new Response(options.patchFailureBody, { status: options.patchFailureStatus ?? 500 });
        }
        Object.assign(patchedEntries, parsedBody(request));
        return json({});
      }
      if (url.includes("/environment_variables") && request.method === "GET") {
        const readback = Object.fromEntries(Object.entries(patchedEntries).map(([key, entry]) => {
          const value = key === options.mismatchedTriggerVariable ? "unexpected-read-back-value" : entry.value;
          return [key, { value: entry.is_secret ? null : value, is_secret: entry.is_secret }];
        }));
        return json(readback);
      }
      if (url.match(/\/builds\/triggers\/[^/]+\/builds$/) && request.method === "POST") {
        pinned = (JSON.parse(request.body ?? "{}") as { commit_hash?: string }).commit_hash ?? "";
        return json({ build_uuid: "build-1" });
      }
      if (url.includes("/builds/builds/build-1")) {
        return json({ build_outcome: "success", status: "stopped", build_trigger_metadata: { commit_hash: pinned } });
      }
      if (url.includes("/d1/database")) return json([{ uuid: EMDASH_FIXTURE_IDS.d1_database_id, name: "fixture-site-emdash" }]);
      if (url.includes("/r2/buckets")) return json({ buckets: [{ name: EMDASH_FIXTURE_IDS.media_bucket_name }] });
      if (url.includes("/storage/kv/namespaces")) return json([{ id: EMDASH_FIXTURE_IDS.session_kv_id, title: "fixture-site-emdash-session" }]);
      if (url.includes("/access/apps")) return json([]);
      if (url.includes("/access/service_tokens")) return json([]);
      if (url.includes("/subscriptions")) {
        return json([
          { rate_plan: { id: "workers_paid" }, product: { name: "prod_workers" }, state: "Paid" },
          { rate_plan: { id: "images_5m" }, product: { name: "prod_stream" }, state: "Paid" },
        ]);
      }
      if (url.includes("/zones?")) return json([{ id: "zone-sender-1" }]);
      if (url.includes("/email/sending/subdomains")) return json([{ name: "mail.example.test", enabled: true }]);
      if (url.includes("/dns_records") && request.method === "GET") return json(options.dnsRows ?? []);
      if (url.includes("/dns_records") && request.method === "DELETE") return json({ id: "dns-stale-1" });
      if (url.includes("/dns_records") && request.method === "POST") {
        const record = JSON.parse(request.body ?? "{}") as DnsRecord;
        return json({ ...record, id: record.id ?? "dns-restored-1" });
      }
      if (url.includes("/rulesets/phases/http_request_dynamic_redirect/entrypoint")) return json({ id: "redirect-1" });
      return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 1, message: "unexpected chain request" }] }), { status: 500 });
    });
  };

  const emdashGoLiveRealTransportDeps = (): NonNullable<Parameters<typeof runGoLive>[2]> => ({
    ...emdashGoLiveGitFakes(),
    createCfRestClient: (account, dryRun) => createCfRestClient(account, dryRun),
    fetchServedCsp: servedCspFetch(),
  });

  const captureHaltError = async (run: () => Promise<unknown>): Promise<DeployHalt> => {
    try {
      await run();
    } catch (error) {
      if (error instanceof DeployHalt) return error;
      throw error;
    }
    throw new Error("expected DeployHalt, call succeeded");
  };

  test("prep writes build_env to worker.build_env in the project deploy config", async () => {
    const fixture = await createFixture("build-env-prep-write");
    await setBuildEnvInputs(fixture.prepHandoffPath, BUILD_ENV_NAMES);

    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect(config.worker.build_env).toEqual([...BUILD_ENV_NAMES]);
    expect(validateWithSchema(projectDeploySchema, config)).toBe(true);
  });

  test("prep without build_env writes the same config as a build_env input stripped of the key", async () => {
    const withFixture = await createFixture("build-env-prep-with");
    await setBuildEnvInputs(withFixture.prepHandoffPath, BUILD_ENV_NAMES);
    await runPrep(repoRelativePath(withFixture.prepHandoffPath));
    const withoutFixture = await createFixture("build-env-prep-without");
    await runPrep(repoRelativePath(withoutFixture.prepHandoffPath));

    const withConfig = load(await readFile(withFixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    const withoutConfig = load(await readFile(withoutFixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    expect("build_env" in withoutConfig.worker).toBe(false);
    const withStripped = JSON.parse(JSON.stringify(withConfig)) as ProjectDeployConfig;
    delete withStripped.worker.build_env;
    expect(withStripped).toEqual(withoutConfig);
    expect(validateWithSchema(projectDeploySchema, withoutConfig)).toBe(true);
  });

  test("deploy handoff schema accepts valid build_env names and an empty list", async () => {
    const handoff = JSON.parse(await readFile((await createFixture("build-env-schema-valid")).prepHandoffPath, "utf8")) as Record<string, unknown>;
    const inputs = handoff.inputs as Record<string, unknown>;
    inputs.build_env = [...BUILD_ENV_NAMES];
    expect(validateWithSchema(deployHandoffSchema, handoff)).toBe(true);
    inputs.build_env = [];
    expect(validateWithSchema(deployHandoffSchema, handoff)).toBe(true);
  });

  test("deploy handoff schema refuses SITE, BUN_VERSION, off-pattern and repeated build_env names", async () => {
    const handoff = JSON.parse(await readFile((await createFixture("build-env-schema-refused")).prepHandoffPath, "utf8")) as Record<string, unknown>;
    const inputs = handoff.inputs as Record<string, unknown>;
    for (const refused of [["SITE"], ["BUN_VERSION"], ["not-valid-name"], ["1ABC"], ["VALID_NAME", "VALID_NAME"]]) {
      inputs.build_env = refused;
      expect(validateWithSchema(deployHandoffSchema, handoff), `build_env ${JSON.stringify(refused)} must be refused`).toBe(false);
    }
  });

  test("bring_up sends declared names secret on production beside SITE and on preview before the first build, and re-sends them on rerun", async () => {
    const fixture = await createFixture("build-env-bring-up-patch");
    const requests = await prepareStaticBuildEnvFixture(fixture, BUILD_ENV_NAMES);
    process.env.SHOPIFY_STOREFRONT_TOKEN = "shpat-fixture";
    process.env.PUBLIC_STOREFRONT_DOMAIN = "store.example.test";
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const patches = envPatches(requests);
    const firstBuildIndex = requests.findIndex((request) => request.method === "POST" && request.url.endsWith("/builds/triggers/production-trigger-1/builds"));
    const productionPatch = patches.find((request) => request.url.includes("/builds/triggers/production-trigger-1/"));
    const previewPatch = patches.find((request) => request.url.includes("/builds/triggers/preview-trigger-1/"));
    expect(patches).toHaveLength(2);
    expect(productionPatch, "expected one production environment PATCH").toBeDefined();
    expect(previewPatch, "expected one preview environment PATCH").toBeDefined();
    expect(firstBuildIndex).toBeGreaterThan(-1);
    expect(requests.indexOf(productionPatch!)).toBeLessThan(firstBuildIndex);
    expect(requests.indexOf(previewPatch!)).toBeLessThan(firstBuildIndex);
    expect(parsedBody(productionPatch!)).toEqual({
      SITE: { value: "https://www.example.test", is_secret: false },
      SHOPIFY_STOREFRONT_TOKEN: { value: "shpat-fixture", is_secret: true },
      PUBLIC_STOREFRONT_DOMAIN: { value: "store.example.test", is_secret: true },
    });
    expect(parsedBody(previewPatch!)).toEqual({
      SHOPIFY_STOREFRONT_TOKEN: { value: "shpat-fixture", is_secret: true },
      PUBLIC_STOREFRONT_DOMAIN: { value: "store.example.test", is_secret: true },
    });

    const rerunStartIndex = requests.length;
    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const rerunRequests = requests.slice(rerunStartIndex);
    const rerunPatches = envPatches(rerunRequests);
    const rerunBuildIndex = rerunRequests.findIndex((request) => request.method === "POST" && request.url.endsWith("/builds/triggers/production-trigger-1/builds"));
    expect(rerunPatches).toHaveLength(2);
    expect(rerunBuildIndex).toBeGreaterThan(-1);
    for (const patch of patches) {
      const resentPatch = rerunPatches.find((request) => request.url === patch.url);
      expect(resentPatch).toBeDefined();
      expect(parsedBody(resentPatch!)).toEqual(parsedBody(patch));
      expect(rerunRequests.indexOf(resentPatch!)).toBeLessThan(rerunBuildIndex);
    }
    expect(requests.filter((request) => request.method === "POST" && request.url.endsWith("/builds/triggers"))).toHaveLength(2);
  });

  test("bring_up with no declared names patches SITE only and never touches the preview environment", async () => {
    const fixture = await createFixture("build-env-absent-patch");
    const requests = await prepareStaticBuildEnvFixture(fixture, undefined);
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const patches = envPatches(requests);
    expect(requests.filter((request) => request.url.includes("/builds/triggers/preview-trigger-1/environment_variables"))).toHaveLength(0);
    expect(patches).toHaveLength(1);
    expect(patches[0].url).toContain("/builds/triggers/production-trigger-1/");
    expect(parsedBody(patches[0])).toEqual({ SITE: { value: "https://www.example.test", is_secret: false } });
  });

  test("bring_up with build_env empty patches SITE only and never touches the preview environment", async () => {
    const fixture = await createFixture("build-env-empty-patch");
    const requests = await prepareStaticBuildEnvFixture(fixture, []);
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const patches = envPatches(requests);
    expect(requests.filter((request) => request.url.includes("/builds/triggers/preview-trigger-1/environment_variables"))).toHaveLength(0);
    expect(patches).toHaveLength(1);
    expect(patches[0].url).toContain("/builds/triggers/production-trigger-1/");
    expect(parsedBody(patches[0])).toEqual({ SITE: { value: "https://www.example.test", is_secret: false } });
  });

  test("bring_up halts MISSING_ENV before any Cloudflare mutation or wrangler call when a declared value is absent", async () => {
    const fixture = await createFixture("build-env-missing-static");
    const requests = await prepareStaticBuildEnvFixture(fixture, ["MISSING_BUILD_VAR"]);
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);
    const remote = await bareRemoteFor(fixture);

    const error = await captureHaltError(() => runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)));

    expect(error).toMatchObject({ code: "MISSING_ENV" });
    expect(error.message).toContain("MISSING_BUILD_VAR");
    expect(requests.filter((request) => request.method !== "GET")).toHaveLength(0);
    expect(spawnedCmds).toHaveLength(0);
    expect(existsSync(path.join(fixture.logsDir, "workers-deploy-error.json"))).toBe(true);
  });

  test("emdash go-live halts MISSING_ENV before any Cloudflare mutation or wrangler call when a declared value is absent", async () => {
    const fixture = await createFixture("build-env-missing-emdash-golive");
    await prepareEmdashBuildEnvGoLiveFixture(fixture, ["MISSING_BUILD_VAR"]);
    const requests: CloudflareRequest[] = [];
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
      requests.push({ method: init?.method ?? "GET", url: String(input), body: init?.body === undefined ? null : String(init.body) });
      throw new Error("unexpected fetch after MISSING_ENV");
    });
    const spawnedCmds: string[][] = [];
    await installUploadSpawnStub(spawnedCmds);

    const error = await captureHaltError(() => runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), emdashGoLiveRealTransportDeps()));

    expect(error).toMatchObject({ code: "MISSING_ENV" });
    expect(error.message).toContain("MISSING_BUILD_VAR");
    expect(requests).toHaveLength(0);
    expect(spawnedCmds).toHaveLength(0);
  });

  test("dry-run bring_up with declared names absent completes as today", async () => {
    const fixture = await createFixture("build-env-dry-run");
    await setBuildEnvInputs(fixture.prepHandoffPath, ["MISSING_BUILD_VAR"]);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));

    const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath)) as { dry_run: boolean; first_build_status: string };

    expect(evidence.dry_run).toBe(true);
    expect(evidence.first_build_status).toBe("success");
  });

  test("unconfirmed emdash go-live with declared names absent completes as today", async () => {
    const fixture = await createFixture("build-env-unconfirmed-golive");
    await prepareEmdashBuildEnvGoLiveFixture(fixture, ["MISSING_BUILD_VAR"]);
    const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { confirm_cutover?: boolean } };
    handoff.inputs.confirm_cutover = false;
    await writeJson(fixture.goLiveHandoffPath, handoff);
    const requests: CloudflareRequest[] = [];
    installEmdashCfChain(requests);

    const evidence = await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), emdashGoLiveRealTransportDeps()) as GoLiveEvidence;

    expect(evidence.liveness_check).toMatchObject({ skipped: true });
    expect(evidence.custom_domain_results.every((entry) => entry.status === "planned_cutover_not_confirmed")).toBe(true);
  });

  test("an echoed declared value appears in no deploy artifact raw or JSON-escaped", async () => {
    const fixture = await createFixture("build-env-redaction");
    const secretValue = 'shp"a\\b';
    const echoRaw = `upstream rejected variable value ${secretValue} for key SHOPIFY_STOREFRONT_TOKEN`;
    const echoEscaped = JSON.stringify({ errors: [{ code: 1, message: `bad value ${secretValue}` }] });
    const requests = await prepareStaticBuildEnvFixture(fixture, ["SHOPIFY_STOREFRONT_TOKEN"]);
    process.env.SHOPIFY_STOREFRONT_TOKEN = secretValue;
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);
    const baseFetch = globalThis.fetch;
    globalThis.fetch = fixtureFetch(async (input: FetchInput, init?: FetchInit) => {
      if (String(input).includes("/environment_variables") && (init?.method ?? "GET") === "PATCH") {
        return new Response(`${echoRaw} ${echoEscaped}`, { status: 500 });
      }
      return baseFetch(input, init);
    });

    const error = await captureHaltError(() => runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote)));

    expect(error).toMatchObject({ code: "BUILDS_TRIGGER_FAILED" });
    const escaped = JSON.stringify(secretValue).slice(1, -1);
    const scanText = (label: string, text: string): void => {
      expect(text.includes(secretValue), `${label} leaks the raw declared value`).toBe(false);
      expect(text.includes(escaped), `${label} leaks the JSON-escaped declared value`).toBe(false);
    };
    scanText("halt message", error.message);
    const errorText = await readFile(path.join(fixture.logsDir, "workers-deploy-error.json"), "utf8");
    scanText("workers-deploy-error.json", errorText);
    scanText("dispatch log", await readFile(path.join(fixture.logsDir, "bring-up.log"), "utf8"));
    scanText("deploy.yaml", await readFile(fixture.projectConfigPath, "utf8"));
    scanText("wrangler.jsonc", await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8"));
    expect(existsSync(path.join(fixture.logsDir, "workers-bring-up.json"))).toBe(false);
    expect(requests.length).toBeGreaterThan(0);
  });

  test("emdash bring_up sends declared names secret in the same production PATCH as SITE and BUN_VERSION before the first build", async () => {
    const fixture = await createFixture("build-env-emdash-bring-up");
    await writeEmdashPrepHandoff(fixture);
    await setBuildEnvInputs(fixture.prepHandoffPath, BUILD_ENV_NAMES);
    await writeEmdashWorkerEntry(fixture.projectRoot);
    await runPrep(repoRelativePath(fixture.prepHandoffPath));
    await writeEmdashDeployedReceipt(fixture.projectRoot);
    await writeEmdashRegistry(fixture);
    const config = load(await readFile(fixture.projectConfigPath, "utf8")) as ProjectDeployConfig;
    config.builds = { ...config.builds, repo_connection_uuid: "repo-connection-1", production_trigger_uuid: "production-trigger-1", preview_trigger_uuid: "preview-trigger-1" };
    await writeYaml(fixture.projectConfigPath, config);
    const bringUpHandoff = JSON.parse(await readFile(fixture.bringUpHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
    delete bringUpHandoff.inputs.dry_run;
    await writeJson(fixture.bringUpHandoffPath, bringUpHandoff);
    setEmdashEnv();
    process.env.SHOPIFY_STOREFRONT_TOKEN = "shpat-fixture";
    process.env.PUBLIC_STOREFRONT_DOMAIN = "store.example.test";
    const requests: CloudflareRequest[] = [];
    installEmdashCfChain(requests);
    const state: EmdashFakeState = { d1Created: true, kvCreated: true, r2Created: true };
    await installEmdashSpawnStub(state, []);
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), {
      createCfRestClient: (account, dryRun) => createCfRestClient(account, dryRun),
      resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
      commitExactFiles: async () => "commit-sha-1",
      pushProductionBranch: async () => true,
      verifyRemoteProductionCommit: async () => true,
    });

    const patches = envPatches(requests);
    const productionPatch = patches.find((request) => request.url.includes("/builds/triggers/production-trigger-1/"));
    expect(productionPatch, "expected exactly one production environment PATCH").toBeDefined();
    expect(patches).toHaveLength(1);
    const patchBody = parsedBody(productionPatch!);
    expect(patchBody.SITE).toEqual({ value: "https://fixture-site.tamdoma.workers.dev", is_secret: false });
    expect(typeof patchBody.BUN_VERSION?.value).toBe("string");
    expect((patchBody.BUN_VERSION?.value ?? "").length).toBeGreaterThan(0);
    expect(patchBody.BUN_VERSION?.is_secret).toBe(false);
    expect(patchBody.SHOPIFY_STOREFRONT_TOKEN).toEqual({ value: "shpat-fixture", is_secret: true });
    expect(patchBody.PUBLIC_STOREFRONT_DOMAIN).toEqual({ value: "store.example.test", is_secret: true });
    expect(Object.keys(patchBody).sort()).toEqual(["BUN_VERSION", "PUBLIC_STOREFRONT_DOMAIN", "SHOPIFY_STOREFRONT_TOKEN", "SITE"]);
    const firstBuildIndex = requests.findIndex((request) => request.method === "POST" && /\/builds\/triggers\/[^/]+\/builds$/.test(request.url));
    expect(firstBuildIndex).toBeGreaterThan(-1);
    expect(requests.indexOf(productionPatch!)).toBeLessThan(firstBuildIndex);
  });

  test("confirmed emdash go-live sends declared names secret in the production PATCH before the build", async () => {
    const fixture = await createFixture("build-env-emdash-golive-patch");
    await prepareEmdashBuildEnvGoLiveFixture(fixture, BUILD_ENV_NAMES);
    process.env.SHOPIFY_STOREFRONT_TOKEN = "shpat-fixture";
    process.env.PUBLIC_STOREFRONT_DOMAIN = "store.example.test";
    const requests: CloudflareRequest[] = [];
    installEmdashCfChain(requests, { siteUrl: "https://www.example.test" });
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    await runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), emdashGoLiveRealTransportDeps());

    const patches = envPatches(requests);
    expect(patches).toHaveLength(1);
    const productionPatch = patches[0];
    expect(productionPatch.url).toContain("/builds/triggers/production-trigger-1/");
    const body = parsedBody(productionPatch);
    expect(body.SITE).toEqual({ value: "https://www.example.test", is_secret: false });
    expect(body.BUN_VERSION?.is_secret).toBe(false);
    expect(body.SHOPIFY_STOREFRONT_TOKEN).toEqual({ value: "shpat-fixture", is_secret: true });
    expect(body.PUBLIC_STOREFRONT_DOMAIN).toEqual({ value: "store.example.test", is_secret: true });
    const firstBuildIndex = requests.findIndex((request) => request.method === "POST" && /\/builds\/triggers\/[^/]+\/builds$/.test(request.url));
    expect(firstBuildIndex).toBeGreaterThan(-1);
    expect(requests.indexOf(productionPatch)).toBeLessThan(firstBuildIndex);
  });

  test.each(["SITE", "BUN_VERSION"] as const)("confirmed emdash go-live halts before the build when %s reads back incorrectly", async (variable: "SITE" | "BUN_VERSION"): Promise<void> => {
    const fixture = await createFixture("build-env-emdash-golive-readback");
    await prepareEmdashBuildEnvGoLiveFixture(fixture, BUILD_ENV_NAMES);
    process.env.SHOPIFY_STOREFRONT_TOKEN = "shpat-fixture";
    process.env.PUBLIC_STOREFRONT_DOMAIN = "store.example.test";
    const requests: CloudflareRequest[] = [];
    installEmdashCfChain(requests, {
      mismatchedTriggerVariable: variable,
      siteUrl: "https://www.example.test",
    });

    const error = await captureHaltError(() => runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), emdashGoLiveRealTransportDeps()));

    expect(error).toMatchObject({ code: "BUILDS_TRIGGER_FAILED", context: { env_var: variable } });
    expect(requests.filter((request) => request.method === "POST" && /\/builds\/triggers\/[^/]+\/builds$/.test(request.url))).toHaveLength(0);
  });

  test("confirmed emdash go-live restores deleted DNS records and starts no build when the variables PATCH is rejected", async () => {
    const fixture = await createFixture("build-env-emdash-golive-patch-reject");
    await prepareEmdashBuildEnvGoLiveFixture(fixture, BUILD_ENV_NAMES);
    process.env.SHOPIFY_STOREFRONT_TOKEN = "shpat-fixture";
    process.env.PUBLIC_STOREFRONT_DOMAIN = "store.example.test";
    const staleRecord: DnsRecord = { id: "dns-stale-1", name: "www.example.test", type: "A", content: "203.0.113.99", proxied: true, ttl: 300 };
    const requests: CloudflareRequest[] = [];
    installEmdashCfChain(requests, {
      patchFailureBody: JSON.stringify({ success: false, errors: [{ code: 1, message: "rejected" }], result: {} }),
      dnsRows: [staleRecord],
      siteUrl: "https://www.example.test",
    });
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const error = await captureHaltError(() => runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), emdashGoLiveRealTransportDeps()));

    expect(error).toMatchObject({ code: "BUILDS_TRIGGER_FAILED" });
    const deletes = requests.filter((request) => request.method === "DELETE" && request.url.includes("/dns_records"));
    const recreates = requests.filter((request) => request.method === "POST" && request.url.includes("/dns_records"));
    expect(deletes).toHaveLength(1);
    expect(recreates).toHaveLength(1);
    expect(requests.indexOf(deletes[0])).toBeLessThan(requests.indexOf(recreates[0]));
    expect(JSON.parse(recreates[0].body ?? "{}")).toMatchObject({ type: "A", content: "203.0.113.99", name: "www.example.test" });
    expect(requests.filter((request) => request.method === "POST" && /\/builds\/triggers\/[^/]+\/builds$/.test(request.url))).toHaveLength(0);
  });

  // F1 reproduction: the PATCH exhausted its 429 retries; criterion 4's
  // rejected-PATCH contract still holds — BUILDS_TRIGGER_FAILED, restored DNS,
  // no build. Red on the unfixed head as CF_API_RATE_LIMIT_EXCEEDED with no restore.
  test("confirmed emdash go-live restores deleted DNS records and starts no build when the variables PATCH exhausts 429 retries", async () => {
    const fixture = await createFixture("build-env-emdash-golive-patch-429");
    await prepareEmdashBuildEnvGoLiveFixture(fixture, BUILD_ENV_NAMES);
    process.env.SHOPIFY_STOREFRONT_TOKEN = "shpat-fixture";
    process.env.PUBLIC_STOREFRONT_DOMAIN = "store.example.test";
    const staleRecord: DnsRecord = { id: "dns-stale-1", name: "www.example.test", type: "A", content: "203.0.113.99", proxied: true, ttl: 300 };
    const requests: CloudflareRequest[] = [];
    installEmdashCfChain(requests, {
      patchFailureBody: "rate limited",
      patchFailureStatus: 429,
      dnsRows: [staleRecord],
      siteUrl: "https://www.example.test",
    });
    Bun.sleep = (async () => {}) as typeof Bun.sleep;

    const error = await captureHaltError(() => runGoLive(repoRelativePath(fixture.goLiveHandoffPath), readinessDependencies(), emdashGoLiveRealTransportDeps()));

    expect(error).toMatchObject({ code: "BUILDS_TRIGGER_FAILED" });
    const patchAttempts = requests.filter((request) => request.method === "PATCH" && request.url.includes("/environment_variables"));
    expect(patchAttempts.length).toBeGreaterThan(1);
    const deletes = requests.filter((request) => request.method === "DELETE" && request.url.includes("/dns_records"));
    const recreates = requests.filter((request) => request.method === "POST" && request.url.includes("/dns_records"));
    expect(deletes).toHaveLength(1);
    expect(recreates).toHaveLength(1);
    expect(requests.indexOf(deletes[0])).toBeLessThan(requests.indexOf(recreates[0]));
    expect(JSON.parse(recreates[0].body ?? "{}")).toMatchObject({ type: "A", content: "203.0.113.99", name: "www.example.test" });
    expect(requests.filter((request) => request.method === "POST" && /\/builds\/triggers\/[^/]+\/builds$/.test(request.url))).toHaveLength(0);
  });

  // F2 reproduction: `__proto__` passes the criterion-1 name rule and a real
  // launching process can carry it in the environment, so the product must send
  // it like any other declared name. Red on the unfixed head: the plain-object
  // accumulator assignment hits the inherited setter and the key never appears
  // in either PATCH. The env replacement copies the real environment into a
  // null-prototype object, reproducing the launch-time condition in-process.
  test("bring_up sends the schema-accepted __proto__ build_env name as a secret on both triggers", async () => {
    const fixture = await createFixture("build-env-proto-key");
    const requests = await prepareStaticBuildEnvFixture(fixture, ["__proto__"]);
    const envCopy = Object.assign(Object.create(null) as Record<string, string | undefined>, process.env);
    Object.defineProperty(envCopy, "__proto__", { value: "proto-build-value", enumerable: true, configurable: true, writable: true });
    process.env = envCopy;
    await installUploadSpawnStub();
    const remote = await bareRemoteFor(fixture);

    await runBringUp(repoRelativePath(fixture.bringUpHandoffPath), bringUpRemoteDeps(remote));

    const productionPatch = envPatches(requests).find((request) => request.url.includes("/builds/triggers/production-trigger-1/"));
    const previewPatch = envPatches(requests).find((request) => request.url.includes("/builds/triggers/preview-trigger-1/"));
    expect(productionPatch, "expected the production environment PATCH").toBeDefined();
    expect(previewPatch, "expected the preview environment PATCH").toBeDefined();
    for (const patch of [productionPatch!, previewPatch!]) {
      const body = parsedBody(patch);
      expect(Object.prototype.hasOwnProperty.call(body, "__proto__"), `${patch.url} must carry the __proto__ key`).toBe(true);
      expect(body["__proto__" as keyof typeof body]).toEqual({ value: "proto-build-value", is_secret: true });
    }
  });
});

test("emdash dry-run bring_up with declared names absent keeps today's calls", async () => {
  const fixture = await createFixture("build-env-emdash-dry-run");
  await writeEmdashPrepHandoff(fixture);
  const prepHandoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: Record<string, unknown> };
  prepHandoff.inputs.build_env = ["MISSING_BUILD_VAR"];
  await writeJson(fixture.prepHandoffPath, prepHandoff);
  await writeEmdashWorkerEntry(fixture.projectRoot);
  await runPrep(repoRelativePath(fixture.prepHandoffPath));

  const evidence = await runBringUp(repoRelativePath(fixture.bringUpHandoffPath)) as { dry_run: boolean; first_build_status: string };

  expect(evidence.dry_run).toBe(true);
  expect(evidence.first_build_status).toBe("success");
});
