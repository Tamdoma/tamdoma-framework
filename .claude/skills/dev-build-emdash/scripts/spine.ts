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
 * copy of test/fixture, all real. Stage 2 "local-import" runs the real
 * local-to-local import: a second local EmDash on the same converted
 * project under a new local ID (emdash-dst), a dev-bypass token with
 * content=0, then runSiteImport from scripts/import.ts. Stage 3
 * "content-fixes" runs real plan/apply/menu/setting fixes in-process
 * against the stage 2 site, verifies the receipt, and proves each fix
 * on the served page.
 *
 * Writes spine-report.json (default: next to the scratch copy) holding
 * {stages: [{name, owner, mode: "real", source}]}; a failed stage also
 * carries its error. Prints the report path. Exits non-zero on any failed
 * stage naming it. The committed fixture is never touched; copyFixture
 * refuses scratch roots inside a git repo.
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
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "../test/helpers/index";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { runSiteImport, type ImportReceipt } from "./import";
import {
  applyContentFix,
  planContentFixes,
  proveServedPage,
  writeMenuItem,
  writeSiteSetting,
  type ServedPageProof,
} from "./content-update";
import { verifyContentFixReceipt, type ContentFixReceipt, type ContentFixReceiptItem } from "./verify-content-fix-receipt";

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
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

export interface LocalImportOutput {
  kind: "local-import";
  siteUrl: string;
  token: string;
  receipt: ImportReceipt;
}

export interface ContentFixesOutput {
  kind: "content-fixes";
  siteUrl: string;
  receipt: ContentFixReceipt;
}

export type StageOutput = ConversionOutput | LocalImportOutput | ContentFixesOutput;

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
  run: (input: StageOutput | null, ctx: SpineContext) => Promise<StageRun>;
}

interface StageReportEntry {
  name: string;
  owner: string;
  mode: "real";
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

const CONVERSION_STEPS: ConversionStep[] = [
  {
    name: "write-profile",
    argv: (p) => [
      scriptPath("write-profile.ts"),
      "--project", p,
      "--deploy-config", path.join(p, "inputs", "deploy.yaml"),
      "--analytics-config", path.join(p, "inputs", "analytics-config.yaml"),
      "--registry", path.join(p, "inputs", "deploy-registry.json"),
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
}

function runStep(name: string, argv: string[]): void {
  const proc = Bun.spawnSync([process.execPath, ...argv], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  if (proc.exitCode !== 0) {
    const tail = (proc.stderr.toString() + "\n" + proc.stdout.toString())
      .trim()
      .split("\n")
      .slice(-30)
      .join("\n");
    throw new CodedError("SPINE_STEP_FAILED", name + " exited " + String(proc.exitCode) + ": " + tail);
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
    throw new CodedError("SPINE_FAILED", "local-import needs stage 1 conversion output");
  }
  return input;
}

function expectLocalImport(input: StageOutput | null): LocalImportOutput {
  if (input === null || input.kind !== "local-import") {
    throw new CodedError("SPINE_FAILED", "content-fixes needs stage 2 local-import output");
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

async function runLocalImport(input: StageOutput | null, ctx: SpineContext): Promise<StageRun> {
  const conversion = expectConversion(input);
  const port = await freePort();
  const localId = "emdash-dst-" + Date.now().toString(36);
  const server = await startLocalEmDash({ projectPath: ctx.projectDir, port, localId });
  const stop = async (): Promise<void> => { await server.stop(); };
  try {
    await pollOrigin(server.origin);
    const bypassUrl = server.origin + "/_emdash/api/setup/dev-bypass?token=1&content=0";
    const bypassRes = await fetch(bypassUrl);
    if (!bypassRes.ok) {
      throw new CodedError("SPINE_FAILED", "dev-bypass content=0 returned " + String(bypassRes.status));
    }
    const bypass = (await bypassRes.json()) as { data?: { token?: unknown } };
    const token = bypass.data?.token;
    if (typeof token !== "string" || token === "") {
      throw new CodedError("SPINE_FAILED", "dev-bypass returned no token");
    }
    const receipt = await runSiteImport({
      projectRoot: ctx.projectDir,
      siteUrl: server.origin,
      packagePath: conversion.packagePath,
      token,
    });
    return {
      output: { kind: "local-import", siteUrl: server.origin, token, receipt },
      source: {
        fixture: ctx.projectDir,
        packagePath: conversion.packagePath,
        entryIdsPath: conversion.entryIdsPath,
        pageEntryMapPath: conversion.pageEntryMapPath,
        localId,
        devBypass: bypassUrl,
        call: "runSiteImport (scripts/import.ts, module import)",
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
  const prev: LocalImportOutput = expectLocalImport(input);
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

export const SPINE_STAGES: SpineStage[] = [
  { name: "conversion", owner: "emdash-conversion", run: runConversion },
  { name: "local-import", owner: "emdash-conversion", run: runLocalImport },
  { name: "content-fixes", owner: "emdash-content-fixes", run: runContentFixes },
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
      report.stages.push({ name: stage.name, owner: stage.owner, mode: "real", source: ran.source });
    }
  } catch (error: unknown) {
    ok = false;
    const failed = SPINE_STAGES[report.stages.length] as SpineStage;
    report.stages.push({
      name: failed.name,
      owner: failed.owner,
      mode: "real",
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
