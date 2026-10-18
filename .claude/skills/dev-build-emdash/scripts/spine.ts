#!/usr/bin/env bun
/**
 * spine.ts -- run the emdash-conversion spine stages on a scratch copy of
 * the kit fixture project.
 *
 * Usage:
 *   bun scripts/spine.ts [--scratch-root <dir>] [--report <path>]
 *     [--break-fill-seed-collection <slug>]
 *
 * Stage 1 "conversion" runs the six convert scripts (write-profile,
 * build-seed, fill-local, crawl-compare, run-gates, export) on a scratch
 * copy of test/fixture, all real. Stage 2 "gated-launch" runs runLaunch
 * (scripts/launch-core.ts) against a second local EmDash under a new
 * local ID on a localhost origin, with the real headless-Chromium
 * claimSetup and the real runSiteImport. The L4 calls (runEmdashPreflight,
 * runPrep, runBringUp) and L5 calls (openGate, proveGate, closeGate) replay
 * the r10 recordings in test/recordings/emdash-launch/, each recorded with
 * date, deployed emdash version and capture command. Stage 3
 * "content-fixes" runs real plan/apply/menu/setting fixes in-process
 * against the stage 2 site, verifies the receipt, and proves each fix
 * on the served page. Stage 4 "launch-checks" runs verifyFirstBoot checks
 * 1, 4, 5 and the admin sign-in of check 6 live on the stage 2 site; checks
 * 2 and 3 replay the recorded deployed crawl and cache responses.
 *
 * Writes spine-report.json (default: next to the scratch copy) holding
 * {stages: [{name, owner, mode: "real" | "recorded", source}]}; a stage is
 * "recorded" when any of its calls replays a recording, and its source
 * names each replay's recording file. A failed stage also carries its
 * error. Prints the report path. Exits non-zero on any failed stage naming
 * it. The committed fixture is never touched; copyFixture refuses scratch
 * roots inside a git repo.
 *
 * --break-fill-seed-collection <slug> removes that collection (and its
 * content) from .emdash/seed.json between build-seed and fill-local, so
 * the dev-bypass manifest lacks a collection seed/seed.json requires and
 * fill-local fails MANIFEST_COLLECTION_MISSING. Exists for the non-zero
 * path proof; a production run never passes it.
 *
 * Failure codes: USAGE, SPINE_STEP_FAILED. Anything else is SPINE_FAILED.
 */

import { readFileSync } from "node:fs";
import { readPublishedBuild } from "../../dev-build-astro/scripts/lib/dist-dir.js";
import { mkdir, readFile, symlink, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { copyFixture, freePort } from "../test/helpers/index";
import { repoRoot } from "../../_shared/libraries/repo-paths";
import { renderLocalWranglerConfig } from "../../dev-build-astro/kit/emdash/local-dev";

import type {
  AccessCredentials,
  GateClosure,
  GatePlan,
  GateProof,
  GateRecord,
} from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { EmdashPreflightEvidence } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { runSiteImport, type ImportReceipt, type RunSiteImportInput } from "./import";
import { runLaunch, type LaunchDeps, type LaunchJson } from "./launch-core";
import { openAdminSession } from "./admin-session";
import { verifyFirstBoot, type FirstBootFinding, type OpenSessionFn } from "./verify-first-boot";
import {
  applyContentFix,
  planContentFixes,
  proveServedPage,
  writeMenuItem,
  writeSiteSetting,
  type ServedPageProof,
} from "./content-update";
import { verifyContentFixReceipt, type ContentFixReceipt, type ContentFixReceiptItem } from "./verify-content-fix-receipt";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const SCRIPT_DIR = HERE;
const FIXTURE_NAME = "fixture";
const POLL_TIMEOUT_MS = 180000;
const POLL_INTERVAL_MS = 2000;

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

export interface ConversionOutput {
  kind: "conversion";
  packagePath: string;
  entryIdsPath: string;
  pageEntryMapPath: string;
  receiptPath: string;
}

export interface GatedLaunchOutput {
  kind: "gated-launch";
  siteUrl: string;
  token: string;
  receipt: ImportReceipt;
}

export interface ContentFixesOutput {
  kind: "content-fixes";
  siteUrl: string;
  receipt: ContentFixReceipt;
}

export interface LaunchChecksOutput {
  kind: "launch-checks";
}

export type StageMode = "real" | "recorded";

export type StageOutput = ConversionOutput | GatedLaunchOutput | ContentFixesOutput | LaunchChecksOutput;

const CONTENT_FIX_PROOF_TIMEOUT_MS = 30000;
const CONTENT_FIX_DATA_NEW = "Spine Intro Heading Fixed";
const CONTENT_FIX_SEO_NEW = "Spine Home SEO Title Fixed";

export interface SpineContext {
  projectDir: string;
  breakFillSeedCollection: string | null;
}

export interface StageRun {
  output: StageOutput;
  source: Record<string, unknown>;
  cleanup?: () => Promise<void>;
}

export interface SpineStage {
  name: string;
  owner: string;
  mode: StageMode;
  run: (input: StageOutput | null, ctx: SpineContext) => Promise<StageRun>;
}

interface StageReportEntry {
  name: string;
  owner: string;
  mode: StageMode;
  source: Record<string, unknown>;
  error?: string;
}

export interface SpineReport {
  stages: StageReportEntry[];
}

export interface RunSpineInput {
  scratchRoot: string;
  reportPath?: string;
  breakFillSeedCollection?: string;
}

export interface SpineResult {
  ok: boolean;
  report: SpineReport;
  reportPath: string;
  projectDir: string;
  scratchDir: string;
}

function scriptPath(name: string): string {
  return path.join(SCRIPT_DIR, name);
}

interface ConversionStep {
  name: string;
  argv: (projectDir: string) => string[];
}

export const CONVERSION_STEPS: ConversionStep[] = [
  {
    name: "write-profile",
    argv: (p) => [
      scriptPath("write-profile.ts"),
      "--project", p,
      "--deploy-config", path.join(p, "inputs", "deploy.yaml"),
      "--analytics-config", path.join(p, "inputs", "analytics-config.yaml"),
      "--registry", path.join(p, "inputs", "deploy-registry.json"),
      "--composition-maps", path.join(p, "inputs", "composition-maps"),
    ],
  },
  {
    name: "build-seed",
    argv: (p) => [
      scriptPath("build-seed.ts"),
      "--project", p,
      "--composition-maps", path.join(p, "inputs", "composition-maps"),
      "--redirect-map", path.join(p, "inputs", "approved-redirect-map.json"),
    ],
  },
  {
    name: "fill-local",
    argv: (p) => [scriptPath("fill-local.ts"), "--project", p],
  },
  {
    name: "crawl-compare",
    argv: (p) => [scriptPath("crawl-compare.ts"), "--project", p],
  },
  {
    name: "run-gates",
    argv: (p) => [
      scriptPath("run-gates.ts"),
      "--project", p,
      "--dist-root", (readPublishedBuild(p) as { built_root: string }).built_root,
      "--composition-maps-path", path.join(p, "inputs", "composition-maps"),
      "--analytics-config-path", path.join(p, "inputs", "analytics-config.yaml"),
    ],
  },
  {
    name: "export",
    argv: (p) => [scriptPath("export.ts"), "--project", p],
  },
];

/** Env vars the fixture registry names; set inert defaults when unset. */
function setFixtureEnvDefaults(): void {
  process.env["TEST_EMDASH_FOOTER_LABEL"] ??= "Spine Footer";
  process.env["TEST_EMDASH_SENDER_DOMAIN"] ??= "mail.spine.invalid";
  process.env["TEST_CF_ACCOUNT_ID"] ??= "spine-inert-account-id";
  process.env["TEST_CF_API_TOKEN"] ??= "spine-inert-api-token";
}

function runStep(name: string, argv: string[]): void {
  const proc = Bun.spawnSync([process.execPath, ...argv], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  if (proc.exitCode !== 0) {
    // stdout first, stderr last: the step's own coded error is chronologically
    // last, and a long vite stdout tail must not slice it away.
    const stdoutTail = proc.stdout.toString().trim().split("\n").slice(-20).join("\n");
    const stderrTail = proc.stderr.toString().trim().split("\n").slice(-10).join("\n");
    throw new CodedError("SPINE_STEP_FAILED", name + " exited " + String(proc.exitCode) + ": " + (stdoutTail + "\n" + stderrTail).trim());
  }
  console.log("spine: " + name + " ok");
}

/** Remove one collection and its content from the fill seed (test break). */
async function breakFillSeed(projectDir: string, slug: string): Promise<void> {
  const fillSeedPath = path.join(projectDir, ".emdash", "seed.json");
  const seed = JSON.parse(readFileSync(fillSeedPath, "utf8")) as {
    collections: Array<{ slug: string }>;
    content: Record<string, unknown>;
  };
  seed.collections = seed.collections.filter((c) => c.slug !== slug);
  delete seed.content[slug];
  await writeFile(fillSeedPath, JSON.stringify(seed, null, 2) + "\n");
}

async function pollOrigin(origin: string): Promise<void> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  for (;;) {
    try {
      await fetch(origin + "/");
      return;
    } catch {
      // not up yet
    }
    if (Date.now() > deadline) {
      throw new CodedError("SPINE_FAILED", "local EmDash never answered at " + origin);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

function expectConversion(input: StageOutput | null): ConversionOutput {
  if (input === null || input.kind !== "conversion") {
    throw new CodedError("SPINE_FAILED", "gated-launch needs stage 1 conversion output");
  }
  return input;
}

function expectGatedLaunch(input: StageOutput | null): GatedLaunchOutput {
  if (input === null || input.kind !== "gated-launch") {
    throw new CodedError("SPINE_FAILED", "content-fixes needs stage 2 gated-launch output");
  }
  return input;
}

function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

function proofStrings(oldValue: unknown, newValue: unknown): { present: string[]; absent: string[] } {
  const present: string[] = [];
  if (typeof newValue === "string" && newValue !== "") present.push(newValue);
  else if (newValue !== null && newValue !== undefined) present.push(String(newValue));
  const absent: string[] = [];
  if (typeof oldValue === "string" && oldValue !== "" && oldValue !== newValue) absent.push(oldValue);
  return { present, absent };
}

async function runConversion(_input: StageOutput | null, ctx: SpineContext): Promise<StageRun> {
  const argvByStep: Record<string, string[]> = {};
  for (const step of CONVERSION_STEPS) {
    if (step.name === "fill-local" && ctx.breakFillSeedCollection !== null) {
      await breakFillSeed(ctx.projectDir, ctx.breakFillSeedCollection);
    }
    const argv = step.argv(ctx.projectDir);
    argvByStep[step.name] = argv;
    runStep(step.name, argv);
  }
  const emdashDir = path.join(ctx.projectDir, ".emdash");
  return {
    output: {
      kind: "conversion",
      packagePath: path.join(emdashDir, "site-package.emdash"),
      entryIdsPath: path.join(ctx.projectDir, "src", "emdash", "entry-ids.json"),
      pageEntryMapPath: path.join(ctx.projectDir, "page-entry-map.json"),
      receiptPath: path.join(emdashDir, "conversion-receipt.json"),
    },
    source: {
      fixture: ctx.projectDir,
      scripts: CONVERSION_STEPS.map((step) => argvByStep[step.name] as string[]),
    },
  };
}

const RECORDINGS_DIR = path.join(HERE, "..", "test", "recordings", "emdash-launch");
const RECORDINGS_REL = ".claude/skills/dev-build-emdash/test/recordings/emdash-launch";
const CLIENT_ENV_NAME = "spine-client.env";
const LAUNCH_EVIDENCE_REL = path.join(".emdash", "launch");
const ADMIN_EMAIL_ENV = "TEST_EMDASH_ADMIN_EMAIL";
const SLEEP_CAP_MS = 2000;

/** Token and admin passkey file, beside the project: a write inside the project root restarts the Vite dev server. */
function clientEnvPathFor(projectDir: string): string {
  return path.join(path.dirname(projectDir), CLIENT_ENV_NAME);
}

interface RecordingMeta {
  date: string;
  deployed_emdash: string;
  capture: string;
}

interface Recording<T> {
  file: string;
  meta: RecordingMeta;
  body: T;
}

interface ReplaySource {
  call: string;
  recording: string;
  date: string;
  deployedEmdash: string;
  capture: string;
}

interface L4PreflightFile extends RecordingMeta { output: EmdashPreflightEvidence }
interface L4PrepFile extends RecordingMeta { output: unknown }
interface L4BringupFile extends RecordingMeta { output: { worker_tag: string } }
interface L5GateFile extends RecordingMeta {
  record: GateRecord;
  launch_gate: { openedAt: string };
  launch_close: { closedAt: string };
}

interface RecordedResponse {
  path: string;
  status: number;
  cache_control: string;
  cf_cache_status: string;
  cache_tag: string | null;
  location?: string | null;
}
interface Check2CrawlCompareFile extends RecordingMeta {
  exit_code: number;
  stdout: string;
  compare_report: { routes: unknown[]; issues: unknown[] };
}
interface Check3CacheFile extends RecordingMeta {
  sequence: RecordedResponse[];
  cold_pairs: RecordedResponse[];
}

function loadRecording<T extends RecordingMeta>(file: string): Recording<T> {
  const body = JSON.parse(readFileSync(path.join(RECORDINGS_DIR, file), "utf8")) as T;
  return { file: RECORDINGS_REL + "/" + file, meta: { date: body.date, deployed_emdash: body.deployed_emdash, capture: body.capture }, body };
}

function replaySource<T>(call: string, recording: Recording<T>): ReplaySource {
  return { call, recording: recording.file, date: recording.meta.date, deployedEmdash: recording.meta.deployed_emdash, capture: recording.meta.capture };
}

/** Same as startLocalEmDash but on a localhost origin: WebAuthn refuses an IP address as RP ID. */
async function startLocalhostEmDash(input: { projectPath: string; port: number; localId: string }): Promise<{ origin: string; stop: () => Promise<void> }> {
  const origin = "http://localhost:" + String(input.port);
  const emdashDir = path.join(input.projectPath, ".emdash");
  const configPath = path.join(emdashDir, "wrangler.local.jsonc");
  await mkdir(emdashDir, { recursive: true });
  const config = renderLocalWranglerConfig({ localId: input.localId, port: input.port });
  config.vars.EMDASH_SITE_URL = origin;
  await writeFile(configPath, JSON.stringify(config, null, 2) + "\n");
  Bun.spawn(["bunx", "astro", "dev", "--background", "--host", "127.0.0.1", "--port", String(input.port)], {
    cwd: input.projectPath,
    env: { ...process.env, EMDASH_LOCAL_WRANGLER_CONFIG: configPath, SITE: origin, EMDASH_SITE_URL: origin },
    stdout: "inherit",
    stderr: "inherit",
  });
  return {
    origin,
    stop: async (): Promise<void> => {
      const stopped = Bun.spawnSync(["bunx", "astro", "dev", "stop"], { cwd: input.projectPath });
      if (!stopped.success) throw new CodedError("SPINE_FAILED", "astro dev stop exited " + String(stopped.exitCode));
      await unlink(configPath);
    },
  };
}

interface LaunchReplay {
  deps: LaunchDeps;
  sources: ReplaySource[];
  claimedToken: () => string;
  importReceipt: () => ImportReceipt;
}

/** L4/L5 replay deps over the r10 recordings; claimSetup and runSiteImport stay real and are captured. */
function buildLaunchReplay(workerName: string, clientEnvPath: string): LaunchReplay {
  const preflight = loadRecording<L4PreflightFile>("l4-preflight.json");
  const prep = loadRecording<L4PrepFile>("l4-prep.json");
  const bringup = loadRecording<L4BringupFile>("l4-bringup.json");
  const gate = loadRecording<L5GateFile>("l5-gate.json");
  const recorded: GateRecord = gate.body.record;
  const recordedProve: GateProof = recorded.proofs.prove as GateProof;
  const recordedClose: GateClosure = recorded.proofs.close as GateClosure;
  const recordedPlan = recorded.plan as Extract<GatePlan, { kind: "worker" }>;
  let token: string | null = null;
  let receipt: ImportReceipt | null = null;
  const writeRecord = async (recordPath: string, record: GateRecord): Promise<void> => {
    await mkdir(path.dirname(recordPath), { recursive: true });
    await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
  };
  const client = {
    listWorkerScripts: async () => [{ id: workerName, tag: bringup.body.output.worker_tag }],
    getAccessApp: async (id: string) => ({
      id,
      destinations: [{ type: "worker", worker_id: recordedPlan.workerTag }],
      policies: [
        { name: "gate-admin", decision: "allow", include: [{ email: { email: recordedPlan.adminEmail } }] },
        { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: recorded.token_id } }] },
      ],
    }),
  } as unknown as CfRestClient;
  const deps: LaunchDeps = {
    runEmdashPreflight: async () => preflight.body.output,
    runPrep: async () => prep.body.output,
    runBringUp: async () => bringup.body.output,
    openGate: async (_client: CfRestClient, plan: GatePlan, recordPath: string) => {
      const record: GateRecord = { ...recorded, plan, proofs: { prove: null, close: null }, closed_at: null };
      await writeRecord(recordPath, record);
      const credentials: AccessCredentials = { clientId: "spine-replay-access-id", clientSecret: "spine-replay-access-secret" };
      return { record, credentials };
    },
    proveGate: async (record: GateRecord) => {
      record.proofs.prove = recordedProve;
      return recordedProve;
    },
    closeGate: async (_client: CfRestClient, record: GateRecord, recordPath: string) => {
      record.proofs.close = recordedClose;
      record.closed_at = recordedClose.closed_at;
      await writeRecord(recordPath, record);
      return recordedClose;
    },
    createCfRestClient: () => client,
    commitExactFiles: async () => "spine-replay-no-commit",
    // The scratch project is not a git repository, so the real listHeadFiles
    // (git ls-tree) cannot answer: the replay reports every removal tracked,
    // matching the no-commit stub beside it.
    listHeadFiles: async ({ files }: { project_root: string; files: string[] }) => files,
    sleep: (milliseconds: number) => Bun.sleep(Math.min(milliseconds, SLEEP_CAP_MS)),
    runSiteImport: async (input: RunSiteImportInput) => {
      receipt = await runSiteImport(input);
      return receipt;
    },
    claimSetup: async (siteUrl, headers, opts) => {
      const { claimSetup } = await import("./setup-claim.playwright");
      const claimed = await claimSetup(siteUrl, headers, { ...opts, clientEnvPath });
      token = claimed.token;
      return claimed;
    },
  };
  return {
    deps,
    sources: [
      replaySource("runEmdashPreflight", preflight),
      replaySource("runPrep", prep),
      replaySource("runBringUp", bringup),
      replaySource("openGate", gate),
      replaySource("proveGate", gate),
      replaySource("closeGate", gate),
    ],
    claimedToken: () => token as string,
    importReceipt: () => receipt as ImportReceipt,
  };
}

async function runGatedLaunch(input: StageOutput | null, ctx: SpineContext): Promise<StageRun> {
  const conversion = expectConversion(input);
  const projectConfigPath = path.join(ctx.projectDir, "inputs", "deploy.yaml");
  const workerName = (loadYaml(await readFile(projectConfigPath, "utf8")) as { worker: { name: string } }).worker.name;
  const replay = buildLaunchReplay(workerName, clientEnvPathFor(ctx.projectDir));
  const recordedAdminEmail: string = (loadRecording<L5GateFile>("l5-gate.json").body.record.plan as Extract<GatePlan, { kind: "worker" }>).adminEmail;
  const port = await freePort();
  const localId = "emdash-dst-" + Date.now().toString(36);
  const server = await startLocalhostEmDash({ projectPath: ctx.projectDir, port, localId });
  // runLaunch hands repo-relative paths to the deploy handoffs, so it sees the scratch project through a link under the repo's gitignored .temp.
  const linkPath = path.join(repoRoot(), ".temp", "spine-" + localId);
  const stop = async (): Promise<void> => {
    await server.stop();
    await unlink(linkPath);
  };
  try {
    await pollOrigin(server.origin);
    await mkdir(path.dirname(linkPath), { recursive: true });
    await symlink(ctx.projectDir, linkPath, "dir");
    const registryPath = path.join(linkPath, "inputs", "deploy-registry.json");
    const deployConfigPath = path.join(linkPath, "inputs", "deploy.yaml");
    const registry = JSON.parse(await readFile(registryPath, "utf8")) as { accounts: Array<{ emdash: Record<string, string> }> };
    for (const account of registry.accounts) account.emdash["admin_email_env"] = ADMIN_EMAIL_ENV;
    await writeFile(registryPath, JSON.stringify(registry, null, 2) + "\n");
    process.env[ADMIN_EMAIL_ENV] = recordedAdminEmail;
    const config = loadYaml(await readFile(deployConfigPath, "utf8")) as { worker: Record<string, unknown> };
    config.worker["workers_dev_url"] = server.origin;
    await writeFile(deployConfigPath, dumpYaml(config, { lineWidth: 120, noRefs: true }));
    const evidenceDir = path.join(linkPath, LAUNCH_EVIDENCE_REL);
    const { launchJsonPath } = await runLaunch(
      {
        projectRoot: linkPath,
        registryPath,
        deployConfigPath,
        evidenceDir,
        handoffDir: path.join(evidenceDir, "handoffs"),
        conversionReceiptPath: conversion.receiptPath,
      },
      replay.deps,
    );
    const launchJson = JSON.parse(await readFile(launchJsonPath, "utf8")) as LaunchJson;
    const receipt = replay.importReceipt();
    return {
      output: { kind: "gated-launch", siteUrl: server.origin, token: replay.claimedToken(), receipt },
      source: {
        fixture: ctx.projectDir,
        packagePath: conversion.packagePath,
        entryIdsPath: conversion.entryIdsPath,
        pageEntryMapPath: conversion.pageEntryMapPath,
        localId,
        siteUrl: server.origin,
        call: "runLaunch (scripts/launch-core.ts, module import) with real claimSetup (headless Chromium) and real runSiteImport (scripts/import.ts)",
        real: ["runLaunch guards", "claimSetup", "runSiteImport"],
        replays: replay.sources,
        launch: launchJson,
        receipt: {
          state: receipt.state,
          verification: receipt.verification,
          receiptDigestValid: receipt.receiptDigestValid,
          packageDigest: receipt.packageDigest,
          counts: receipt.counts,
          resolvedEntries: receipt.resolvedEntries,
        },
      },
      cleanup: stop,
    };
  } catch (error: unknown) {
    await stop();
    throw error;
  }
}

async function runContentFixes(input: StageOutput | null, ctx: SpineContext): Promise<StageRun> {
  const prev: GatedLaunchOutput = expectGatedLaunch(input);
  const siteUrl: string = prev.siteUrl;
  const token: string = prev.token;
  const base: string = siteBase(siteUrl);
  const entryMapPath: string = path.join(ctx.projectDir, "page-entry-map.json");
  process.env["EMDASH_TOKEN"] = token;
  try {
    const plannedItems: unknown[] = [];
    const receiptItems: ContentFixReceiptItem[] = [];
    const proofs: ServedPageProof[] = [];
    const fixRequests = [
      { dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: CONTENT_FIX_DATA_NEW },
      { dataPath: "src/data/pages/home.json", field: "seo.title", newValue: CONTENT_FIX_SEO_NEW },
    ];
    for (const fix of fixRequests) {
      const single = await planContentFixes({ siteUrl, entryMapPath, fixes: [fix] });
      if (single.items.length !== 1) {
        throw new CodedError("SPINE_FAILED", "content-fixes planned " + String(single.items.length) + " items, want 1");
      }
      const raw = single.items[0];
      if (raw === undefined) throw new CodedError("SPINE_FAILED", "content-fixes missing planned item");
      plannedItems.push(raw);
      const rec = raw as unknown as Record<string, unknown>;
      if (rec["owner"] !== "emdash" || "status" in rec) {
        throw new CodedError("SPINE_FAILED", "content-fixes plan item not approved emdash: " + JSON.stringify(rec));
      }
      const item = raw as unknown as { route: string; dataPath: string; field: string };
      const result = await applyContentFix(raw, siteUrl);
      if (result.status !== "applied") {
        const reason = (result as unknown as Record<string, unknown>)["reason"];
        throw new CodedError("SPINE_FAILED", "content-fixes apply returned " + String(reason));
      }
      const applied = result as unknown as { oldValue: unknown; newValue: unknown; dataPath: string; field: string; fieldPath: string; entryId: string; revAfterPublish: string; updatedAtOrRevisionId: string };
      const url: string = base + item.route;
      const expectStrings: { present: string[]; absent: string[] } = proofStrings(applied.oldValue, applied.newValue);
      const proof: ServedPageProof = await proveServedPage(url, expectStrings, CONTENT_FIX_PROOF_TIMEOUT_MS);
      if (proof.ok !== true) {
        throw new CodedError("SPINE_FAILED", "content-fixes proof failed for " + url);
      }
      proofs.push(proof);
      const last = proof.polls[proof.polls.length - 1];
      receiptItems.push({
        dataPath: applied.dataPath,
        field: applied.field,
        fieldPath: applied.fieldPath,
        status: "applied",
        entryId: applied.entryId,
        revAfterPublish: applied.revAfterPublish,
        updatedAtOrRevisionId: applied.updatedAtOrRevisionId,
        servedPageCheck: {
          url,
          present: expectStrings.present,
          absent: expectStrings.absent,
          cfCacheStatus: last?.cfCacheStatus ?? null,
          age: last?.age ?? null,
          ok: true,
        },
      });
    }
    const receipt: ContentFixReceipt = { items: receiptItems };
    verifyContentFixReceipt({ items: plannedItems }, receipt);
    const menuRes: Response = await fetch(base + "/_emdash/api/menus/primary", { headers: { Authorization: "Bearer " + token } });
    if (!menuRes.ok) {
      throw new CodedError("SPINE_FAILED", "content-fixes menu read returned " + String(menuRes.status));
    }
    const menuParsed = (await menuRes.json()) as { data: { items: Array<{ id: string; label: string }> } };
    const first = menuParsed.data.items[0];
    if (first === undefined || typeof first.id !== "string" || first.id === "" || typeof first.label !== "string") {
      throw new CodedError("SPINE_FAILED", "content-fixes primary menu has no item");
    }
    const menuOld: string = first.label;
    const menuNew: string = menuOld + " Spine";
    const menuResult = await writeMenuItem("primary", first.id, { label: menuOld }, { label: menuNew }, siteUrl);
    if (menuResult.status !== "applied") {
      throw new CodedError("SPINE_FAILED", "content-fixes menu write not applied");
    }
    const menuProof: ServedPageProof = await proveServedPage(base + "/", { present: [menuNew], absent: [] }, CONTENT_FIX_PROOF_TIMEOUT_MS);
    if (menuProof.ok !== true) {
      throw new CodedError("SPINE_FAILED", "content-fixes menu proof failed");
    }
    const setRes: Response = await fetch(base + "/_emdash/api/settings", { headers: { Authorization: "Bearer " + token } });
    if (!setRes.ok) {
      throw new CodedError("SPINE_FAILED", "content-fixes settings read returned " + String(setRes.status));
    }
    const setParsed = (await setRes.json()) as { data: Record<string, unknown> };
    const liveTitle: string = typeof setParsed.data["title"] === "string" ? (setParsed.data["title"] as string) : "";
    const settingNew: string = liveTitle === "" ? "Spine Site Title" : liveTitle + " Spine";
    const settingResult = await writeSiteSetting("title", liveTitle, settingNew, siteUrl);
    if (settingResult.status !== "applied") {
      throw new CodedError("SPINE_FAILED", "content-fixes setting write not applied");
    }
    const settingProof: ServedPageProof = await proveServedPage(base + "/", { present: [settingNew], absent: [] }, CONTENT_FIX_PROOF_TIMEOUT_MS);
    if (settingProof.ok !== true) {
      throw new CodedError("SPINE_FAILED", "content-fixes setting proof failed");
    }
    console.log("spine: content-fixes ok");
    return {
      output: { kind: "content-fixes", siteUrl, receipt },
      source: {
        fixture: ctx.projectDir,
        siteUrl,
        pageEntryMapPath: entryMapPath,
        call: "planContentFixes/applyContentFix/writeMenuItem/writeSiteSetting/proveServedPage (scripts/content-update.ts, module import) + verifyContentFixReceipt (scripts/verify-content-fix-receipt.ts, module import)",
        receipt,
        proofs,
        menu: { menu: "primary", itemId: first.id, oldValue: { label: menuOld }, newValue: { label: menuNew }, status: "applied", proof: menuProof },
        setting: { key: "title", oldValue: liveTitle, newValue: settingNew, status: "applied", proof: settingProof },
      },
    };
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
}

const LIVE_CHECKS: ReadonlySet<string> = new Set(["1", "4", "5", "6"]);
const CRON_TAIL_CODE = "FIRST_BOOT_CRON_MISSING";

/**
 * Check 2 spawn stand-in: replays the recorded result of the real crawl-compare run against the
 * deployed r10 site (live responses against its approved build). Nothing is compared locally, since
 * the recorded site and the spine fixture are different projects. A recording whose exit code
 * disagrees with its own compare report is rejected.
 */
function recordedCrawlSpawn(recording: Recording<Check2CrawlCompareFile>): (argv: string[]) => { exitCode: number; out: string } {
  return (): { exitCode: number; out: string } => {
    const report = recording.body.compare_report;
    const consistent = report.routes.length > 0 && (recording.body.exit_code === 0) === (report.issues.length === 0);
    return consistent
      ? { exitCode: recording.body.exit_code, out: recording.body.stdout }
      : { exitCode: 1, out: "recording " + recording.file + " is inconsistent: exit_code " + String(recording.body.exit_code) + ", routes " + String(report.routes.length) + ", issues " + String(report.issues.length) };
  };
}

/** Check 3 on the recorded edge: warm reads are 200, no-cache, untagged, HIT; each cold pair is MISS then HIT. */
function recordedCacheProblems(recording: Recording<Check3CacheFile>): string[] {
  const unhealthy = (row: RecordedResponse): boolean =>
    row.status !== 200 || !row.cache_control.toLowerCase().includes("no-cache") || row.cache_tag !== null;
  const warm = recording.body.sequence.flatMap((row): string[] =>
    unhealthy(row) || row.cf_cache_status !== "HIT" ? ["sequence " + row.path + " not a healthy HIT: " + JSON.stringify(row)] : []);
  const pairs = recording.body.cold_pairs;
  const cold = pairs.flatMap((first, index): string[] => {
    if (index % 2 === 1) return [];
    const second = pairs[index + 1];
    return second === undefined || first.path !== second.path || unhealthy(first) || unhealthy(second) || first.cf_cache_status !== "MISS" || second.cf_cache_status !== "HIT"
      ? ["cold pair " + first.path + " is not MISS then HIT"]
      : [];
  });
  return [...(recording.body.sequence.length === 0 || pairs.length === 0 ? ["recording has no sequence or cold pairs"] : []), ...warm, ...cold];
}

/** First browser visit to a Vite dev server re-optimizes dependencies and reloads the page; a throwaway visit absorbs that reload before the sign-in. */
const openAdminSessionOnWarmedDevServer: OpenSessionFn = async (siteUrl, opts) => {
  const { chromium } = await import("@playwright/test");
  const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
  const browser = await launchTestBrowser(chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
  try {
    const page = await browser.newPage();
    await page.goto(siteUrl.replace(/\/+$/, "") + "/", { waitUntil: "networkidle" });
  } finally {
    await browser.close();
  }
  return await openAdminSession(siteUrl, opts);
};

async function runLaunchChecks(input: StageOutput | null, ctx: SpineContext): Promise<StageRun> {
  if (input === null || input.kind !== "content-fixes") {
    throw new CodedError("SPINE_FAILED", "launch-checks needs stage 3 content-fixes output");
  }
  const crawl = loadRecording<Check2CrawlCompareFile>("check2-crawl-compare.json");
  const cache = loadRecording<Check3CacheFile>("check3-cache.json");
  const result = await verifyFirstBoot({
    siteUrl: input.siteUrl,
    projectRoot: ctx.projectDir,
    tailText: "",
    clientEnvPath: clientEnvPathFor(ctx.projectDir),
    spawnImpl: recordedCrawlSpawn(crawl),
    openSession: openAdminSessionOnWarmedDevServer,
  });
  // Check 3 on a local site have no Cloudflare edge; the recorded cache replay below owns that check. A local site has no cron tail.
  const failed: FirstBootFinding[] = result.findings.filter((finding) => (finding.check === "2" || LIVE_CHECKS.has(finding.check)) && finding.code !== CRON_TAIL_CODE);
  const cacheProblems = recordedCacheProblems(cache);
  if (failed.length > 0 || cacheProblems.length > 0) {
    throw new CodedError("SPINE_FAILED", "launch-checks failed: " + JSON.stringify({ findings: failed, cacheProblems }));
  }
  console.log("spine: launch-checks ok");
  return {
    output: { kind: "launch-checks" },
    source: {
      siteUrl: input.siteUrl,
      call: "verifyFirstBoot (scripts/verify-first-boot.ts, module import)",
      live: ["check 1", "check 4", "check 5", "check 6 admin sign-in (openAdminSession)"],
      recorded: [
        { check: "2", ...replaySource("recorded crawl-compare result", crawl), routes: crawl.body.compare_report.routes.length },
        { check: "3", ...replaySource("cache sequence and cold pairs", cache), sequence: cache.body.sequence.length, coldPairs: cache.body.cold_pairs.length },
      ],
      notRun: ["check 3 live (a local site has no Cloudflare edge)", "check 6 cron tail (a local site has no cron)"],
    },
  };
}

export const SPINE_STAGES: SpineStage[] = [
  { name: "conversion", owner: "emdash-conversion", mode: "real", run: runConversion },
  { name: "gated-launch", owner: "emdash-launch", mode: "recorded", run: runGatedLaunch },
  { name: "content-fixes", owner: "emdash-content-fixes", mode: "real", run: runContentFixes },
  { name: "launch-checks", owner: "emdash-launch", mode: "recorded", run: runLaunchChecks },
];

export async function runSpine(input: RunSpineInput): Promise<SpineResult> {
  setFixtureEnvDefaults();
  await mkdir(input.scratchRoot, { recursive: true });
  const projectDir = await copyFixture(FIXTURE_NAME, input.scratchRoot);
  const scratchDir = path.dirname(projectDir);
  const reportPath = input.reportPath ?? path.join(scratchDir, "spine-report.json");
  const ctx: SpineContext = {
    projectDir,
    breakFillSeedCollection: input.breakFillSeedCollection ?? null,
  };
  const report: SpineReport = { stages: [] };
  const cleanups: Array<() => Promise<void>> = [];
  let prev: StageOutput | null = null;
  let ok = true;
  try {
    for (const stage of SPINE_STAGES) {
      const ran = await stage.run(prev, ctx);
      prev = ran.output;
      if (ran.cleanup !== undefined) cleanups.push(ran.cleanup);
      report.stages.push({ name: stage.name, owner: stage.owner, mode: stage.mode, source: ran.source });
    }
  } catch (error: unknown) {
    ok = false;
    console.error(error instanceof Error ? error.stack : error);
    const failed = SPINE_STAGES[report.stages.length] as SpineStage;
    report.stages.push({
      name: failed.name,
      owner: failed.owner,
      mode: failed.mode,
      source: {},
      error: error instanceof Error ? error.message : String(error),
    });
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup();
  }
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
  return { ok, report, reportPath, projectDir, scratchDir };
}

interface CliArgs {
  scratchRoot: string;
  reportPath: string | null;
  breakFillSeedCollection: string | null;
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = { scratchRoot: os.tmpdir(), reportPath: null, breakFillSeedCollection: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    const takesValue = flag === "--scratch-root" || flag === "--report" || flag === "--break-fill-seed-collection";
    if (takesValue && next !== undefined && !next.startsWith("--")) {
      if (flag === "--scratch-root") args.scratchRoot = next;
      else if (flag === "--report") args.reportPath = next;
      else args.breakFillSeedCollection = next;
      i++;
    } else if (flag.startsWith("--scratch-root=")) {
      args.scratchRoot = flag.slice("--scratch-root=".length);
    } else if (flag.startsWith("--report=")) {
      args.reportPath = flag.slice("--report=".length);
    } else if (flag.startsWith("--break-fill-seed-collection=")) {
      args.breakFillSeedCollection = flag.slice("--break-fill-seed-collection=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  return args;
}

async function cliMain(): Promise<void> {
  const args = parseCliArgs(process.argv.slice(2));
  const result = await runSpine({
    scratchRoot: path.resolve(args.scratchRoot),
    ...(args.reportPath === null ? {} : { reportPath: path.resolve(args.reportPath) }),
    ...(args.breakFillSeedCollection === null ? {} : { breakFillSeedCollection: args.breakFillSeedCollection }),
  });
  if (!result.ok) {
    const failed = result.report.stages[result.report.stages.length - 1] as StageReportEntry;
    console.error("spine: stage " + JSON.stringify(failed.name) + " failed; report=" + result.reportPath);
    console.error(failed.error ?? "unknown error");
    process.exit(1);
  }
  console.log("spine: ok stages=" + String(result.report.stages.length) + " report=" + result.reportPath);
}

if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("SPINE_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
