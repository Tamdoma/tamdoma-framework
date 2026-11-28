#!/usr/bin/env bun

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";
import { DeployHalt, halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import type { ResolvedCloudflareAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import type { WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { createFleetRunner } from "./libraries/fleet-runner";
import { readEnvFileValue, SecretHalt } from "../../_shared/libraries/secret-env";
import healthRecordSchema from "../data/health-record.schema.json";
import { compactTimestamp } from "./backup-site";
import { NOT_FOUND, readBackupObject, uploadBackupObject, writeAlert } from "./libraries/backup-store";
import type { CheckResult, HealthRecord, SiteContext, SiteResult } from "./libraries/contracts";
import { siteContext } from "./libraries/fleet";
import { runChecks, type CheckDeps } from "./libraries/health-checks";
import { transitions } from "./libraries/health-rules";

const PHASE = "health/site";

export type HealthSiteContext = {
  repoRoot: string;
  bucket: string;
  workerName: string;
  workerTag: string;
  accountLabel: string;
  siteUrl: string;
  livenessRoutes: string[];
  canonicalHost: string;
  d1DatabaseId: string;
  mediaBucket: string;
  alertInbox: string;
};

export const healthContext = (site: SiteContext): HealthSiteContext => {
  const emdash = site.config.worker.emdash ?? halt("INVALID_CONFIG", "worker.emdash is missing", PHASE, { worker: site.workerName });
  return {
    repoRoot: site.site.repo_root,
    bucket: site.bucket,
    workerName: site.workerName,
    workerTag: emdash.resources?.worker_tag ?? halt("INVALID_CONFIG", "worker.emdash.resources.worker_tag is missing", PHASE, { worker: site.workerName }),
    accountLabel: site.account.label,
    siteUrl: emdash.site_url,
    livenessRoutes: site.config.worker.liveness_routes ?? ["/"],
    // The sitemap is served from the deployed site_url host (workers.dev before go-live,
    // the real domain after). The deploy config's canonical_host is the future domain.
    canonicalHost: new URL(emdash.site_url).hostname,
    d1DatabaseId: emdash.resources?.d1_database_id ?? halt("INVALID_CONFIG", "worker.emdash.resources.d1_database_id is missing", PHASE, { worker: site.workerName }),
    mediaBucket: emdash.media_bucket_name,
    alertInbox: emdash.alert_inbox,
  };
};

export type HealthSiteDeps = {
  ctx: HealthSiteContext;
  account: ResolvedCloudflareAccount;
  runner: WranglerRunner;
  emdashToken: string;
  runChecks: (deps: CheckDeps) => Promise<CheckResult[]>;
  now: () => Date;
  tmpRoot: string;
};

const healthKey = (worker: string): string => `_runner/health/${worker}.json`;

// The worker's last health record, or null when the bucket has none. Any other read failure propagates.
export const readHealthRecord = async (runner: WranglerRunner, bucket: string, worker: string): Promise<HealthRecord | null> => {
  const text = await readBackupObject(runner, bucket, healthKey(worker)).catch((error: Error) => {
    if (error instanceof DeployHalt && NOT_FOUND.test(error.message)) return null;
    throw error;
  });
  if (text === null) return null;
  const record: HealthRecord = JSON.parse(text);
  assertValidSchema(healthRecordSchema, record, "health record");
  return record;
};

export const writeHealthRecord = async (runner: WranglerRunner, bucket: string, record: HealthRecord, tmpRoot: string): Promise<string> => {
  assertValidSchema(healthRecordSchema, record, "health record");
  const dir = mkdtempSync(path.join(tmpRoot, "health-record-"));
  try {
    const file = path.join(dir, "record.json");
    writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
    return await uploadBackupObject(runner, bucket, healthKey(record.worker), file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

export const healthSite = async (deps: HealthSiteDeps): Promise<SiteResult> => {
  const { ctx, runner, account } = deps;
  const startedAt = deps.now();
  const runId = compactTimestamp(startedAt);
  const checkDeps: CheckDeps = {
    siteUrl: ctx.siteUrl,
    livenessRoutes: ctx.livenessRoutes,
    canonicalHost: ctx.canonicalHost,
    account,
    runner,
    bucket: ctx.bucket,
    workerName: ctx.workerName,
    workerTag: ctx.workerTag,
    d1DatabaseId: ctx.d1DatabaseId,
    mediaBucket: ctx.mediaBucket,
    alertInbox: ctx.alertInbox,
    emdashToken: deps.emdashToken,
    now: startedAt,
  };
  const record: HealthRecord = {
    _schema_version: "1.0.0",
    worker: ctx.workerName,
    run_id: runId,
    checked_at: startedAt.toISOString(),
    checks: await deps.runChecks(checkDeps),
  };
  const previous = await readHealthRecord(runner, ctx.bucket, ctx.workerName);
  for (const alert of transitions(previous, record, { alertInbox: ctx.alertInbox, runId, now: startedAt.toISOString() })) {
    await writeAlert(runner, ctx.bucket, alert);
  }
  await writeHealthRecord(runner, ctx.bucket, record, deps.tmpRoot);
  const status: SiteResult["status"] = record.checks.some((check) => check.status === "fail") ? "failed" : "ok";
  for (const check of record.checks) console.error(`${ctx.workerName} ${check.id}: ${check.status} — ${stripVTControlCharacters(check.observed)}`);
  return { worker: ctx.workerName, status, alert_inbox: ctx.alertInbox, account_label: ctx.accountLabel, run_id: runId };
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const repoRoot = process.cwd();
  const site = siteContext({ repo_root: repoRoot, workspace });
  const ctx = healthContext(site);
  const envPath = path.join(site.appRoot, ".env");
  const emdashToken = readEnvFileValue(envPath, "EMDASH_TOKEN");
  if (emdashToken === null || emdashToken === "") throw new SecretHalt("MISSING_ENV", "EMDASH_TOKEN", envPath);
  const result = await healthSite({
    ctx,
    account: site.account,
    runner: createFleetRunner(site, false),
    emdashToken,
    runChecks,
    now: () => new Date(),
    tmpRoot: tmpdir(),
  });
  console.log(JSON.stringify(result));
  process.exit(result.status === "ok" ? 0 : 1);
};

if (import.meta.main) await main();
