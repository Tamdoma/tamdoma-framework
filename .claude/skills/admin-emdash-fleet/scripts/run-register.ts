#!/usr/bin/env bun

import { existsSync } from "fs";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { parseArgs } from "util";
import { dump } from "js-yaml";
import { createCfRestClient, type CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import type { WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { createFleetRunner } from "./libraries/fleet-runner";
import runRecordSchema from "../data/backup-run-record.schema.json";
import { readBackupObject } from "./libraries/backup-store";
import type { BackupRunRecord, Fleet, FleetSite, SiteContext, SiteResult } from "./libraries/contracts";
import { addSite, readFleet, siteContext } from "./libraries/fleet";
import { DEFAULT_FLEET_LOCK_OPTIONS, type FleetLockOptions, withFleetLock } from "./libraries/fleet-lock";
import { fleetHalt } from "./libraries/halt";

export type SpawnResult = { stdout: string; stderr: string; exitCode: number };

export type RegisterDeps = {
  connect: (ctx: SiteContext) => { client: Pick<CfRestClient, "listR2Buckets">; runner: WranglerRunner };
  spawn: (cmd: string[], cwd: string) => Promise<SpawnResult>;
  writeFile: (filePath: string, content: string) => Promise<void>;
  env: Record<string, string | undefined>;
};

export class RegisterBackupError extends Error {
  readonly context: Record<string, string | number>;

  constructor(message: string, context: Record<string, string | number>) {
    super(message);
    this.name = "RegisterBackupError";
    this.context = context;
  }
}

const siteResultSchema = {
  type: "object",
  required: ["worker", "status", "alert_inbox", "account_label", "run_id"],
  properties: {
    worker: { type: "string", minLength: 1 },
    status: { enum: ["ok", "failed"] },
    alert_inbox: { type: "string" },
    account_label: { type: "string" },
    run_id: { type: "string" },
  },
};

const EMPTY_FLEET: Fleet = { _schema_version: "1.0.0", sites: [] };

const parseSiteResult = ({ stdout, stderr, exitCode }: SpawnResult): SiteResult => {
  const lastLine = stdout.trim().split("\n").pop() ?? "";
  try {
    const result: SiteResult = JSON.parse(lastLine);
    assertValidSchema(siteResultSchema, result, "backup-site result");
    return result;
  } catch (error) {
    throw new RegisterBackupError(`backup-site.ts printed no SiteResult on its last line (exit code ${exitCode}): ${stderr}`, {
      exit_code: exitCode,
      last_line: lastLine,
      stderr,
      cause: String(error),
    });
  }
};

export const runRegister = async (deps: RegisterDeps, site: FleetSite, lockOptions: FleetLockOptions = DEFAULT_FLEET_LOCK_OPTIONS): Promise<SiteResult> => {
  const ctx = siteContext(site);
  const { client, runner } = deps.connect(ctx);
  if (!(await client.listR2Buckets()).some((bucket) => bucket.name === ctx.bucket)) {
    fleetHalt("FLEET_SETUP_MISSING", "backup bucket does not exist in the account. Run the one-time command: admin-emdash-fleet setup", {
      bucket: ctx.bucket,
      account_label: ctx.account.label,
    });
  }
  const fleetPath = deps.env.EMDASH_FLEET_FILE || fleetHalt("FLEET_FILE_MISSING", "EMDASH_FLEET_FILE is unset or empty");
  await withFleetLock(
    fleetPath,
    async () => {
      const current = existsSync(fleetPath) ? readFleet(fleetPath) : EMPTY_FLEET;
      const updated = addSite(current, site);
      if (updated !== current) await deps.writeFile(fleetPath, dump(updated));
    },
    lockOptions,
  );

  const spawned = await deps.spawn(["bun", path.join(import.meta.dir, "backup-site.ts"), "--workspace", site.workspace], site.repo_root);
  const result = parseSiteResult(spawned);
  const record: BackupRunRecord = JSON.parse(await readBackupObject(runner, ctx.bucket, `_runner/backup/${result.worker}.json`));
  assertValidSchema(runRecordSchema, record, "backup run record");
  if (record.status !== "ok") {
    throw new RegisterBackupError(`backup failed: ${record.error?.code}: ${record.error?.message}`, {
      worker: record.worker,
      run_id: record.run_id,
      error_code: record.error?.code ?? "",
      error_message: record.error?.message ?? "",
    });
  }
  return result;
};

const spawnCaptured = async (cmd: string[], cwd: string): Promise<SpawnResult> => {
  const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe", cwd });
  const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { stdout, stderr, exitCode };
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", "register");
  const repoRoot = process.cwd();
  const result = await runRegister(
    {
      connect: (ctx) => ({ client: createCfRestClient(ctx.account, false), runner: createFleetRunner(ctx.account, false, ctx.appRoot) }),
      spawn: spawnCaptured,
      writeFile: async (filePath, content) => {
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, content);
      },
      env: process.env,
    },
    { repo_root: repoRoot, workspace },
  );
  console.log(`registered ${result.worker} (${workspace}), backup ${result.run_id} ok`);
};

if (import.meta.main) await main();
