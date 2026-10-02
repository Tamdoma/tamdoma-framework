#!/usr/bin/env bun

import { parseArgs } from "node:util";
import { createCfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { DeployHalt, halt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { createWranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { compactTimestamp } from "./backup-site";
import { NOT_FOUND, readBackupObject, writeAlert } from "./libraries/backup-store";
import type { Alert } from "./libraries/contracts";
import { siteContext } from "./libraries/fleet";
import { WATCH_WORKER } from "./run-watch-install";

const PHASE = "fleet/alert-test";
const POLL_INTERVAL_MS = 60_000;
const POLL_BUDGET_MS = 60 * 60 * 1000;

// FLEET_WATCH_MISSING has no member in the shared FleetHaltCode union; keep it local to this route.
export class FleetWatchMissingError extends Error {
  readonly code = "FLEET_WATCH_MISSING";

  constructor() {
    super(
      `FLEET_WATCH_MISSING: ${WATCH_WORKER} is not deployed on this account. Install it once per account: ` +
        `bun .claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts --workspace <workspace> (the admin-emdash-fleet watch-install route)`,
    );
    this.name = "FleetWatchMissingError";
  }
}

export class AlertTestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AlertTestError";
  }
}

export type SentRecord = { ok?: boolean; message_id?: string; sent_at?: string };

export type AlertTestDeps = {
  listWorkerScripts: () => Promise<Array<{ id: string }>>;
  writeAlert: (alert: Alert) => Promise<unknown>;
  readSent: (id: string) => Promise<SentRecord | null>;
  newId: () => string;
  now: () => Date;
  sleep: (milliseconds: number) => Promise<void>;
};

export type AlertTestInput = {
  workspace: string;
  workerName: string;
  alertInbox: string;
};

const sent = (record: SentRecord | null): record is SentRecord & { ok: true; message_id: string } =>
  record !== null && record.ok === true && typeof record.message_id === "string" && record.message_id.length > 0;

export const alertTest = async (deps: AlertTestDeps, input: AlertTestInput): Promise<Alert> => {
  if (!(await deps.listWorkerScripts()).some((script) => script.id === WATCH_WORKER)) {
    throw new FleetWatchMissingError();
  }
  const alert: Alert = {
    _schema_version: "1.0.0",
    id: deps.newId(),
    created_at: deps.now().toISOString(),
    source: "health",
    worker: input.workerName,
    alert_inbox: input.alertInbox,
    subject: "Alert test",
    body: `Alert test for workspace ${input.workspace}: the ${WATCH_WORKER} worker on the account of ${input.workerName} should send this alert to its inbox.`,
  };
  await deps.writeAlert(alert);
  const started = deps.now().getTime();
  for (;;) {
    if (sent(await deps.readSent(alert.id))) return alert;
    const waited = deps.now().getTime() - started;
    if (waited >= POLL_BUDGET_MS) {
      throw new AlertTestError(`_alerts/sent/${alert.id}.json did not show ok:true with a message_id within 60 minutes`);
    }
    await deps.sleep(POLL_INTERVAL_MS);
  }
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({ options: { workspace: { type: "string" } }, strict: true });
  const workspace = values.workspace ?? halt("INVALID_CONFIG", "--workspace is required", PHASE);
  const repoRoot = process.cwd();
  const ctx = siteContext({ repo_root: repoRoot, workspace });
  const runner = createWranglerRunner(ctx.account, false, repoRoot);
  const client = createCfRestClient(ctx.account, false);
  const alert = await alertTest(
    {
      listWorkerScripts: () => client.listWorkerScripts(),
      writeAlert: (value) => writeAlert(runner, ctx.bucket, value),
      readSent: (id) =>
        readBackupObject(runner, ctx.bucket, `_alerts/sent/${id}.json`).then(
          (text) => JSON.parse(text) as SentRecord,
          (error: Error) => {
            if (error instanceof DeployHalt && NOT_FOUND.test(error.message)) return null;
            throw error;
          },
        ),
      newId: () => `alert-test-${compactTimestamp(new Date())}-${crypto.randomUUID().slice(0, 8)}`,
      now: () => new Date(),
      sleep: (milliseconds: number) => Bun.sleep(milliseconds),
    },
    {
      workspace,
      workerName: ctx.workerName,
      alertInbox:
        ctx.config.worker.emdash?.alert_inbox ?? halt("INVALID_CONFIG", "worker.emdash.alert_inbox is missing", PHASE, { worker: ctx.workerName }),
    },
  );
  console.log(`alert test passed: ${alert.id} delivered by ${WATCH_WORKER}`);
};

if (import.meta.main) await main();
