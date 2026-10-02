#!/usr/bin/env bun

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createWranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { writeHealthHeartbeat } from "./libraries/backup-store";
import type { HealthHeartbeat } from "./libraries/contracts";
import { resolveSite } from "./libraries/fleet";
import type { HeartbeatInput } from "./write-heartbeat";

const PHASE = "health/heartbeat";

export const toHealthHeartbeat = (input: HeartbeatInput): HealthHeartbeat => ({
  run_id: input.run_id,
  kind: "health",
  started_at: input.started_at,
  finished_at: input.finished_at,
  sites: input.sites.map(({ worker, status, alert_inbox }) => ({ worker, status, alert_inbox })),
});

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" }, results: { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const resultsPath = values.results ?? halt("INVALID_CONFIG", "--results is required", PHASE);
  const input = JSON.parse(readFileSync(resultsPath, "utf8")) as HeartbeatInput;
  const repoRoot = process.cwd();
  const ctx = resolveSite({ repo_root: repoRoot, workspace });
  await writeHealthHeartbeat(createWranglerRunner(ctx.account, false, repoRoot), ctx.bucket, toHealthHeartbeat(input));
  console.log(`heartbeat ok: ${input.sites.length} site(s) in account ${ctx.account.label}`);
};

if (import.meta.main) await main();
