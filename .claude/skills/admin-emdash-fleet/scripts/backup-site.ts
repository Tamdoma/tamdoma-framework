#!/usr/bin/env bun

import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";
import { DeployHalt, halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import type { WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { createFleetRunner } from "./libraries/fleet-runner";
import manifestSchema from "../data/backup-manifest.schema.json";
import { readRunRecord, uploadBackupObject, writeAlert, writeRunRecord } from "./libraries/backup-store";
import { listBuilds, listDeployments } from "./libraries/cf-builds";
import { exportD1ByName } from "./libraries/d1-export";
import type { BackupManifest, BackupMediaEntry, SiteContext, SiteResult } from "./libraries/contracts";
import { newestDeployment, resolveDeployedCommit, servingVersionId, type Build, type Deployment, type LocalTipAt } from "./libraries/deployed-commit";
import { resolveSite, runtimeRefusal } from "./libraries/fleet";
import { FleetHalt, fleetHalt } from "./libraries/halt";

const PHASE = "backup/site";
const EXPORT_TOOL = path.join(import.meta.dir, "export-tool.py");
const SHA1_PREFIX = "sha1:";

export type BackupSiteContext = {
  repoRoot: string;
  subdirectory: string;
  bucket: string;
  workerName: string;
  workerTag: string;
  accountLabel: string;
  d1DatabaseName: string;
  d1DatabaseId: string;
  mediaBucket: string;
  alertInbox: string;
};

export type BackupSiteDeps = {
  ctx: BackupSiteContext;
  runner: WranglerRunner;
  readBuilds: () => Promise<Build[]>;
  readDeployments: () => Promise<Deployment[]>;
  localTipAt: LocalTipAt;
  now: () => Date;
  tmpRoot: string;
};

type MediaKey = { storage_key: string; content_hash: string | null };
type PackageJson = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };

const bookmarkSchema = { type: "object", required: ["bookmark"], properties: { bookmark: { type: "string", minLength: 1 } } };
const mediaKeysSchema = {
  type: "array",
  items: {
    type: "object",
    required: ["storage_key", "content_hash"],
    properties: { storage_key: { type: "string", minLength: 1 }, content_hash: { anyOf: [{ type: "string" }, { type: "null" }] } },
  },
};
const packageJsonSchema = {
  type: "object",
  properties: {
    dependencies: { type: "object", additionalProperties: { type: "string" } },
    devDependencies: { type: "object", additionalProperties: { type: "string" } },
  },
};

export const backupContext = (site: SiteContext): BackupSiteContext => {
  const emdash = site.config.worker.emdash ?? halt("INVALID_CONFIG", "worker.emdash is missing", PHASE, { worker: site.workerName });
  return {
    repoRoot: site.site.repo_root,
    subdirectory: site.config.worker.repo_subdirectory,
    bucket: site.bucket,
    workerName: site.workerName,
    workerTag: emdash.resources?.worker_tag ?? halt("INVALID_CONFIG", "worker.emdash.resources.worker_tag is missing", PHASE, { worker: site.workerName }),
    accountLabel: site.account.label,
    d1DatabaseName: emdash.d1_database_name,
    d1DatabaseId: emdash.resources?.d1_database_id ?? halt("INVALID_CONFIG", "worker.emdash.resources.d1_database_id is missing", PHASE, { worker: site.workerName }),
    mediaBucket: emdash.media_bucket_name,
    alertInbox: emdash.alert_inbox,
  };
};

export const compactTimestamp = (now: Date): string => now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");

const digest = (algorithm: "sha1" | "sha256", content: Uint8Array): string => createHash(algorithm).update(content).digest("hex");

const mediaKeysOf = async (sqlFile: string): Promise<MediaKey[]> => {
  const proc = Bun.spawn({ cmd: ["python3", EXPORT_TOOL, "media-keys", sqlFile], stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (exitCode !== 0) halt("EMDASH_RESOURCE_CREATE_FAILED", stderr.trim(), `${PHASE}/media-keys`, { exit_code: exitCode });
  return parseJson<MediaKey[]>(stdout, mediaKeysSchema, "export-tool media-keys");
};

const gitShow = async (repoRoot: string, commit: string, file: string): Promise<Uint8Array> => {
  const proc = Bun.spawn({ cmd: ["git", "show", `${commit}:${file}`], cwd: repoRoot, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).arrayBuffer(), new Response(proc.stderr).text(), proc.exited]);
  if (exitCode !== 0) fleetHalt("DEPLOYED_COMMIT_MISSING_LOCALLY", stderr.trim(), { commit, file, exit_code: exitCode });
  return new Uint8Array(stdout);
};

// Manifest inputs live inside worker.repo_subdirectory at the deployed commit.
const manifestPath = (subdirectory: string, name: string): string => (subdirectory === "/" ? name : `${subdirectory}/${name}`);

// A subfolder deployment carries its own lockfile: the root bun.lock belongs to another app.
const readLockfile = async (ctx: BackupSiteContext, commit: string, lockPath: string): Promise<Uint8Array> => {
  try {
    return await gitShow(ctx.repoRoot, commit, lockPath);
  } catch (error) {
    if (!(error instanceof FleetHalt) || error.code !== "DEPLOYED_COMMIT_MISSING_LOCALLY" || ctx.subdirectory === "/") throw error;
    return fleetHalt("SUBFOLDER_LOCKFILE_MISSING", `${lockPath} is missing from the deployed commit`, { commit, file: lockPath });
  }
};

export const gitLocalTipAt =
  (repoRoot: string): LocalTipAt =>
  async (branch, before) => {
    const proc = Bun.spawn({ cmd: ["git", "rev-list", "-1", "--first-parent", `--before=${before}`, `origin/${branch}`], cwd: repoRoot, stdout: "pipe", stderr: "pipe" });
    const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
    if (exitCode !== 0) fleetHalt("DEPLOYED_COMMIT_UNVERIFIED", stderr.trim(), { branch, running_on: before, exit_code: exitCode });
    return stdout.trim() || null;
  };

const dependencyVersion = (pkg: PackageJson, name: string, commit: string): string =>
  pkg.dependencies?.[name] ?? pkg.devDependencies?.[name] ?? fleetHalt("DEPLOYED_COMMIT_UNVERIFIED", "package.json at the deployed commit does not list the dependency", { commit, dependency: name });

const parseJson = <T>(text: string, schema: object, label: string): T => {
  const value: T = JSON.parse(text);
  assertValidSchema(schema, value, label);
  return value;
};

const sha1Of = (key: MediaKey): string => {
  if (key.content_hash === null || !key.content_hash.startsWith(SHA1_PREFIX)) {
    fleetHalt("MEDIA_HASH_UNVERIFIABLE", "media content_hash is null or not a sha1: value", {
      storage_key: key.storage_key,
      content_hash_prefix: key.content_hash === null ? null : key.content_hash.split(":")[0],
    });
  }
  return key.content_hash!.slice(SHA1_PREFIX.length).toLowerCase();
};

const copyMedia = async (deps: BackupSiteDeps, dir: string, mediaPrefix: string, key: MediaKey, index: number): Promise<BackupMediaEntry> => {
  const expected = sha1Of(key);
  const file = path.join(dir, `media-${index}`);
  await deps.runner.text(["r2", "object", "get", `${deps.ctx.mediaBucket}/${key.storage_key}`, "--file", file, "--remote"], `${PHASE}/media`, "EMDASH_RESOURCE_CREATE_FAILED");
  const actual = digest("sha1", readFileSync(file));
  if (actual !== expected) {
    fleetHalt("MEDIA_HASH_MISMATCH", "downloaded media sha1 differs from content_hash", { storage_key: key.storage_key, expected_sha1: expected, actual_sha1: actual });
  }
  await uploadBackupObject(deps.runner, deps.ctx.bucket, `${mediaPrefix}${key.storage_key}`, file);
  rmSync(file);
  return { storage_key: key.storage_key, sha1: actual };
};

const createBackup = async (deps: BackupSiteDeps, dir: string, runId: string): Promise<BackupManifest> => {
  const { ctx, runner } = deps;
  const prefix = `sites/${ctx.workerName}/${runId}/`;
  const bookmark = parseJson<{ bookmark: string }>(
    await runner.text(["d1", "time-travel", "info", ctx.d1DatabaseName, "--json"], `${PHASE}/time-travel`, "EMDASH_RESOURCE_CREATE_FAILED"),
    bookmarkSchema,
    "d1 time-travel info",
  ).bookmark;
  const exportFile = path.join(dir, "d1.sql");
  await exportD1ByName(runner, ctx.d1DatabaseName, exportFile);
  const exportKey = `${prefix}d1.sql`;
  const exportSha256 = await uploadBackupObject(runner, ctx.bucket, exportKey, exportFile);
  const mediaKeys = await mediaKeysOf(exportFile);
  const mediaPrefix = `${prefix}media/`;
  const media: BackupMediaEntry[] = [];
  for (const [index, key] of mediaKeys.entries()) media.push(await copyMedia(deps, dir, mediaPrefix, key, index));
  const deployments = await deps.readDeployments();
  const { commit, build_id: buildId, source } = await resolveDeployedCommit(await deps.readBuilds(), deployments, deps.localTipAt);
  const packagePath = manifestPath(ctx.subdirectory, "package.json");
  const lockPath = manifestPath(ctx.subdirectory, "bun.lock");
  const pkg = parseJson<PackageJson>(new TextDecoder().decode(await gitShow(ctx.repoRoot, commit, packagePath)), packageJsonSchema, packagePath);
  return {
    _schema_version: "1.0.0",
    worker: ctx.workerName,
    run_id: runId,
    created_at: deps.now().toISOString(),
    d1_database_id: ctx.d1DatabaseId,
    time_travel_bookmark: bookmark,
    deployed_commit: commit,
    deployed_commit_source: source,
    build_id: buildId,
    active_worker_version: servingVersionId(newestDeployment(deployments)),
    emdash_version: dependencyVersion(pkg, "emdash", commit),
    emdash_cloudflare_version: dependencyVersion(pkg, "@emdash-cms/cloudflare", commit),
    lockfile_sha256: digest("sha256", await readLockfile(ctx, commit, lockPath)),
    export_key: exportKey,
    export_sha256: exportSha256,
    media_prefix: mediaPrefix,
    media,
  };
};

const uploadManifest = async (deps: BackupSiteDeps, dir: string, manifest: BackupManifest): Promise<string> => {
  assertValidSchema(manifestSchema, manifest, "backup manifest");
  const file = path.join(dir, "manifest.json");
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  const key = `sites/${manifest.worker}/${manifest.run_id}/manifest.json`;
  await uploadBackupObject(deps.runner, deps.ctx.bucket, key, file);
  return key;
};

const describeFailure = (error: Error): { code: string; message: string } => ({
  code: error instanceof FleetHalt || error instanceof DeployHalt ? error.code : error.name,
  message: stripVTControlCharacters(error.message) || error.name,
});

// The identity and bucket a run record, alert and SiteResult need. A refused site has no more than this.
type SiteIdentity = Pick<BackupSiteContext, "bucket" | "workerName" | "accountLabel" | "alertInbox">;

const baseRecord = (identity: SiteIdentity, startedAt: Date) => ({
  _schema_version: "1.0.0" as const,
  run_id: compactTimestamp(startedAt),
  worker: identity.workerName,
  started_at: startedAt.toISOString(),
  alert_inbox: identity.alertInbox,
});

const resultOf = (identity: SiteIdentity, status: SiteResult["status"], startedAt: Date): SiteResult => ({
  worker: identity.workerName,
  status,
  alert_inbox: identity.alertInbox,
  account_label: identity.accountLabel,
  run_id: compactTimestamp(startedAt),
});

const recordFailure = async (runner: WranglerRunner, identity: SiteIdentity, startedAt: Date, finishedAt: Date, error: Error): Promise<SiteResult> => {
  const failure = describeFailure(error);
  const base = baseRecord(identity, startedAt);
  await writeRunRecord(runner, identity.bucket, { ...base, status: "failed", finished_at: finishedAt.toISOString(), manifest_key: null, error: failure });
  await writeAlert(runner, identity.bucket, {
    _schema_version: "1.0.0",
    id: `${base.run_id}-${identity.workerName}`,
    created_at: finishedAt.toISOString(),
    source: "backup",
    worker: identity.workerName,
    alert_inbox: identity.alertInbox,
    subject: `Backup failed: ${identity.workerName}`,
    body: `${failure.code}: ${failure.message} (run ${base.run_id})`,
  });
  console.error(`${identity.workerName} backup failed: ${failure.code}: ${failure.message}`);
  return resultOf(identity, "failed", startedAt);
};

export const backupSite = async (deps: BackupSiteDeps): Promise<SiteResult> => {
  const { ctx, runner } = deps;
  const startedAt = deps.now();
  const dir = mkdtempSync(path.join(deps.tmpRoot, "backup-site-"));
  try {
    const manifestKey = await uploadManifest(deps, dir, await createBackup(deps, dir, compactTimestamp(startedAt)));
    await writeRunRecord(runner, ctx.bucket, { ...baseRecord(ctx, startedAt), status: "ok", finished_at: deps.now().toISOString(), manifest_key: manifestKey, error: null });
    return resultOf(ctx, "ok", startedAt);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return await recordFailure(runner, ctx, startedAt, deps.now(), error);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

// A registered site that is no longer an emdash runtime still gets its failed run record, alert and result.
// The alert inbox comes from the config, else from the site's own prior run record. With neither the refusal propagates.
const refuseSite = async (site: SiteContext, refusal: FleetHalt, now: Date): Promise<SiteResult> => {
  const runner = createFleetRunner(site.account, false, site.appRoot);
  const alertInbox = site.config.worker.emdash?.alert_inbox ?? (await readRunRecord(runner, site.bucket, site.workerName))?.alert_inbox;
  if (alertInbox === undefined) throw refusal;
  const identity: SiteIdentity = { bucket: site.bucket, workerName: site.workerName, accountLabel: site.account.label, alertInbox };
  return recordFailure(runner, identity, now, new Date(), refusal);
};

const runBackupSite = (site: SiteContext, repoRoot: string): Promise<SiteResult> => {
  const ctx = backupContext(site);
  return backupSite({
    ctx,
    runner: createFleetRunner(site.account, false, site.appRoot),
    readBuilds: () => listBuilds(site.account, ctx.workerTag),
    readDeployments: () => listDeployments(site.account, ctx.workerName),
    localTipAt: gitLocalTipAt(repoRoot),
    now: () => new Date(),
    tmpRoot: tmpdir(),
  });
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const repoRoot = process.cwd();
  const site = resolveSite({ repo_root: repoRoot, workspace });
  const refusal = runtimeRefusal(site);
  const result = refusal === null ? await runBackupSite(site, repoRoot) : await refuseSite(site, refusal, new Date());
  console.log(JSON.stringify(result));
  process.exit(result.status === "ok" ? 0 : 1);
};

if (import.meta.main) await main();
