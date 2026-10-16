#!/usr/bin/env bun

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { load } from "js-yaml";
import { requestCf, type CfEnvelope } from "../../_shared/libraries/cf-transport";
import type { DeployAccountsRegistry, ResolvedCloudflareAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { resolveEmdashAccount } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import type { WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { createFleetRunner } from "./libraries/fleet-runner";
import registrySchema from "../../dev-cf-workers-deploy/data/deploy-accounts.schema.json";
import { siteContext } from "./libraries/fleet";
import { postGraphql } from "./libraries/health-graphql";

const PHASE = "fleet/watch-install";
export const WATCH_WORKER = "emdash-fleet-watch";
export const WATCH_CRON = "*/10 * * * *";
const WATCH_ENTRY = path.resolve(import.meta.dir, "../kit/fleet-watch/worker.ts");
const POLL_INTERVAL_MS = 60_000;
const POLL_BUDGET_MS = 60 * 60 * 1000;

export class WatchInstallError extends Error {
  readonly context: Record<string, string>;

  constructor(message: string, context: Record<string, string>) {
    super(message);
    this.name = "WatchInstallError";
    this.context = context;
  }
}

export type WatchConfig = {
  name: string;
  main: string;
  compatibility_date: string;
  compatibility_flags: string[];
  r2_buckets: Array<{ binding: string; bucket_name: string }>;
  send_email: Array<{ name: string }>;
  vars: { FROM_EMAIL: string; FROM_NAME: string };
  triggers: { crons: string[] };
  workers_dev: boolean;
};

export const renderWatchConfig = (input: {
  main: string;
  bucket: string;
  senderDomain: string;
  accountLabel: string;
  compatibilityDate: string;
}): WatchConfig => ({
  name: WATCH_WORKER,
  main: input.main,
  compatibility_date: input.compatibilityDate,
  compatibility_flags: ["nodejs_compat"],
  r2_buckets: [{ binding: "BACKUP", bucket_name: input.bucket }],
  send_email: [{ name: "ALERT" }],
  vars: { FROM_EMAIL: `alerts@${input.senderDomain}`, FROM_NAME: `${input.accountLabel} alerts` },
  triggers: { crons: [WATCH_CRON] },
  workers_dev: false,
});

type SettingsReadback = { bindings?: Array<{ type?: string; name?: string }> };
type SubdomainReadback = { enabled?: boolean };
type SchedulesReadback = { schedules?: Array<{ cron?: string }> };
type InvocationsData = {
  viewer?: { accounts?: Array<{ workersInvocationsAdaptive?: Array<{ sum?: { requests?: number } }> }> };
};

export type WatchInstallDeps = {
  runner: WranglerRunner;
  get: <T>(apiPath: string, operation: string) => Promise<CfEnvelope<T>>;
  graphql: <T>(query: string, variables: Record<string, unknown>, operation: string) => Promise<T>;
  mkdtemp: () => string;
  writeFile: (filePath: string, content: string) => void;
  cleanup: (dir: string) => void;
  sleep: (milliseconds: number) => Promise<void>;
  now: () => Date;
};

export type WatchInstallInput = {
  bucket: string;
  senderDomain: string;
  accountLabel: string;
  compatibilityDate: string;
};

export type WatchInstallResult = { worker: string; waited_minutes: number };

const assertSettings = (settings: SettingsReadback): void => {
  const bindings = settings.bindings ?? [];
  if (!bindings.some((binding) => binding.type === "send_email" && binding.name === "ALERT")) {
    throw new WatchInstallError(`${WATCH_WORKER} settings lack the ALERT send_email binding`, {});
  }
  if (!bindings.some((binding) => binding.type === "r2_bucket" && binding.name === "BACKUP")) {
    throw new WatchInstallError(`${WATCH_WORKER} settings lack the BACKUP r2 binding`, {});
  }
};

const assertWorkersDevOff = (subdomain: SubdomainReadback): void => {
  if (subdomain.enabled !== false) {
    throw new WatchInstallError(`${WATCH_WORKER} workers.dev subdomain is enabled`, {});
  }
};

const assertCron = (schedules: SchedulesReadback): void => {
  if (!(schedules.schedules ?? []).some((entry) => entry.cron === WATCH_CRON)) {
    throw new WatchInstallError(`${WATCH_WORKER} schedules lack the ${WATCH_CRON} cron`, {});
  }
};

const WATCH_INVOCATIONS = `query($accountTag: string!, $scriptName: string!, $since: ISO8601DateTime!) {
  viewer { accounts(filter: {accountTag: $accountTag}) {
    workersInvocationsAdaptive(filter: {scriptName: $scriptName, datetime_gt: $since}, limit: 100) {
      sum { requests }
    }
  }}
}`;

const invocationCount = (data: InvocationsData): number =>
  (data.viewer?.accounts?.[0]?.workersInvocationsAdaptive ?? []).reduce(
    (total, group) => total + (group.sum?.requests ?? 0),
    0,
  );

// The first cron after a deploy can lag; poll until one invocation is on record (design D7).
const awaitFirstInvocation = async (deps: WatchInstallDeps, accountId: string, since: Date): Promise<number> => {
  const started = deps.now().getTime();
  for (;;) {
    const count = invocationCount(
      await deps.graphql<InvocationsData>(
        WATCH_INVOCATIONS,
        { accountTag: accountId, scriptName: WATCH_WORKER, since: since.toISOString() },
        "fleet/watch-install-poll",
      ),
    );
    if (count > 0) return deps.now().getTime() - started;
    const waited = deps.now().getTime() - started;
    if (waited >= POLL_BUDGET_MS) {
      throw new WatchInstallError(`no ${WATCH_WORKER} invocation within 60 minutes of deploy`, {});
    }
    await deps.sleep(POLL_INTERVAL_MS);
  }
};

export const installWatch = async (
  deps: WatchInstallDeps,
  input: WatchInstallInput,
  accountId: string,
): Promise<WatchInstallResult> => {
  const dir = deps.mkdtemp();
  const configPath = path.join(dir, "wrangler.jsonc");
  try {
    deps.writeFile(configPath, `${JSON.stringify(renderWatchConfig({ ...input, main: WATCH_ENTRY }), null, 2)}\n`);
    await deps.runner.text(["deploy", "--config", configPath], PHASE, "WRANGLER_DEPLOY_FAILED");
    const deployedAt = deps.now();
    assertSettings(await deps.get<SettingsReadback>(`/workers/scripts/${WATCH_WORKER}/settings`, `${PHASE}/settings`).then((response) => response.result));
    assertWorkersDevOff(await deps.get<SubdomainReadback>(`/workers/scripts/${WATCH_WORKER}/subdomain`, `${PHASE}/subdomain`).then((response) => response.result));
    assertCron(await deps.get<SchedulesReadback>(`/workers/scripts/${WATCH_WORKER}/schedules`, `${PHASE}/schedules`).then((response) => response.result));
    return { worker: WATCH_WORKER, waited_minutes: Math.round((await awaitFirstInvocation(deps, accountId, deployedAt)) / 60_000) };
  } finally {
    deps.cleanup(dir);
  }
};

const readRegistry = async (repoRoot: string): Promise<DeployAccountsRegistry> => {
  const registryPath = path.join(repoRoot, ".spec/shared/infrastructure/deploy-accounts.yaml");
  const registry = load(await readFile(registryPath, "utf8"));
  assertValidSchema(registrySchema, registry, registryPath);
  return registry as DeployAccountsRegistry;
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const repoRoot = process.cwd();
  const ctx = siteContext({ repo_root: repoRoot, workspace });
  const { senderDomain } = resolveEmdashAccount(await readRegistry(repoRoot), ctx.config);
  const accountBase = `https://api.cloudflare.com/client/v4/accounts/${ctx.account.resolved_account_id}`;
  const result = await installWatch(
    {
      runner: createFleetRunner(ctx.account, false, repoRoot),
      get: <T>(apiPath: string, operation: string): Promise<CfEnvelope<T>> =>
        requestCf<T>({
          auth: { apiToken: ctx.account.resolved_api_token, baseUrl: accountBase },
          path: apiPath,
          init: { method: "GET" },
          operation,
          dryRun: false,
          dryRunResult: {} as T,
        }),
      graphql: <T>(query: string, variables: Record<string, unknown>, operation: string): Promise<T> =>
        postGraphql<T>(ctx.account, query, variables, operation),
      mkdtemp: () => mkdtempSync(path.join(tmpdir(), "fleet-watch-")),
      writeFile: writeFileSync,
      cleanup: (dir: string) => rmSync(dir, { recursive: true, force: true }),
      sleep: (milliseconds: number) => Bun.sleep(milliseconds),
      now: () => new Date(),
    },
    {
      bucket: ctx.bucket,
      senderDomain,
      accountLabel: ctx.account.label,
      compatibilityDate: new Date().toISOString().slice(0, 10),
    },
    ctx.account.resolved_account_id,
  );
  console.log(`${result.worker} deployed, bindings and cron read back, first invocation after ${result.waited_minutes} min`);
};

if (import.meta.main) await main();
