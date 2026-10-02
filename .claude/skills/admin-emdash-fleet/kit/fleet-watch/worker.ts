import type { Alert, FleetHeartbeat, WatchState } from "../../scripts/libraries/contracts";
import { planWatch, type RunnerAlert } from "./plan-watch";

type R2ObjectBody = { json: () => Promise<unknown> };

type R2List = { objects: Array<{ key: string }>; truncated: boolean; cursor?: string };

type R2Bucket = {
  list(options: { prefix?: string; delimiter?: string; cursor?: string }): Promise<R2List>;
  get(key: string): Promise<R2ObjectBody | null>;
  head(key: string): Promise<unknown | null>;
  put(key: string, value: string): Promise<unknown>;
  delete(key: string): Promise<void>;
};

type SendArgs = { from: { name: string; email: string }; to: string; subject: string; text: string };

type SendEmail = { send(args: SendArgs): Promise<{ messageId?: string; message_id?: string }> };

export type WatchEnv = {
  BACKUP: R2Bucket;
  ALERT: SendEmail;
  FROM_NAME: string;
  FROM_EMAIL: string;
};

export const buildSend = (alert: Alert, env: WatchEnv): SendArgs => ({
  from: { name: env.FROM_NAME, email: env.FROM_EMAIL },
  to: alert.alert_inbox,
  subject: alert.subject,
  text: alert.body,
});

const readJson = async <T>(bucket: R2Bucket, key: string): Promise<T | null> => {
  const object = await bucket.get(key);
  return object === null ? null : ((await object.json()) as T);
};

const listQueuedKeys = async (bucket: R2Bucket): Promise<string[]> => {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page: R2List = await bucket.list({ prefix: "_alerts/", delimiter: "/", cursor });
    keys.push(...page.objects.map((object) => object.key));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return keys;
};

const recordFailure = async (env: WatchEnv, alert: Alert, error: unknown, now: Date): Promise<void> => {
  const prior = await readJson<{ attempts?: number }>(env.BACKUP, `_alerts/failed/${alert.id}.json`);
  await env.BACKUP.put(
    `_alerts/failed/${alert.id}.json`,
    JSON.stringify({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      attempts: (prior?.attempts ?? 0) + 1,
      last_attempt_at: now.toISOString(),
    }),
  );
};

const deliverQueued = async (env: WatchEnv, alert: Alert, now: Date): Promise<void> => {
  try {
    const result = await env.ALERT.send(buildSend(alert, env));
    const messageId = result?.messageId ?? result?.message_id;
    if (!messageId) throw new Error("send returned no messageId");
    await env.BACKUP.put(
      `_alerts/sent/${alert.id}.json`,
      JSON.stringify({ ok: true, message_id: messageId, sent_at: now.toISOString() }),
    );
    await env.BACKUP.delete(`_alerts/${alert.id}.json`);
    if ((await env.BACKUP.head(`_alerts/${alert.id}.json`)) !== null) {
      throw new Error(`_alerts/${alert.id}.json still present after delete`);
    }
  } catch (error) {
    await recordFailure(env, alert, error, now);
  }
};

const runnerAlert = (runner: RunnerAlert, env: WatchEnv, now: Date): Alert => ({
  _schema_version: "1.0.0",
  id: `runner-${runner.kind}-${runner.inbox}-${runner.heartbeat_finished_at}`,
  created_at: now.toISOString(),
  source: "runner",
  worker: "emdash-fleet-watch",
  alert_inbox: runner.inbox,
  subject: `${env.FROM_NAME}: ${runner.kind} heartbeat stale`,
  body:
    `No ${runner.kind} heartbeat has completed on ${env.FROM_NAME} since ${runner.heartbeat_finished_at}. ` +
    "The fleet runner may be down; this alert was sent by the emdash-fleet-watch worker.",
});

// Runner alerts are synthetic (never queued), so the sent record is the only durable proof of delivery.
const deliverRunner = async (env: WatchEnv, runner: RunnerAlert, now: Date): Promise<boolean> => {
  const alert = runnerAlert(runner, env, now);
  try {
    const result = await env.ALERT.send(buildSend(alert, env));
    const messageId = result?.messageId ?? result?.message_id;
    if (!messageId) throw new Error("send returned no messageId");
    await env.BACKUP.put(
      `_alerts/sent/${alert.id}.json`,
      JSON.stringify({ ok: true, message_id: messageId, sent_at: now.toISOString() }),
    );
    return true;
  } catch (error) {
    await env.BACKUP.put(
      `_alerts/failed/${alert.id}.json`,
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
        attempts: 1,
        last_attempt_at: now.toISOString(),
      }),
    );
    return false;
  }
};

export const runWatch = async (env: WatchEnv): Promise<void> => {
  const now = new Date();
  const [backupHeartbeat, healthHeartbeat, state, queuedKeys] = await Promise.all([
    readJson<FleetHeartbeat>(env.BACKUP, "_runner/backup-heartbeat.json"),
    readJson<FleetHeartbeat>(env.BACKUP, "_runner/health-heartbeat.json"),
    readJson<WatchState>(env.BACKUP, "_runner/watch-state.json"),
    listQueuedKeys(env.BACKUP),
  ]);
  const queued: Alert[] = [];
  for (const key of queuedKeys) {
    const alert = await readJson<Alert>(env.BACKUP, key);
    if (alert !== null) queued.push(alert);
  }
  const heartbeats = [backupHeartbeat, healthHeartbeat].filter(
    (heartbeat): heartbeat is FleetHeartbeat => heartbeat !== null,
  );
  const watchState: WatchState = state ?? { runner_alerts: [] };
  const plan = planWatch(now, heartbeats, queued, watchState);
  for (const alert of plan.sends) {
    await deliverQueued(env, alert, now);
  }
  let stateChanged = false;
  for (const runner of plan.runnerAlerts) {
    if (await deliverRunner(env, runner, now)) {
      watchState.runner_alerts.push({
        inbox: runner.inbox,
        kind: runner.kind,
        sent_for_heartbeat_finished_at: runner.heartbeat_finished_at,
      });
      stateChanged = true;
    }
  }
  if (stateChanged) {
    await env.BACKUP.put("_runner/watch-state.json", JSON.stringify(watchState));
  }
};

export default {
  fetch(): Response {
    return new Response("Not found", { status: 404 });
  },
  async scheduled(_controller: unknown, env: WatchEnv, _ctx: unknown): Promise<void> {
    await runWatch(env);
  },
};
