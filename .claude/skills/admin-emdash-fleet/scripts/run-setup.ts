#!/usr/bin/env bun

import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";
import { createCfRestClient, type CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { DeployHalt, halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { createWranglerRunner, type WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import type { SiteContext } from "./libraries/contracts";
import { siteContext } from "./libraries/fleet";

const PHASE = "setup";
const LOCK_NAME = "backups-30d";
const LOCK_DAYS = 30;
const EXPIRY_NAME = "expire-31d";
const EXPIRY_DAYS = 31;
const RULE_PREFIX = "sites/";

export type SetupRule = { name: string; prefix: string; days: number };

export type SetupRecord = {
  _schema_version: "1.0.0";
  ts: string;
  bucket_created: boolean;
  lock_rule: SetupRule;
  expiry_rule: SetupRule;
  lock_proof: { key: string; delete_refused: boolean; get_succeeded: true };
};

type LabelledRule = { name: string; enabled: boolean; prefix: string; detail: string };

// wrangler prints each rule as labelled lines (`name:`, `enabled:`, `prefix:`, then `condition:` for locks or `action:` for lifecycle).
const parseLabelled = (stdout: string, detailLabel: "condition" | "action"): LabelledRule[] =>
  stripVTControlCharacters(stdout)
    .split("\n")
    .flatMap((line): Array<[string, string]> => {
      const match = line.match(/^(name|enabled|prefix|condition|action):\s+(.+?)\s*$/);
      return match ? [[match[1], match[2]]] : [];
    })
    .reduce<LabelledRule[]>((rules, [label, value]) => {
      if (label === "name") return [...rules, { name: value, enabled: false, prefix: "", detail: "" }];
      const current = rules[rules.length - 1];
      const updated: LabelledRule =
        label === "enabled" ? { ...current, enabled: value === "Yes" }
        : label === "prefix" ? { ...current, prefix: value }
        : label === detailLabel ? { ...current, detail: value }
        : current;
      return [...rules.slice(0, -1), updated];
    }, []);

const enabledRules = (rules: LabelledRule[], daysPattern: RegExp): SetupRule[] =>
  rules.flatMap((rule): SetupRule[] => {
    const days = rule.detail.match(daysPattern);
    return rule.enabled && days ? [{ name: rule.name, prefix: rule.prefix, days: Number(days[1]) }] : [];
  });

export const parseLockRules = (stdout: string): SetupRule[] =>
  enabledRules(parseLabelled(stdout, "condition"), /^after (\d+) days?$/);

export const parseLifecycleRules = (stdout: string): SetupRule[] =>
  enabledRules(parseLabelled(stdout, "action"), /Expire objects after (\d+) days?/);

const sameRule = (a: SetupRule, b: SetupRule): boolean => a.name === b.name && a.prefix === b.prefix && a.days === b.days;

const ensureRule = async (
  runner: WranglerRunner,
  kind: "lock" | "lifecycle",
  bucket: string,
  addTail: string[],
  parse: (stdout: string) => SetupRule[],
  expected: SetupRule,
): Promise<SetupRule> => {
  const phase = `${PHASE}/${kind}`;
  const listArgs = ["r2", "bucket", kind, "list", bucket];
  const present = (stdout: string): SetupRule | undefined => parse(stdout).find((rule) => sameRule(rule, expected));
  const existing = present(await runner.text(listArgs, phase, "EMDASH_RESOURCE_CREATE_FAILED"));
  if (existing) return existing;
  await runner.text(["r2", "bucket", kind, "add", bucket, ...addTail], phase, "EMDASH_RESOURCE_CREATE_FAILED");
  return (
    present(await runner.text(listArgs, phase, "EMDASH_RESOURCE_CREATE_FAILED")) ??
    halt("EMDASH_RESOURCE_CREATE_FAILED", `${kind} list does not show the expected rule after add`, phase, {
      rule_name: expected.name,
      rule_prefix: expected.prefix,
      rule_days: expected.days,
    })
  );
};

const compactTimestamp = (now: Date): string => now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");

const proveLock = async (runner: WranglerRunner, bucket: string, key: string): Promise<SetupRecord["lock_proof"]> => {
  const phase = `${PHASE}/lock-proof`;
  const target = `${bucket}/${key}`;
  const dir = await mkdtemp(path.join(tmpdir(), "fleet-lockproof-"));
  try {
    const file = path.join(dir, "proof.txt");
    await writeFile(file, key);
    await runner.text(["r2", "object", "put", target, "--file", file, "--remote"], phase, "EMDASH_RESOURCE_CREATE_FAILED");
    // The delete's output and exit code prove nothing under a lock. Only the get below is evidence.
    const deleteRefused = await runner.text(["r2", "object", "delete", target, "--remote"], phase, "EMDASH_RESOURCE_CREATE_FAILED").then(
      () => false,
      (error: Error): boolean => {
        if (error instanceof DeployHalt) return true;
        throw error;
      },
    );
    await runner.text(["r2", "object", "get", target, "--file", path.join(dir, "readback.txt"), "--remote"], phase, "EMDASH_RESOURCE_CREATE_FAILED");
    return { key, delete_refused: deleteRefused, get_succeeded: true };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

export const runSetup = async (
  runner: WranglerRunner,
  client: Pick<CfRestClient, "listR2Buckets">,
  ctx: Pick<SiteContext, "bucket">,
  now: Date,
): Promise<SetupRecord> => {
  const hasBucket = async (): Promise<boolean> => (await client.listR2Buckets()).some((bucket) => bucket.name === ctx.bucket);
  const bucketCreated = !(await hasBucket());
  if (bucketCreated) {
    await runner.text(["r2", "bucket", "create", ctx.bucket], `${PHASE}/bucket`, "EMDASH_RESOURCE_CREATE_FAILED");
    if (!(await hasBucket())) halt("EMDASH_RESOURCE_CREATE_FAILED", "bucket is missing from the account list after create", `${PHASE}/bucket`);
  }
  const lockRule = await ensureRule(
    runner,
    "lock",
    ctx.bucket,
    [LOCK_NAME, RULE_PREFIX, "--retention-days", String(LOCK_DAYS)],
    parseLockRules,
    { name: LOCK_NAME, prefix: RULE_PREFIX, days: LOCK_DAYS },
  );
  const expiryRule = await ensureRule(
    runner,
    "lifecycle",
    ctx.bucket,
    [EXPIRY_NAME, RULE_PREFIX, "--expire-days", String(EXPIRY_DAYS), "--force"],
    parseLifecycleRules,
    { name: EXPIRY_NAME, prefix: RULE_PREFIX, days: EXPIRY_DAYS },
  );
  const ts = compactTimestamp(now);
  return {
    _schema_version: "1.0.0",
    ts,
    bucket_created: bucketCreated,
    lock_rule: lockRule,
    expiry_rule: expiryRule,
    lock_proof: await proveLock(runner, ctx.bucket, `${RULE_PREFIX}_lockproof/${ts}`),
  };
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { repo: { type: "string" }, workspace: { type: "string" } }, strict: true });
  const repoRoot = values.repo ?? halt("INVALID_CONFIG", "--repo is required", PHASE);
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const ctx = siteContext({ repo_root: repoRoot, workspace });
  const record = await runSetup(createWranglerRunner(ctx.account, false, repoRoot), createCfRestClient(ctx.account, false), ctx, new Date());
  const recordDir = path.join(repoRoot, ".spec", "workspaces", workspace, "infrastructure");
  const recordPath = path.join(recordDir, `fleet-setup-${record.ts}.json`);
  await mkdir(recordDir, { recursive: true });
  await writeFile(recordPath, `${JSON.stringify(record, null, 2)}\n`);
  console.log(`setup ok: lock ${record.lock_rule.days}d, expiry ${record.expiry_rule.days}d, lock proof read back; record ${recordPath}`);
};

if (import.meta.main) await main();
