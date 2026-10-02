#!/usr/bin/env bun
/**
 * end-offer.ts -- end one offer on a launched EmDash hub through its REST API.
 *
 * Usage:
 *   bun end-offer.ts --project <path> --workspace <name> --offer <slug>
 *     --site-url <url> --evidence-dir <dir>
 *     --target <on_site:/path|off_site:https://url|gone> --confirm-ads-stopped
 *
 * The run redirects (301 on site, 301 off site through the Worker table and a
 * join deploy) or answers 410 for the offer path and each variant path, then
 * unpublishes every published entry of the offer collection and hides the
 * collection. No data is deleted. Every step is recorded in
 * <evidence-dir>/end-offer-receipt.json, a done step never runs again, and on
 * resume each recorded entry id is read back first: a missing id stops the run
 * with RECEIPT_DRIFT. endedChecks then writes ended-checks.json. The captures
 * of the hub's other routes are taken once, before the first write, and kept in
 * end-offer-captures-before.json. Both captures take each route in its own browser. The token comes from EMDASH_TOKEN and is
 * never printed. Without --confirm-ads-stopped the run throws ADS_NOT_CONFIRMED
 * before any request.
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { load as loadYaml } from "js-yaml";
import { readJsonFile, writeJsonAtomic } from "../../_shared/libraries/atomic-write";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import {
  matchWorkerRedirect,
  type WorkerRedirectRule,
  type WorkerRedirectTable,
} from "../../dev-build-astro/kit/emdash/worker-redirects";
import type { PrepHandoff, BringUpHandoff, ProjectDeployConfig } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { commitExactFiles, pushProductionBranch, resolveTransportRemote } from "../../dev-cf-workers-deploy/scripts/libraries/repo-provision";
import { captureSite, compareSites, type GateResult, type SiteCapture } from "../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import { createHubApi, deployConfigPath } from "./add-offer";
import { EmDashApiError, type CreateRedirectInput, type EmDashApi } from "./lib/emdash-api";
import { CodedError } from "./lib/offer-content";

const RECEIPT_FILE_NAME = "end-offer-receipt.json";
const CHECKS_FILE_NAME = "ended-checks.json";
const CAPTURES_FILE_NAME = "end-offer-captures-before.json";
const DEPLOY_DIR_NAME = "end-deploy";
const SITEMAP_ROUTE = "/sitemap.xml";
const WORKER_TABLE_FILE = path.join("src", "emdash", "worker-redirects.json");
const POLL_TIMEOUT_MS = 60000;
const POLL_INTERVAL_MS = 2000;
const NO_SITEMAPS: SiteCapture["sitemaps"] = {};

// ---- plan ----

export type EndTarget =
  | { kind: "on_site"; path: string }
  | { kind: "off_site"; url: string }
  | { kind: "gone" };

export interface OfferToEnd {
  slug: string;
  /** Variant names: the keys of src/offers/<slug>/variants.ts. */
  variants: readonly string[];
}

export type EndWrites =
  | { via: "api"; redirects: readonly CreateRedirectInput[] }
  | { via: "worker_table"; rules: readonly WorkerRedirectRule[] };

export interface OfferEndPlan {
  slug: string;
  collection: string;
  target: EndTarget;
  /** `/<slug>` plus each `/<slug>/v/<variant>`, one source per path. */
  sources: readonly string[];
  /** The disclaimer and privacy routes: never sources, must keep answering 200. */
  keepRoutes: readonly string[];
  groupName: string;
  writes: EndWrites;
}

function writesFor(sources: readonly string[], target: EndTarget, groupName: string): EndWrites {
  switch (target.kind) {
    case "on_site":
      return { via: "api", redirects: sources.map((source): CreateRedirectInput => ({ source, destination: target.path, type: 301, groupName })) };
    case "gone":
      return { via: "api", redirects: sources.map((source): CreateRedirectInput => ({ source, type: 410, groupName })) };
    case "off_site":
      return { via: "worker_table", rules: sources.map((source): WorkerRedirectRule => ({ source, destination: target.url, status: 301 })) };
  }
}

export function planOfferEnd(offer: OfferToEnd, target: EndTarget): OfferEndPlan {
  const sources: string[] = [...new Set<string>(["/" + offer.slug, ...offer.variants.map((variant): string => "/" + offer.slug + "/v/" + variant)])];
  if (target.kind === "on_site" && sources.includes(target.path)) {
    throw new CodedError("END_TARGET_LOOP", "on_site target " + target.path + " is one of the offer's own sources");
  }
  const groupName: string = "offer-end-" + offer.slug;
  return {
    slug: offer.slug,
    collection: toSchemaSlug(offer.slug),
    target,
    sources,
    keepRoutes: ["/" + offer.slug + "/disclaimer", "/privacy"],
    groupName,
    writes: writesFor(sources, target, groupName),
  };
}

/** `on_site:/path`, `off_site:https://url` or `gone`. */
export function parseEndTarget(value: string): EndTarget {
  if (value === "gone") return { kind: "gone" };
  const [kind, ...rest] = value.split(":");
  const detail: string = rest.join(":");
  if (kind === "on_site" && detail.startsWith("/") && !detail.startsWith("//")) return { kind: "on_site", path: detail };
  if (kind === "off_site" && /^https?:\/\/[^/\s]/.test(detail) && URL.canParse(detail)) return { kind: "off_site", url: detail };
  throw new CodedError("END_TARGET_INVALID", JSON.stringify(value) + " is not on_site:/path, off_site:https://url or gone");
}

// ---- variants ----

export async function loadOfferVariants(projectDir: string, slug: string): Promise<string[]> {
  const file: string = path.join(projectDir, "src", "offers", slug, "variants.ts");
  if (!existsSync(file)) throw new CodedError("VARIANTS_MISSING", file + " is missing");
  const loaded = (await import(file)) as { variants: Record<string, object> };
  return Object.keys(loaded.variants);
}

// ---- receipt ----

export const END_STEPS = ["ads_confirmed", "list_entries", "redirects", "unpublish", "hide_collection", "read_back"] as const;
export type EndStepName = (typeof END_STEPS)[number];

export interface EndStep {
  name: EndStepName;
  status: "in_progress" | "done";
  ids: string[];
  at: string;
}

export interface EndOfferReceipt {
  offer_slug: string;
  target: EndTarget;
  steps: EndStep[];
}

/** The receipt of this run plus where it is written and whether the operator confirmed the ads are stopped. */
export interface EndOfferRun {
  evidenceDir: string;
  receipt: EndOfferReceipt;
  adsConfirmed: boolean;
}

export interface EndOfferDeps {
  /** Merges the rules into the project's Worker table and commits it. */
  writeWorkerTable: (rules: readonly WorkerRedirectRule[]) => Promise<void>;
  /** Join prep, push and join bring_up, so the deployed Worker carries the table. */
  joinDeploy: () => Promise<void>;
}

const receiptSchema = {
  type: "object",
  required: ["offer_slug", "target", "steps"],
  properties: {
    offer_slug: { type: "string" },
    target: {
      type: "object",
      required: ["kind"],
      properties: { kind: { enum: ["on_site", "off_site", "gone"] }, path: { type: "string" }, url: { type: "string" } },
      additionalProperties: false,
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        required: ["name", "status", "ids", "at"],
        properties: {
          name: { enum: [...END_STEPS] },
          status: { enum: ["in_progress", "done"] },
          ids: { type: "array", items: { type: "string" } },
          at: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
  additionalProperties: false,
} as const;

export const endReceiptPath = (evidenceDir: string): string => path.join(evidenceDir, RECEIPT_FILE_NAME);

export async function loadEndRun(evidenceDir: string, plan: OfferEndPlan, adsConfirmed: boolean): Promise<EndOfferRun> {
  const file: string = endReceiptPath(evidenceDir);
  if (!existsSync(file)) return { evidenceDir, adsConfirmed, receipt: { offer_slug: plan.slug, target: plan.target, steps: [] } };
  const receipt: EndOfferReceipt = await readJsonFile<EndOfferReceipt>(file);
  if (receipt.offer_slug !== plan.slug || JSON.stringify(receipt.target) !== JSON.stringify(plan.target)) {
    throw new CodedError("RECEIPT_DRIFT", file + " belongs to offer " + receipt.offer_slug + " target " + JSON.stringify(receipt.target));
  }
  return { evidenceDir, adsConfirmed, receipt };
}

const stepOf = (receipt: EndOfferReceipt, name: EndStepName): EndStep | undefined => receipt.steps.find((step) => step.name === name);
const isDone = (receipt: EndOfferReceipt, name: EndStepName): boolean => stepOf(receipt, name)?.status === "done";
const idsOf = (receipt: EndOfferReceipt, name: EndStepName): string[] => stepOf(receipt, name)?.ids ?? [];

async function recordStep(run: EndOfferRun, receipt: EndOfferReceipt, step: Omit<EndStep, "at">): Promise<EndOfferReceipt> {
  const next: EndOfferReceipt = { ...receipt, steps: [...receipt.steps.filter((existing) => existing.name !== step.name), { ...step, at: new Date().toISOString() }] };
  await writeJsonAtomic(endReceiptPath(run.evidenceDir), next, receiptSchema);
  return next;
}

const isRecorded = (ids: readonly string[], key: string): boolean => ids.some((id) => id === key || id.startsWith(key + "="));

/**
 * Runs `write` once per key the step has not recorded, writing the receipt after
 * every item so a crash between items resumes at the next one. `write` returns
 * the id to record: `key` or `key=extra`.
 */
async function writeItems(
  run: EndOfferRun,
  receipt: EndOfferReceipt,
  name: EndStepName,
  keys: readonly string[],
  write: (key: string) => Promise<string>,
): Promise<EndOfferReceipt> {
  if (isDone(receipt, name)) return receipt;
  let current: EndOfferReceipt = receipt;
  let ids: string[] = idsOf(receipt, name);
  for (const key of keys) {
    if (isRecorded(ids, key)) continue;
    ids = [...ids, await write(key)];
    current = await recordStep(run, current, { name, status: ids.length === keys.length ? "done" : "in_progress", ids });
  }
  return isDone(current, name) ? current : recordStep(run, current, { name, status: "done", ids });
}

// ---- apply ----

export function assertAdsConfirmed(confirmed: boolean): void {
  if (!confirmed) throw new CodedError("ADS_NOT_CONFIRMED", "the operator has not confirmed the offer's ads are stopped (--confirm-ads-stopped)");
}

async function assertEntryExists(api: EmDashApi, collection: string, id: string): Promise<void> {
  try {
    await api.getEntry(collection, id);
  } catch (error: unknown) {
    if (error instanceof EmDashApiError && error.status === 404) {
      throw new CodedError("RECEIPT_DRIFT", "hub no longer holds entry " + id + " in " + collection);
    }
    throw error;
  }
}

/**
 * Reads every recorded id back from the hub. Throws RECEIPT_DRIFT before anything
 * is written. Redirect ids are not read back: EmDashApi has no redirect read.
 */
export async function verifyEndReceipt(api: EmDashApi, plan: OfferEndPlan, receipt: EndOfferReceipt): Promise<void> {
  const entryIds: string[] = [...new Set<string>([...idsOf(receipt, "list_entries"), ...idsOf(receipt, "unpublish")])];
  for (const id of entryIds) await assertEntryExists(api, plan.collection, id);
  if (idsOf(receipt, "hide_collection").length > 0) {
    const listed: boolean = (await api.listCollections()).items.some((item) => item.slug === plan.collection);
    if (!listed) throw new CodedError("RECEIPT_DRIFT", "hub no longer lists collection " + plan.collection);
  }
}

async function applyApiRedirects(run: EndOfferRun, receipt: EndOfferReceipt, api: EmDashApi, redirects: readonly CreateRedirectInput[]): Promise<EndOfferReceipt> {
  const bySource: Map<string, CreateRedirectInput> = new Map(redirects.map((redirect): [string, CreateRedirectInput] => [redirect.source, redirect]));
  return writeItems(run, receipt, "redirects", [...bySource.keys()], async (source) => {
    const created = await api.createRedirect(bySource.get(source) as CreateRedirectInput);
    if (typeof created["id"] !== "string") throw new CodedError("REDIRECT_RESPONSE_SHAPE", "POST /redirects for " + source + " returned no id");
    return source + "=" + created["id"];
  });
}

async function applyWorkerTable(run: EndOfferRun, receipt: EndOfferReceipt, plan: OfferEndPlan, rules: readonly WorkerRedirectRule[], deps: EndOfferDeps | undefined): Promise<EndOfferReceipt> {
  if (deps === undefined) throw new CodedError("OFF_SITE_DEPS_MISSING", "an off_site end needs deps.writeWorkerTable and deps.joinDeploy");
  if (isDone(receipt, "redirects")) return receipt;
  let current: EndOfferReceipt = receipt;
  if (stepOf(current, "redirects") === undefined) {
    await deps.writeWorkerTable(rules);
    current = await recordStep(run, current, { name: "redirects", status: "in_progress", ids: [...plan.sources] });
  }
  await deps.joinDeploy();
  return recordStep(run, current, { name: "redirects", status: "done", ids: [...plan.sources] });
}

async function readBack(api: EmDashApi, plan: OfferEndPlan, entryIds: readonly string[]): Promise<void> {
  for (const id of entryIds) {
    const status: string = (await api.getEntry(plan.collection, id)).item.status;
    if (status !== "draft") throw new CodedError("READ_BACK_FAILED", "entry " + id + " in " + plan.collection + " reads back as " + status + ", expected draft");
  }
  const collection = (await api.listCollections()).items.find((item) => item.slug === plan.collection);
  if (collection === undefined) throw new CodedError("READ_BACK_FAILED", "collection " + plan.collection + " is no longer listed");
  if (collection.hidden !== true) throw new CodedError("READ_BACK_FAILED", "collection " + plan.collection + " is listed but not hidden");
}

export async function applyOfferEnd(plan: OfferEndPlan, api: EmDashApi, run: EndOfferRun, deps?: EndOfferDeps): Promise<EndOfferReceipt> {
  assertAdsConfirmed(run.adsConfirmed);
  await verifyEndReceipt(api, plan, run.receipt);
  let receipt: EndOfferReceipt = isDone(run.receipt, "ads_confirmed") ? run.receipt : await recordStep(run, run.receipt, { name: "ads_confirmed", status: "done", ids: [] });
  if (!isDone(receipt, "list_entries")) {
    const published = await api.listEntries(plan.collection, { status: "published" });
    receipt = await recordStep(run, receipt, { name: "list_entries", status: "done", ids: published.map((entry) => entry.id) });
  }
  const entryIds: string[] = idsOf(receipt, "list_entries");
  receipt =
    plan.writes.via === "api"
      ? await applyApiRedirects(run, receipt, api, plan.writes.redirects)
      : await applyWorkerTable(run, receipt, plan, plan.writes.rules, deps);
  receipt = await writeItems(run, receipt, "unpublish", entryIds, async (id) => {
    await api.unpublish(plan.collection, id);
    return id;
  });
  if (!isDone(receipt, "hide_collection")) {
    await api.updateCollection(plan.collection, { hidden: true });
    receipt = await recordStep(run, receipt, { name: "hide_collection", status: "done", ids: [plan.collection] });
  }
  if (!isDone(receipt, "read_back")) {
    await readBack(api, plan, entryIds);
    receipt = await recordStep(run, receipt, { name: "read_back", status: "done", ids: [...entryIds, plan.collection] });
  }
  return receipt;
}

// ---- ended checks ----

export interface EndedCheck {
  name: string;
  route: string;
  expected: string;
  actual: string;
  pass: boolean;
}

export interface EndedChecks {
  pass: boolean;
  checks: EndedCheck[];
  unchanged: GateResult;
}

export interface EndedChecksInput {
  plan: OfferEndPlan;
  siteUrl: string;
  /** Where the source paths are asked. The site itself, unless an off_site Worker is served elsewhere. */
  sourceOrigin: string;
  /** The Worker table the off_site end wrote. Required for off_site, ignored otherwise. */
  workerTable: WorkerRedirectTable | null;
  capturesBefore: SiteCapture;
  evidenceDir: string;
  timeoutMs?: number;
}

const checksSchema = {
  type: "object",
  required: ["pass", "checks", "unchanged"],
  properties: { pass: { type: "boolean" }, checks: { type: "array" }, unchanged: { type: "object" } },
  additionalProperties: false,
} as const;

const originOf = (url: string): string => new URL(url).origin;

function asSeen(location: string, origin: string): string {
  const resolved: URL = new URL(location, origin);
  return resolved.origin === originOf(origin) ? resolved.pathname + resolved.search : resolved.href;
}

/** `<status>` or `<status> <where it redirects>`. A network error reads as `error: <message>`. */
async function answerOf(url: string, origin: string): Promise<string> {
  try {
    const res: Response = await fetch(url, { redirect: "manual" });
    await res.arrayBuffer();
    const location: string | null = res.headers.get("location");
    return location === null ? String(res.status) : String(res.status) + " " + asSeen(location, origin);
  } catch (error: unknown) {
    return "error: " + (error instanceof Error ? error.message : String(error));
  }
}

async function pollCheck(name: string, route: string, expected: string, answer: () => Promise<string>, timeoutMs: number): Promise<EndedCheck> {
  const deadline: number = Date.now() + timeoutMs;
  for (;;) {
    const actual: string = await answer();
    if (actual === expected || Date.now() >= deadline) return { name, route, expected, actual, pass: actual === expected };
    await Bun.sleep(POLL_INTERVAL_MS);
  }
}

async function sitemapPaths(siteUrl: string): Promise<string[]> {
  const res: Response = await fetch(siteUrl.replace(/\/+$/, "") + SITEMAP_ROUTE);
  const xml: string = await res.text();
  if (!res.ok) throw new CodedError("SITEMAP_UNREADABLE", "GET " + SITEMAP_ROUTE + " answered " + String(res.status) + " " + xml.slice(0, 200));
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match): string => new URL(match[1] as string).pathname);
}

const expectedAnswer = (target: EndTarget): string =>
  target.kind === "gone" ? "410" : "301 " + (target.kind === "on_site" ? target.path : new URL(target.url).href);

/**
 * Captures each route in its own browser, so every route records its full set of loaded assets. One shared
 * browser records an asset only on the first route that loads it, and which route that is differs between
 * captures of an unchanged dev server.
 */
export async function captureRoutes(baseUrl: string, routes: readonly string[]): Promise<SiteCapture> {
  const captures: SiteCapture[] = [];
  for (const route of routes) captures.push(await captureSite({ baseUrl, routes: [route] }));
  return {
    routes: Object.assign({}, ...captures.map((capture) => capture.routes)),
    sitemaps: Object.assign({}, ...captures.map((capture) => capture.sitemaps)),
    closedRouteSet: false,
  };
}

/** The routes the hub keeps serving: its sitemap minus the offer's own paths, plus the kept legal routes. */
export async function otherRoutes(siteUrl: string, plan: OfferEndPlan): Promise<string[]> {
  const own: Set<string> = new Set(plan.sources);
  const listed: string[] = (await sitemapPaths(siteUrl)).filter((route) => !own.has(route));
  return [...new Set<string>([...listed, ...plan.keepRoutes])];
}

export async function endedChecks(input: EndedChecksInput): Promise<EndedChecks> {
  const { plan, siteUrl, sourceOrigin } = input;
  const timeoutMs: number = input.timeoutMs ?? POLL_TIMEOUT_MS;
  const site: string = siteUrl.replace(/\/+$/, "");
  const checks: EndedCheck[] = [];
  for (const source of plan.sources) {
    checks.push(await pollCheck("source_answers_end", source, expectedAnswer(plan.target), () => answerOf(sourceOrigin.replace(/\/+$/, "") + source, sourceOrigin), timeoutMs));
  }
  if (plan.target.kind === "off_site") {
    const table: WorkerRedirectTable | null = input.workerTable;
    if (table === null) throw new CodedError("WORKER_TABLE_MISSING", "an off_site end is checked against the Worker table, none was given");
    for (const source of plan.sources) {
      const matched = matchWorkerRedirect(new URL(source, site), table);
      checks.push({
        name: "worker_table_matches",
        route: source,
        expected: expectedAnswer(plan.target),
        actual: matched === null ? "no match" : String(matched.status) + " " + matched.destination,
        pass: matched !== null && matched.status === 301 && matched.destination === new URL(plan.target.url).href,
      });
    }
  }
  for (const route of plan.keepRoutes) {
    checks.push(await pollCheck("legal_route_answers_200", route, "200", () => answerOf(site + route, site), timeoutMs));
  }
  const own: Set<string> = new Set(plan.sources);
  checks.push(
    await pollCheck(
      "sitemap_omits_offer",
      SITEMAP_ROUTE,
      "none listed",
      async () => {
        const listed: string[] = (await sitemapPaths(site)).filter((route) => own.has(route));
        return listed.length === 0 ? "none listed" : "listed " + listed.join(" ");
      },
      timeoutMs,
    ),
  );
  const after: SiteCapture = await captureRoutes(site, Object.keys(input.capturesBefore.routes));
  const unchanged: GateResult = compareSites(
    { ...input.capturesBefore, sitemaps: NO_SITEMAPS },
    { ...after, sitemaps: NO_SITEMAPS },
    { routes: [], folders: [], sitemapUrls: [], formEntries: [] },
  );
  const result: EndedChecks = { pass: checks.every((check) => check.pass) && unchanged.pass, checks, unchanged };
  await writeJsonAtomic(path.join(input.evidenceDir, CHECKS_FILE_NAME), result, checksSchema);
  return result;
}

// ---- worker table and join deploy (real wiring) ----

/** Merges rules into src/emdash/worker-redirects.json (one rule per source) and returns the project-relative path. */
export async function writeWorkerRedirects(projectDir: string, rules: readonly WorkerRedirectRule[]): Promise<string> {
  const file: string = path.join(projectDir, WORKER_TABLE_FILE);
  const table = JSON.parse(readFileSync(file, "utf8")) as WorkerRedirectTable;
  if (table.version !== 1) throw new CodedError("WORKER_TABLE_SHAPE", file + " has version " + String(table.version) + ", expected 1");
  const sources: Set<string> = new Set(rules.map((rule) => rule.source));
  const next: WorkerRedirectTable = { version: 1, rules: [...table.rules.filter((rule) => !sources.has(rule.source)), ...rules] };
  await writeFile(file, JSON.stringify(next, null, 2) + "\n");
  return WORKER_TABLE_FILE;
}

export interface JoinDeployInput {
  projectDir: string;
  deployPath: string;
  evidenceDir: string;
  offerSlug: string;
}

/** Join prep, a push of the production branch, then join bring_up, all from dev-cf-workers-deploy. */
async function joinDeploy(input: JoinDeployInput): Promise<void> {
  const { runPrep, runBringUp } = await import("../../dev-cf-workers-deploy/scripts/deploy-core");
  const config = loadYaml(readFileSync(input.deployPath, "utf8")) as ProjectDeployConfig;
  const dir: string = path.join(input.evidenceDir, DEPLOY_DIR_NAME);
  await mkdir(dir, { recursive: true });
  const prepInputs: PrepHandoff["inputs"] & { offer_slug: string } = {
    deploy_action: "prep",
    project_root: input.projectDir,
    project_config_path: input.deployPath,
    workspace: path.basename(path.dirname(path.dirname(input.deployPath))),
    account_label: config.account_label,
    repo_owner: config.repo.owner,
    repo_name: config.repo.name,
    repo_id: config.repo.id,
    worker_name: config.worker.name,
    production_branch: config.worker.production_branch,
    compatibility_date: config.worker.compatibility_date,
    build_command: config.worker.build_command,
    output_dir: config.worker.output_dir,
    repo_subdirectory: config.worker.repo_subdirectory,
    workers_dev_url: config.worker.workers_dev_url,
    zone_id: config.worker.zone_id,
    custom_domains: config.worker.custom_domains,
    canonical_host: config.worker.canonical_host,
    runtime: "emdash",
    offer_slug: input.offerSlug,
  };
  const prep: PrepHandoff = { $schema: "handoff-v1", objective: "end-offer join prep", inputs: prepInputs, outputs: { log_path: path.join(dir, "prep.log") } };
  const prepPath: string = path.join(dir, "prep-handoff.json");
  await writeFile(prepPath, JSON.stringify(prep, null, 2) + "\n");
  await runPrep(prepPath);
  const remote = await resolveTransportRemote({
    account: {},
    owner: config.repo.owner,
    name: config.repo.name,
    project_root: input.projectDir,
    production_branch: config.worker.production_branch,
  });
  await pushProductionBranch({ project_root: input.projectDir, production_branch: config.worker.production_branch, remote, dry_run: false });
  const bringUpInputs: BringUpHandoff["inputs"] & { offer_slug: string } = {
    deploy_action: "bring_up",
    project_root: input.projectDir,
    project_config_path: input.deployPath,
    registry_path: path.join(path.dirname(path.dirname(path.dirname(path.dirname(input.deployPath)))), "shared", "infrastructure", "deploy-accounts.yaml"),
    offer_slug: input.offerSlug,
  };
  const bringUp: BringUpHandoff = { $schema: "handoff-v1", objective: "end-offer join bring-up", inputs: bringUpInputs, outputs: { log_path: path.join(dir, "bring-up.log") } };
  const bringUpPath: string = path.join(dir, "bring-up-handoff.json");
  await writeFile(bringUpPath, JSON.stringify(bringUp, null, 2) + "\n");
  await runBringUp(bringUpPath);
}

export function realEndOfferDeps(input: JoinDeployInput): EndOfferDeps {
  return {
    writeWorkerTable: async (rules) => {
      const file: string = await writeWorkerRedirects(input.projectDir, rules);
      await commitExactFiles({ project_root: input.projectDir, files: [file], message: "End offer " + input.offerSlug + ": redirect its paths in the Worker table", dry_run: false });
    },
    joinDeploy: () => joinDeploy(input),
  };
}

// ---- run ----

export interface EndOfferInput {
  project: string;
  workspace: string;
  offerSlug: string;
  siteUrl: string;
  evidenceDir: string;
  target: EndTarget;
  adsConfirmed: boolean;
}

async function capturesBefore(input: EndOfferInput, plan: OfferEndPlan): Promise<SiteCapture> {
  const file: string = path.join(input.evidenceDir, CAPTURES_FILE_NAME);
  if (existsSync(file)) return readJsonFile<SiteCapture>(file);
  const captured: SiteCapture = await captureRoutes(input.siteUrl, await otherRoutes(input.siteUrl, plan));
  await writeJsonAtomic(file, captured, { type: "object" });
  return captured;
}

export async function runEndOffer(input: EndOfferInput, deps: EndOfferDeps): Promise<EndedChecks> {
  assertAdsConfirmed(input.adsConfirmed);
  const projectDir: string = path.resolve(input.project);
  const plan: OfferEndPlan = planOfferEnd({ slug: input.offerSlug, variants: await loadOfferVariants(projectDir, input.offerSlug) }, input.target);
  const api: EmDashApi = createHubApi(input.siteUrl);
  const before: SiteCapture = await capturesBefore(input, plan);
  await applyOfferEnd(plan, api, await loadEndRun(input.evidenceDir, plan, input.adsConfirmed), deps);
  const workerTable: WorkerRedirectTable | null =
    plan.target.kind === "off_site" ? (JSON.parse(readFileSync(path.join(projectDir, WORKER_TABLE_FILE), "utf8")) as WorkerRedirectTable) : null;
  const checks: EndedChecks = await endedChecks({ plan, siteUrl: input.siteUrl, sourceOrigin: input.siteUrl, workerTable, capturesBefore: before, evidenceDir: input.evidenceDir });
  if (!checks.pass) {
    const failed: string = checks.checks.filter((check) => !check.pass).map((check) => check.name + " " + check.route + " expected " + check.expected + " got " + check.actual).join("; ");
    throw new CodedError("ENDED_CHECKS_FAILED", failed + (checks.unchanged.pass ? "" : "; other routes changed: " + checks.unchanged.diffs.map((diff) => diff.route + " " + diff.kind).join(", ")));
  }
  return checks;
}

// ---- CLI ----

const CLI_OPTIONS = {
  project: { type: "string" },
  workspace: { type: "string" },
  offer: { type: "string" },
  "site-url": { type: "string" },
  "evidence-dir": { type: "string" },
  target: { type: "string" },
  "confirm-ads-stopped": { type: "boolean" },
} as const;

function parseCliArgs(argv: readonly string[]): EndOfferInput {
  const { values } = parseArgs({ args: [...argv], options: CLI_OPTIONS, allowPositionals: false, strict: true });
  const need = (name: Exclude<keyof typeof CLI_OPTIONS, "confirm-ads-stopped">): string => {
    const value: string | undefined = values[name];
    if (value === undefined) throw new CodedError("USAGE", "--" + name + " is required");
    return value;
  };
  return {
    project: need("project"),
    workspace: need("workspace"),
    offerSlug: need("offer"),
    siteUrl: need("site-url"),
    evidenceDir: path.resolve(need("evidence-dir")),
    target: parseEndTarget(need("target")),
    adsConfirmed: values["confirm-ads-stopped"] === true,
  };
}

export async function cliMain(argv: readonly string[]): Promise<string> {
  const input: EndOfferInput = parseCliArgs(argv);
  assertAdsConfirmed(input.adsConfirmed);
  const deps: EndOfferDeps = realEndOfferDeps({
    projectDir: path.resolve(input.project),
    deployPath: deployConfigPath(input.evidenceDir, input.workspace),
    evidenceDir: input.evidenceDir,
    offerSlug: input.offerSlug,
  });
  await runEndOffer(input, deps);
  return endReceiptPath(input.evidenceDir);
}

if (import.meta.main) {
  try {
    console.log("end-offer: ok path=" + (await cliMain(process.argv.slice(2))));
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    if (error instanceof EmDashApiError) {
      console.error(JSON.stringify({ code: error.code, method: error.method, path: error.path, status: error.status, emdashCode: error.emdashCode, body: error.body }));
      process.exit(1);
    }
    throw error;
  }
}
