#!/usr/bin/env bun

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";
import { redact } from "../../_shared/libraries/secret-env";
import { createCfRestClient, type CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { DeployHalt, halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import { EMDASH_DRILL_BINDINGS, assertEmdashDeployedConfig, renderEmdashDrillConfig } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import { WRANGLER_CONFIG_NAME } from "../../dev-cf-workers-deploy/scripts/libraries/paths";
import { createWranglerRunner, type WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import runRecordSchema from "../data/backup-run-record.schema.json";
import manifestSchema from "../data/backup-manifest.schema.json";
import type { BackupManifest, BackupRunRecord } from "./libraries/contracts";
import { readBackupObject } from "./libraries/backup-store";
import { siteContext } from "./libraries/fleet";
import { FleetHalt, fleetHalt } from "./libraries/halt";

const PHASE = "fleet/restore-drill";
const EXPORT_TOOL = path.join(import.meta.dir, "export-tool.py");
const NOT_FOUND = /does not exist|not found|NoSuchKey|404/i;
const BUILD_COMMAND = /^(bun|npm) run [A-Za-z0-9:_-]+$/;
const FETCH_TIMEOUT_MS = 30000;

export type GitResult = { exitCode: number; stderr: string };

export type DrillDeps = {
  runner: WranglerRunner;
  deployRunner: (worktree: string) => WranglerRunner;
  client: Pick<CfRestClient, "listWorkerScripts" | "listD1Databases" | "listKvNamespaces" | "listR2Buckets" | "workerSettings">;
  git: (args: string[], cwd: string) => Promise<GitResult>;
  build: (command: string[], cwd: string, env: Record<string, string>) => Promise<void>;
  fetchUrl: (url: string) => Promise<{ status: number; bytes: Uint8Array }>;
  sleep: (milliseconds: number) => Promise<void>;
  now: () => Date;
};

export type DrillInput = {
  repoRoot: string;
  workspace: string;
  worker: string;
  backupBucket: string;
  compatibilityDate: string;
  buildCommand: string;
  workersDevSubdomain: string;
  runId?: string;
};

export type DrillResources = {
  worktree: string | null;
  d1: string | null;
  bucket: string | null;
  objects: string[];
  kv: string | null;
  worker: string | null;
};

export type CleanupStep = { resource: string; proven: boolean; detail: string | null };

export type DrillEvidence = {
  _schema_version: "1.0.0";
  ts: string;
  worker: string;
  run_id: string | null;
  status: "running" | "passed" | "failed";
  resources: DrillResources;
  manifest: {
    run_id: string;
    deployed_commit: string;
    export_sha256: string;
    emdash_version: string;
    emdash_cloudflare_version: string;
    media_count: number;
  } | null;
  reorder_check: { reorder: "ok"; check: "ok" } | null;
  sorted_equal: { a: number; b: number } | null;
  page: { status: number } | null;
  media: { storage_key: string; sha1_match: boolean } | null;
  drill_config: { built_crons: number; send_email_binding: boolean } | null;
  cleanup: CleanupStep[] | null;
  error: { code: string; message: string } | null;
};

const compactTimestamp = (now: Date): string => now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");

export const evidenceFile = (repoRoot: string, workspace: string, ts: string): string =>
  path.join(repoRoot, ".spec", "workspaces", workspace, "infrastructure", `restore-drill-${ts}.json`);

const parseJson = <T>(text: string, schema: object, label: string): T => {
  const value: T = JSON.parse(text);
  assertValidSchema(schema, value, label);
  return value;
};

const buildArgs = (buildCommand: string): string[] =>
  BUILD_COMMAND.test(buildCommand)
    ? buildCommand.split(" ")
    : halt("INVALID_CONFIG", "build_command must be `bun run <script>` or `npm run <script>`", PHASE, { build_command: buildCommand });

const runExportTool = async (args: string[]): Promise<string> => {
  const proc = Bun.spawn({ cmd: ["python3", EXPORT_TOOL, ...args], stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return exitCode === 0
    ? stdout
    : fleetHalt("RESTORE_COMPARE_FAILED", `export-tool ${args[0]} failed: ${stderr.trim()}`, { command: args[0], exit_code: exitCode });
};

const getToFile = (runner: WranglerRunner, bucket: string, key: string, file: string): Promise<string> =>
  runner.text(["r2", "object", "get", `${bucket}/${key}`, "--file", file, "--remote"], PHASE);

// Only a get error that says the key is missing proves absence. Any other failure is rethrown.
const objectAbsent = async (runner: WranglerRunner, bucket: string, key: string, scratch: string): Promise<boolean> =>
  getToFile(runner, bucket, key, path.join(scratch, "readback")).then(
    () => false,
    (error: Error) => {
      if (error instanceof DeployHalt && NOT_FOUND.test(error.message)) return true;
      throw error;
    },
  );

const newestManifestKey = async (runner: WranglerRunner, bucket: string, worker: string): Promise<string> => {
  const record = parseJson<BackupRunRecord>(await readBackupObject(runner, bucket, `_runner/backup/${worker}.json`), runRecordSchema, "backup run record");
  return record.status === "ok" && record.manifest_key !== null
    ? record.manifest_key
    : halt("INVALID_CONFIG", "the newest backup run did not succeed, pass --run-id of a good run", PHASE, { worker, run_id: record.run_id, status: record.status });
};

const PROBE_ATTEMPTS = 12;
const PROBE_DELAY_MS = 5000;

// A freshly deployed workers.dev hostname can answer with an edge 404 for a short while.
const fetchUntilOk = async (deps: DrillDeps, url: string): Promise<{ status: number; bytes: Uint8Array }> => {
  for (let attempt = 1; ; attempt += 1) {
    const response = await deps.fetchUrl(url);
    if (response.status === 200 || attempt === PROBE_ATTEMPTS) return response;
    console.warn("drill probe not ready", { path: new URL(url).pathname, status: response.status, attempt });
    await deps.sleep(PROBE_DELAY_MS);
  }
};

const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8"));

export const runDrill = async (deps: DrillDeps, input: DrillInput): Promise<DrillEvidence> => {
  const ts = compactTimestamp(deps.now());
  const name = `drill-${input.worker}-${ts}`.toLowerCase();
  const kvTitle = `${name}-session`;
  const siteUrl = `https://${name}.${input.workersDevSubdomain}.workers.dev`;
  const tmp = mkdtempSync(path.join(tmpdir(), "restore-drill-"));
  const worktree = path.join(tmp, "worktree");
  const evidencePath = evidenceFile(input.repoRoot, input.workspace, ts);
  let evidence: DrillEvidence = {
    _schema_version: "1.0.0",
    ts,
    worker: input.worker,
    run_id: input.runId ?? null,
    status: "running",
    resources: { worktree: null, d1: null, bucket: null, objects: [], kv: null, worker: null },
    manifest: null,
    reorder_check: null,
    sorted_equal: null,
    page: null,
    media: null,
    drill_config: null,
    cleanup: null,
    error: null,
  };
  const record = (patch: Partial<DrillEvidence>): void => {
    evidence = { ...evidence, ...patch };
    mkdirSync(path.dirname(evidencePath), { recursive: true });
    writeFileSync(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
  };
  const createResource = (patch: Partial<DrillResources>): void => record({ resources: { ...evidence.resources, ...patch } });

  const steps = async (): Promise<void> => {
    const manifestKey = input.runId === undefined
      ? await newestManifestKey(deps.runner, input.backupBucket, input.worker)
      : `sites/${input.worker}/${input.runId}/manifest.json`;
    const manifest = parseJson<BackupManifest>(await readBackupObject(deps.runner, input.backupBucket, manifestKey), manifestSchema, "backup manifest");
    const backupExport = path.join(tmp, "backup.sql");
    writeFileSync(backupExport, await readBackupObject(deps.runner, input.backupBucket, manifest.export_key));
    record({
      run_id: manifest.run_id,
      manifest: {
        run_id: manifest.run_id,
        deployed_commit: manifest.deployed_commit,
        export_sha256: manifest.export_sha256,
        emdash_version: manifest.emdash_version,
        emdash_cloudflare_version: manifest.emdash_cloudflare_version,
        media_count: manifest.media.length,
      },
    });
    const probe = manifest.media[0] ?? fleetHalt("MEDIA_HASH_UNVERIFIABLE", "the manifest lists no media, so the drill cannot prove a media sha1", { run_id: manifest.run_id });

    const commitLocal = await deps.git(["cat-file", "-e", `${manifest.deployed_commit}^{commit}`], input.repoRoot);
    if (commitLocal.exitCode !== 0) {
      fleetHalt("DEPLOYED_COMMIT_MISSING_LOCALLY", "deployed_commit is not in the local client repo, the drill runs only local code", { deployed_commit: manifest.deployed_commit });
    }
    createResource({ worktree });
    const added = await deps.git(["worktree", "add", worktree, manifest.deployed_commit], input.repoRoot);
    if (added.exitCode !== 0) {
      halt("EMDASH_BUILD_FAILED", `git worktree add failed: ${added.stderr.trim()}`, PHASE, { deployed_commit: manifest.deployed_commit });
    }
    await deps.build(["bun", "install", "--frozen-lockfile"], worktree, {});

    const reordered = path.join(tmp, "reordered.sql");
    await runExportTool(["reorder", backupExport, reordered]);
    await runExportTool(["check", reordered]);
    record({ reorder_check: { reorder: "ok", check: "ok" } });

    createResource({ d1: name });
    await deps.runner.text(["d1", "create", name], PHASE, "EMDASH_RESOURCE_CREATE_FAILED");
    const d1Id = (await deps.client.listD1Databases()).find((database) => database.name === name)?.uuid
      ?? halt("EMDASH_RESOURCE_CREATE_FAILED", "drill D1 is missing from the account list after create", PHASE, { name });
    await deps.runner.text(["d1", "execute", name, "--remote", "--file", reordered, "--yes"], PHASE, "EMDASH_RESOURCE_CREATE_FAILED");

    const reexport = path.join(tmp, "reexport.sql");
    await deps.runner.exportToFile(["d1", "export", name, "--remote", "--output", reexport], reexport);
    const compared = await runExportTool(["sorted-equal", backupExport, reexport]);
    const counts = compared.match(/a=(\d+) b=(\d+)/) ?? fleetHalt("RESTORE_COMPARE_FAILED", "sorted-equal printed no statement counts", {});
    record({ sorted_equal: { a: Number(counts[1]), b: Number(counts[2]) } });

    createResource({ bucket: name });
    await deps.runner.text(["r2", "bucket", "create", name], PHASE, "EMDASH_RESOURCE_CREATE_FAILED");
    for (const entry of manifest.media) {
      const copy = path.join(tmp, "media-copy");
      await getToFile(deps.runner, input.backupBucket, `${manifest.media_prefix}${entry.storage_key}`, copy);
      createResource({ objects: [...evidence.resources.objects, entry.storage_key] });
      await deps.runner.text(["r2", "object", "put", `${name}/${entry.storage_key}`, "--file", copy, "--remote"], PHASE, "EMDASH_RESOURCE_CREATE_FAILED");
    }

    createResource({ kv: kvTitle });
    await deps.runner.text(["kv", "namespace", "create", kvTitle], PHASE, "EMDASH_RESOURCE_CREATE_FAILED");
    const kvId = (await deps.client.listKvNamespaces()).find((namespace) => namespace.title === kvTitle)?.id
      ?? halt("EMDASH_RESOURCE_CREATE_FAILED", "drill KV namespace is missing from the account list after create", PHASE, { title: kvTitle });

    const config = renderEmdashDrillConfig({ name, compatibilityDate: input.compatibilityDate, d1Name: name, d1Id, mediaBucket: name, kvId, siteUrl });
    writeFileSync(path.join(worktree, WRANGLER_CONFIG_NAME), `${JSON.stringify(config, null, 2)}\n`);
    await deps.build(buildArgs(input.buildCommand), worktree, { SITE: siteUrl });
    const proof = await assertEmdashDeployedConfig(worktree, EMDASH_DRILL_BINDINGS);
    const builtCrons = readJson<{ triggers?: { crons?: string[] } }>(proof.config_path).triggers?.crons ?? [];
    if (builtCrons.length > 0) {
      halt("EMDASH_ENTRY_PROOF_FAILED", "the built drill config declares a cron trigger", PHASE, { crons: builtCrons.length });
    }
    createResource({ worker: name });
    await deps.deployRunner(worktree).text(["deploy"], PHASE, "WRANGLER_DEPLOY_FAILED");

    const page = await fetchUntilOk(deps, `${siteUrl}/`);
    record({ page: { status: page.status } });
    if (page.status !== 200) halt("EMDASH_ENTRY_PROOF_FAILED", `drill page returned HTTP ${page.status}`, PHASE, { status_code: page.status });
    const media = await fetchUntilOk(deps, `${siteUrl}/_emdash/api/media/file/${encodeURI(probe.storage_key)}`);
    if (media.status !== 200) halt("EMDASH_ENTRY_PROOF_FAILED", `drill media returned HTTP ${media.status}`, PHASE, { status_code: media.status, storage_key: probe.storage_key });
    const sha1Match = createHash("sha1").update(media.bytes).digest("hex") === probe.sha1;
    record({ media: { storage_key: probe.storage_key, sha1_match: sha1Match } });
    if (!sha1Match) fleetHalt("MEDIA_HASH_MISMATCH", "drill media sha1 differs from the manifest", { storage_key: probe.storage_key });

    const sendEmail = (await deps.client.workerSettings(name)).bindings.some((binding) => binding.type === "send_email");
    record({ drill_config: { built_crons: builtCrons.length, send_email_binding: sendEmail } });
    if (sendEmail) halt("EMDASH_ENTRY_PROOF_FAILED", "the deployed drill Worker declares a send_email binding", PHASE, { binding: "send_email" });
  };

  // The delete command's output proves nothing. The read-back decides.
  const cleanupStep = async (resource: string, remove: () => Promise<unknown>, gone: () => Promise<boolean>): Promise<CleanupStep> => {
    const removeError = await remove().then(
      () => null,
      (error: Error) => error.message,
    );
    return gone().then(
      (absent): CleanupStep => ({ resource, proven: absent, detail: removeError }),
      (error: Error): CleanupStep => ({ resource, proven: false, detail: error.message }),
    );
  };

  const cleanup = async (): Promise<CleanupStep[]> => {
    const created = evidence.resources;
    const results: CleanupStep[] = [];
    const sequence: Array<() => Promise<CleanupStep>> = [
      ...(created.worker === null ? [] : [() => cleanupStep("worker", () => deps.runner.text(["delete", "--name", name, "--force"], PHASE), async () => !(await deps.client.listWorkerScripts()).some((script) => script.id === name))]),
      ...(created.d1 === null ? [] : [() => cleanupStep("d1", () => deps.runner.text(["d1", "delete", name, "-y"], PHASE), async () => !(await deps.client.listD1Databases()).some((database) => database.name === name))]),
      ...(created.kv === null ? [] : [() => cleanupStep("kv", async () => {
        const id = (await deps.client.listKvNamespaces()).find((namespace) => namespace.title === kvTitle)?.id;
        if (id !== undefined) await deps.runner.text(["kv", "namespace", "delete", "--namespace-id", id, "-y"], PHASE);
      }, async () => !(await deps.client.listKvNamespaces()).some((namespace) => namespace.title === kvTitle))]),
      ...created.objects.map((key) => () => cleanupStep(`object:${key}`, () => deps.runner.text(["r2", "object", "delete", `${name}/${key}`, "--remote"], PHASE), () => objectAbsent(deps.runner, name, key, tmp))),
      ...(created.bucket === null ? [] : [() => cleanupStep("bucket", () => deps.runner.text(["r2", "bucket", "delete", name], PHASE), async () => !(await deps.client.listR2Buckets()).some((bucket) => bucket.name === name))]),
      ...(created.worktree === null ? [] : [() => cleanupStep("worktree", () => deps.git(["worktree", "remove", "--force", worktree], input.repoRoot), async () => !existsSync(worktree))]),
    ];
    for (const step of sequence) results.push(await step());
    return results;
  };

  let passed = false;
  try {
    await steps();
    passed = true;
  } catch (error) {
    record({ error: error instanceof DeployHalt || error instanceof FleetHalt ? { code: error.code, message: error.message } : { code: "UNEXPECTED", message: String(error) } });
    throw error;
  } finally {
    const results = await cleanup();
    const unproven = results.filter((step) => !step.proven);
    record({ cleanup: results, status: passed && unproven.length === 0 ? "passed" : "failed" });
    rmSync(tmp, { recursive: true, force: true });
    if (passed && unproven.length > 0) {
      fleetHalt("DRILL_CLEANUP_UNPROVEN", "a drill resource is still present after its delete", { resources: unproven.map((step) => step.resource).join(","), evidence_path: evidencePath });
    }
  }
  return evidence;
};

const gitInRepo = async (args: string[], cwd: string): Promise<GitResult> => {
  const proc = Bun.spawn({ cmd: ["git", ...args], cwd, stdout: "ignore", stderr: "pipe" });
  const [stderr, exitCode] = await Promise.all([new Response(proc.stderr).text(), proc.exited]);
  return { exitCode, stderr: redact(stripVTControlCharacters(stderr)) };
};

const runBuildCommand = async (command: string[], cwd: string, env: Record<string, string>): Promise<void> => {
  const proc = Bun.spawn({ cmd: command, cwd, env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (exitCode !== 0) {
    halt("EMDASH_BUILD_FAILED", `${command.join(" ")} failed with exit code ${exitCode}: ${redact(stderr.length > 0 ? stderr : stdout)}`, PHASE, { exit_code: exitCode });
  }
};

const fetchOnce = async (url: string): Promise<{ status: number; bytes: Uint8Array }> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  return { status: response.status, bytes: new Uint8Array(await response.arrayBuffer()) };
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" }, "run-id": { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const repoRoot = process.cwd();
  const ctx = siteContext({ repo_root: repoRoot, workspace });
  const evidence = await runDrill(
    {
      runner: createWranglerRunner(ctx.account, false, repoRoot),
      deployRunner: (worktree) => createWranglerRunner(ctx.account, false, worktree),
      client: createCfRestClient(ctx.account, false),
      git: gitInRepo,
      build: runBuildCommand,
      fetchUrl: fetchOnce,
      sleep: Bun.sleep,
      now: () => new Date(),
    },
    {
      repoRoot,
      workspace,
      worker: ctx.workerName,
      backupBucket: ctx.bucket,
      compatibilityDate: ctx.config.worker.compatibility_date,
      buildCommand: ctx.config.worker.build_command,
      workersDevSubdomain: ctx.account.workers_dev_subdomain,
      runId: values["run-id"],
    },
  );
  console.log(
    `restore drill ${evidence.status}: sorted-equal ${evidence.sorted_equal?.a}/${evidence.sorted_equal?.b}, page ${evidence.page?.status}, media sha1 match ${evidence.media?.sha1_match}, cleanup proven by read-back; evidence ${evidenceFile(repoRoot, workspace, evidence.ts)}`,
  );
};

if (import.meta.main) await main();
