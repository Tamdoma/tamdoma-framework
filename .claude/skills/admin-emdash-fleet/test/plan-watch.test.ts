import { describe, expect, test } from "bun:test";
import type { Alert, FleetHeartbeat, WatchState } from "../scripts/libraries/contracts";
import { planWatch } from "../kit/fleet-watch/plan-watch";
import worker, { buildSend, runWatch, type WatchEnv } from "../kit/fleet-watch/worker";

// Anchored to the real clock: runWatch() uses new Date(), so fixture ages must be relative to now.
const NOW = new Date();
const minutesAgo = (minutes: number): string => new Date(NOW.getTime() - minutes * 60_000).toISOString();

const alert = (id: string, inbox = "ops@example.test"): Alert => ({
  _schema_version: "1.0.0",
  id,
  created_at: minutesAgo(10),
  source: "health",
  worker: "site-a",
  alert_inbox: inbox,
  subject: `subject ${id}`,
  body: `body ${id}`,
});

const heartbeat = (kind: FleetHeartbeat["kind"], finishedAt: string, inboxes: string[]): FleetHeartbeat => ({
  run_id: "run-1",
  kind,
  started_at: finishedAt,
  finished_at: finishedAt,
  sites: inboxes.map((inbox, i) => ({ worker: `site-${i}`, status: "ok", alert_inbox: inbox })),
});

const emptyState = (): WatchState => ({ runner_alerts: [] });

describe("planWatch", () => {
  test("sends every queued alert", () => {
    const queued = [alert("a"), alert("b")];
    const plan = planWatch(NOW, [], queued, emptyState());
    expect(plan.sends).toEqual(queued);
    expect(plan.runnerAlerts).toEqual([]);
  });

  test("runner alert once per stale period", () => {
    const stale = heartbeat("health", minutesAgo(200), ["ops@example.test"]);
    const first = planWatch(NOW, [stale], [], emptyState());
    expect(first.runnerAlerts).toEqual([
      { inbox: "ops@example.test", kind: "health", heartbeat_finished_at: stale.finished_at },
    ]);
    const state: WatchState = {
      runner_alerts: [
        { inbox: "ops@example.test", kind: "health", sent_for_heartbeat_finished_at: stale.finished_at },
      ],
    };
    const second = planWatch(NOW, [stale], [], state);
    expect(second.runnerAlerts).toEqual([]);
  });

  test("re-arms only after a fresher heartbeat itself goes stale", () => {
    const first = heartbeat("health", minutesAgo(200), ["ops@example.test"]);
    const fresher = heartbeat("health", minutesAgo(130), ["ops@example.test"]);
    const state: WatchState = {
      runner_alerts: [
        { inbox: "ops@example.test", kind: "health", sent_for_heartbeat_finished_at: first.finished_at },
      ],
    };
    const plan = planWatch(NOW, [fresher], [], state);
    expect(plan.runnerAlerts).toEqual([
      { inbox: "ops@example.test", kind: "health", heartbeat_finished_at: fresher.finished_at },
    ]);
  });

  test("fresh heartbeat clears staleness", () => {
    const fresh = heartbeat("health", minutesAgo(30), ["ops@example.test"]);
    const plan = planWatch(NOW, [fresh], [], emptyState());
    expect(plan.runnerAlerts).toEqual([]);
  });

  test("both kinds stale alert each inbox per kind", () => {
    const heartbeats = [
      heartbeat("health", minutesAgo(200), ["ops@example.test", "dev@example.test"]),
      heartbeat("backup", minutesAgo(2000), ["ops@example.test", "dev@example.test"]),
    ];
    const plan = planWatch(NOW, heartbeats, [], emptyState());
    expect(plan.runnerAlerts).toHaveLength(4);
    for (const kind of ["health", "backup"] as const) {
      for (const inbox of ["ops@example.test", "dev@example.test"]) {
        expect(plan.runnerAlerts).toContainEqual({
          inbox,
          kind,
          heartbeat_finished_at: heartbeats.find((h) => h.kind === kind)!.finished_at,
        });
      }
    }
  });

  test("backup at boundary age is not stale", () => {
    const plan = planWatch(NOW, [heartbeat("backup", minutesAgo(1560), ["ops@example.test"])], [], emptyState());
    expect(plan.runnerAlerts).toEqual([]);
  });
});

type Store = Map<string, string>;

const fakeBucket = (store: Store) => ({
  async list(options: { prefix?: string; delimiter?: string; cursor?: string }) {
    const prefix = options.prefix ?? "";
    const keys = [...store.keys()].filter((key) => key.startsWith(prefix));
    const objects: Array<{ key: string }> = [];
    for (const key of keys) {
      const rest = key.slice(prefix.length);
      if (options.delimiter && rest.includes(options.delimiter)) continue;
      objects.push({ key });
    }
    return { objects, truncated: false };
  },
  async get(key: string) {
    const value = store.get(key);
    return value === undefined ? null : { json: async () => JSON.parse(value) };
  },
  async head(key: string) {
    return store.has(key) ? { key } : null;
  },
  async put(key: string, value: string) {
    store.set(key, value);
    return { key };
  },
  async delete(key: string) {
    store.delete(key);
  },
});

type SendArgs = { from: { name: string; email: string }; to: string; subject: string; text: string };

type SendResult = { messageId?: string; message_id?: string };

const fakeEnv = (
  store: Store,
  send: (args: SendArgs) => Promise<SendResult>,
): { env: WatchEnv; calls: SendArgs[] } => {
  const calls: SendArgs[] = [];
  const env: WatchEnv = {
    BACKUP: fakeBucket(store),
    ALERT: {
      send: async (args: SendArgs) => {
        calls.push(args);
        return send(args);
      },
    },
    FROM_NAME: "TAMDOMA alerts",
    FROM_EMAIL: "alerts@tamdoma.test",
  };
  return { env, calls };
};

const okSend = async (_args: SendArgs): Promise<SendResult> => ({ messageId: "msg-1" });

const putAlert = (store: Store, a: Alert): void => {
  store.set(`_alerts/${a.id}.json`, JSON.stringify(a));
};

describe("fleet-watch worker", () => {
  test("fetch returns 404", async () => {
    const response = await worker.fetch();
    expect(response.status).toBe(404);
  });

  test("buildSend carries name and email on from", () => {
    const { env } = fakeEnv(new Map(), okSend);
    const send = buildSend(alert("a"), env);
    expect(send.from).toEqual({ name: "TAMDOMA alerts", email: "alerts@tamdoma.test" });
    expect(send.to).toBe("ops@example.test");
    expect(send.subject).toBe("subject a");
    expect(send.text).toBe("body a");
  });

  test("sent and failed objects are never listed as queued", async () => {
    const store: Store = new Map();
    putAlert(store, alert("queued-1"));
    store.set("_alerts/sent/old.json", JSON.stringify({ ok: true, message_id: "m", sent_at: minutesAgo(5) }));
    store.set(
      "_alerts/failed/broken.json",
      JSON.stringify({ ok: false, error: "x", attempts: 1, last_attempt_at: minutesAgo(5) }),
    );
    const { env, calls } = fakeEnv(store, okSend);
    await runWatch(env);
    expect(calls.map((call) => call.subject)).toEqual(["subject queued-1"]);
    expect(store.has("_alerts/queued-1.json")).toBe(false);
    expect(JSON.parse(store.get("_alerts/sent/queued-1.json")!)).toMatchObject({ ok: true, message_id: "msg-1" });
  });

  test("queued alert with a prior failed record still sends", async () => {
    const store: Store = new Map();
    putAlert(store, alert("retry-me"));
    store.set(
      "_alerts/failed/retry-me.json",
      JSON.stringify({ ok: false, error: "boom", attempts: 2, last_attempt_at: minutesAgo(10) }),
    );
    const { env, calls } = fakeEnv(store, okSend);
    await runWatch(env);
    expect(calls).toHaveLength(1);
    expect(calls[0].from).toEqual({ name: "TAMDOMA alerts", email: "alerts@tamdoma.test" });
    expect(store.has("_alerts/retry-me.json")).toBe(false);
    expect(JSON.parse(store.get("_alerts/failed/retry-me.json")!).attempts).toBe(2);
  });

  test("failed send writes failed record and keeps alert queued", async () => {
    const store: Store = new Map();
    putAlert(store, alert("flaky"));
    const { env } = fakeEnv(store, async () => {
      throw new Error("smtp down");
    });
    await runWatch(env);
    const failed = JSON.parse(store.get("_alerts/failed/flaky.json")!);
    expect(failed).toMatchObject({ ok: false, error: "smtp down", attempts: 1 });
    expect(store.has("_alerts/flaky.json")).toBe(true);
    expect(store.has("_alerts/sent/flaky.json")).toBe(false);
  });

  test("send without messageId counts as failure and retry succeeds", async () => {
    const store: Store = new Map();
    putAlert(store, alert("two-phase"));
    const { env: failEnv } = fakeEnv(store, async () => ({}));
    await runWatch(failEnv);
    expect(JSON.parse(store.get("_alerts/failed/two-phase.json")!)).toMatchObject({ ok: false, attempts: 1 });
    expect(store.has("_alerts/two-phase.json")).toBe(true);

    const { env } = fakeEnv(store, async () => ({ message_id: "snake-id" }));
    await runWatch(env);
    const sent = JSON.parse(store.get("_alerts/sent/two-phase.json")!);
    expect(sent).toMatchObject({ ok: true, message_id: "snake-id" });
    expect(store.has("_alerts/two-phase.json")).toBe(false);
  });

  test("stale heartbeats send runner alerts and write watch-state", async () => {
    const store: Store = new Map();
    store.set("_runner/health-heartbeat.json", JSON.stringify(heartbeat("health", minutesAgo(300), ["ops@example.test"])));
    store.set("_runner/backup-heartbeat.json", JSON.stringify(heartbeat("backup", minutesAgo(10), ["ops@example.test"])));
    const { env, calls } = fakeEnv(store, okSend);
    await runWatch(env);
    expect(calls).toHaveLength(1);
    expect(calls[0].to).toBe("ops@example.test");
    expect(calls[0].subject).toContain("health heartbeat stale");
    expect(calls[0].subject).toContain("TAMDOMA alerts");
    const state = JSON.parse(store.get("_runner/watch-state.json")!) as WatchState;
    expect(state.runner_alerts).toEqual([
      { inbox: "ops@example.test", kind: "health", sent_for_heartbeat_finished_at: minutesAgo(300) },
    ]);
    const sentKeys = [...store.keys()].filter((key) => key.startsWith("_alerts/sent/runner-health-"));
    expect(sentKeys).toHaveLength(1);
    expect(JSON.parse(store.get(sentKeys[0])!)).toMatchObject({ ok: true, message_id: "msg-1" });
  });

  test("recorded runner alert suppresses resend for same stale period", async () => {
    const store: Store = new Map();
    const finished = minutesAgo(300);
    store.set("_runner/health-heartbeat.json", JSON.stringify(heartbeat("health", finished, ["ops@example.test"])));
    store.set("_runner/backup-heartbeat.json", JSON.stringify(heartbeat("backup", minutesAgo(10), ["ops@example.test"])));
    const { env, calls } = fakeEnv(store, okSend);
    await runWatch(env);
    await runWatch(env);
    expect(calls).toHaveLength(1);
  });

  test("failed runner send does not record state and retries next run", async () => {
    const store: Store = new Map();
    store.set("_runner/health-heartbeat.json", JSON.stringify(heartbeat("health", minutesAgo(300), ["ops@example.test"])));
    let calls = 0;
    const { env } = fakeEnv(store, async () => {
      calls += 1;
      throw new Error("smtp down");
    });
    await runWatch(env);
    expect(store.has("_runner/watch-state.json")).toBe(false);
    const failedKeys = [...store.keys()].filter((key) => key.startsWith("_alerts/failed/runner-health-"));
    expect(failedKeys).toHaveLength(1);
    expect(JSON.parse(store.get(failedKeys[0])!)).toMatchObject({ ok: false, error: "smtp down", attempts: 1 });
    const ok = fakeEnv(store, okSend);
    await runWatch(ok.env);
    expect(calls).toBe(1);
    const state = JSON.parse(store.get("_runner/watch-state.json")!) as WatchState;
    expect(state.runner_alerts).toHaveLength(1);
  });
});
