#!/usr/bin/env bun

import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { validateWithSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import { compactTimestamp } from "./backup-site";
import type { Fleet, FleetSite, SiteResult } from "./libraries/contracts";
import { readFleet } from "./libraries/fleet";
import type { HeartbeatInput } from "./write-heartbeat";

export type Spawn = (cmd: string[], cwd: string) => Promise<{ code: number; stdout: string }>;

export type RunBackupDeps = { spawn: Spawn; now: () => Date; tmpRoot: string };

type SiteOutcome = { site: FleetSite; result: SiteResult };

const BACKUP_SITE = path.join(import.meta.dir, "backup-site.ts");
const WRITE_HEARTBEAT = path.join(import.meta.dir, "write-heartbeat.ts");

const siteResultSchema = {
  type: "object",
  required: ["worker", "status", "alert_inbox", "account_label", "run_id"],
  properties: {
    worker: { type: "string", minLength: 1 },
    status: { enum: ["ok", "failed"] },
    alert_inbox: { type: "string", minLength: 1 },
    account_label: { type: "string", minLength: 1 },
    run_id: { type: "string", minLength: 1 },
  },
};

const lastLineResult = (stdout: string): SiteResult | null => {
  const lastLine = stdout.trim().split("\n").at(-1) ?? "";
  try {
    const value: SiteResult = JSON.parse(lastLine);
    return validateWithSchema(siteResultSchema, value) ? value : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

// A child that dies before its result line has no account or inbox to report. It still counts as failed and is left out of the heartbeats.
const deadResult = (site: FleetSite): SiteResult => ({ worker: site.workspace, status: "failed", alert_inbox: "", account_label: "", run_id: "" });

export class RepoRootMissingError extends Error {
  constructor(repoRoot: string) {
    super(`repo_root ${repoRoot} does not exist`);
    this.name = "RepoRootMissingError";
  }
}

const backupOne = async (site: FleetSite, spawn: Spawn): Promise<SiteOutcome> => {
  const child = await spawn(["bun", BACKUP_SITE, "--workspace", site.workspace], site.repo_root).catch((error: Error) => {
    if (!(error instanceof RepoRootMissingError)) throw error;
    console.error(`${site.workspace}: ${error.message}`);
    return null;
  });
  if (child === null) return { site, result: deadResult(site) };
  const { code, stdout } = child;
  const reported = lastLineResult(stdout);
  if (reported === null) console.error(`${site.workspace}: backup-site exited ${code} without a result line`);
  return { site, result: reported === null ? deadResult(site) : { ...reported, status: code === 0 ? reported.status : "failed" } };
};

const writeAccountHeartbeat = async (outcomes: SiteOutcome[], input: Omit<HeartbeatInput, "sites">, deps: RunBackupDeps): Promise<number> => {
  const dir = mkdtempSync(path.join(deps.tmpRoot, "backup-heartbeat-"));
  try {
    const resultsFile = path.join(dir, "results.json");
    writeFileSync(resultsFile, JSON.stringify({ ...input, sites: outcomes.map(({ result }) => result) } satisfies HeartbeatInput));
    const { code } = await deps.spawn(["bun", WRITE_HEARTBEAT, "--workspace", outcomes[0].site.workspace, "--results", resultsFile], outcomes[0].site.repo_root);
    return code;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const groupByAccount = (outcomes: SiteOutcome[]): SiteOutcome[][] => [
  ...outcomes
    .filter(({ result }) => result.account_label !== "")
    .reduce((groups, outcome) => groups.set(outcome.result.account_label, [...(groups.get(outcome.result.account_label) ?? []), outcome]), new Map<string, SiteOutcome[]>())
    .values(),
];

export const runBackup = async (fleet: Fleet, deps: RunBackupDeps): Promise<number> => {
  const startedAt = deps.now();
  const outcomes: SiteOutcome[] = [];
  for (const site of fleet.sites) outcomes.push(await backupOne(site, deps.spawn));
  const input = { run_id: compactTimestamp(startedAt), started_at: startedAt.toISOString(), finished_at: deps.now().toISOString() };
  const heartbeatCodes: number[] = [];
  for (const group of groupByAccount(outcomes)) heartbeatCodes.push(await writeAccountHeartbeat(group, input, deps));
  for (const { result } of outcomes) console.log(`${result.worker}: ${result.status}`);
  return outcomes.every(({ result }) => result.status === "ok") && heartbeatCodes.every((code) => code === 0) ? 0 : 1;
};

const ORDINARY_ENV = /^(PATH|HOME|USER|LOGNAME|SHELL|LANG|LC_ALL|TMPDIR|TZ|BUN_INSTALL|TERM|XDG_.+)$/;

export const childEnv = (parent: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(parent).filter((entry): entry is [string, string] => ORDINARY_ENV.test(entry[0]) && entry[1] !== undefined));

// Each child loads its own client repo's .env from cwd. Bun keeps inherited values over .env values, so the parent's credentials must not be inherited.
export const bunSpawn: Spawn = async (cmd, cwd) => {
  if (!existsSync(cwd)) throw new RepoRootMissingError(cwd);
  const proc = Bun.spawn({ cmd, cwd, env: childEnv(process.env), stdout: "pipe", stderr: "inherit" });
  const [stdout, code] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
  return { code, stdout };
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { fleet: { type: "string" } }, strict: true });
  const fleetPath = values.fleet ?? halt("INVALID_CONFIG", "--fleet is required", "backup/run");
  process.exit(await runBackup(readFleet(fleetPath), { spawn: bunSpawn, now: () => new Date(), tmpRoot: tmpdir() }));
};

if (import.meta.main) await main();
