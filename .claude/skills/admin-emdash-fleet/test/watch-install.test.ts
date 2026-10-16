import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { CfEnvelope } from "../../_shared/libraries/cf-transport";
import type { WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { fakeRunner, replay, type FakeRunner } from "./helpers/fake-runner";
import {
  WATCH_CRON,
  WATCH_WORKER,
  WatchInstallError,
  installWatch,
  renderWatchConfig,
  type WatchInstallDeps,
  type WatchInstallInput,
} from "../scripts/run-watch-install";

const ENTRY = path.resolve(import.meta.dir, "../kit/fleet-watch/worker.ts");
const ACCOUNT_ID = "acct-1";
const INPUT: WatchInstallInput = {
  bucket: "client-backups",
  senderDomain: "agency.example.com",
  accountLabel: "tamdoma-primary",
  compatibilityDate: "2026-10-02",
};

const READBACKS: Record<string, unknown> = {
  [`/workers/scripts/${WATCH_WORKER}/settings`]: {
    bindings: [
      { type: "send_email", name: "ALERT" },
      { type: "r2_bucket", name: "BACKUP", bucket_name: "client-backups" },
    ],
  },
  [`/workers/scripts/${WATCH_WORKER}/subdomain`]: { enabled: false },
  [`/workers/scripts/${WATCH_WORKER}/schedules`]: { schedules: [{ cron: WATCH_CRON }] },
};

type World = {
  deps: WatchInstallDeps;
  runner: FakeRunner;
  gets: string[];
  graphqlCalls: Array<{ variables: Record<string, unknown> }>;
  sleeps: number[];
  writes: Array<{ path: string; content: string }>;
  cleaned: string[];
};

const makeDeps = (
  readbacks: Record<string, unknown> = READBACKS,
  invocations: number[] = [1],
  deployFail?: Error,
): World => {
  const runner = fakeRunner({
    respond: (args) => {
      const result = replay(args);
      if (deployFail !== undefined && args[0] === "deploy") throw deployFail;
      return result;
    },
  });
  let clock = new Date("2026-10-03T00:00:00Z").getTime();
  const gets: string[] = [];
  const graphqlCalls: Array<{ variables: Record<string, unknown> }> = [];
  const sleeps: number[] = [];
  const writes: Array<{ path: string; content: string }> = [];
  const cleaned: string[] = [];
  const deps: WatchInstallDeps = {
    runner,
    get: <T>(apiPath: string): Promise<CfEnvelope<T>> => {
      gets.push(apiPath);
      const result = readbacks[apiPath];
      if (result === undefined) return Promise.reject(new Error(`unexpected GET ${apiPath}`));
      return Promise.resolve({ success: true, result: result as T });
    },
    graphql: <T>(_query: string, variables: Record<string, unknown>): Promise<T> => {
      graphqlCalls.push({ variables });
      const requests = invocations.length > 0 ? invocations.shift() : 0;
      return Promise.resolve({
        viewer: { accounts: [{ workersInvocationsAdaptive: [{ sum: { requests } }] }] },
      } as T);
    },
    mkdtemp: () => mkdtempSync(path.join(tmpdir(), "watch-install-test-")),
    writeFile: (filePath, content) => {
      writes.push({ path: filePath, content });
    },
    cleanup: (dir) => {
      cleaned.push(dir);
      rmSync(dir, { recursive: true, force: true });
    },
    sleep: (milliseconds) => {
      clock += milliseconds;
      sleeps.push(milliseconds);
      return Promise.resolve();
    },
    now: () => new Date(clock),
  };
  return { deps, runner, gets, graphqlCalls, sleeps, writes, cleaned };
};

describe("renderWatchConfig", () => {
  test("locks the worker name, bindings, vars, cron and workers_dev", () => {
    const config = renderWatchConfig({ ...INPUT, main: ENTRY });
    expect(config).toEqual({
      name: "emdash-fleet-watch",
      main: ENTRY,
      compatibility_date: "2026-10-02",
      compatibility_flags: ["nodejs_compat"],
      r2_buckets: [{ binding: "BACKUP", bucket_name: "client-backups" }],
      send_email: [{ name: "ALERT" }],
      vars: { FROM_EMAIL: "alerts@agency.example.com", FROM_NAME: "tamdoma-primary alerts" },
      triggers: { crons: ["*/10 * * * *"] },
      workers_dev: false,
    });
  });
});

describe("installWatch", () => {
  test("writes wrangler.jsonc in a temp dir, deploys with --config and cleans up", async () => {
    const world = makeDeps();
    const result = await installWatch(world.deps, INPUT, ACCOUNT_ID);
    expect(world.writes).toHaveLength(1);
    const { path: configPath, content } = world.writes[0];
    expect(path.basename(configPath)).toBe("wrangler.jsonc");
    expect(JSON.parse(content)).toEqual(renderWatchConfig({ ...INPUT, main: ENTRY }));
    expect(world.runner.calls).toEqual([["deploy", "--config", configPath]]);
    expect(world.cleaned).toEqual([path.dirname(configPath)]);
    expect(result).toEqual({ worker: WATCH_WORKER, waited_minutes: 0 });
  });
  test("reads back settings, subdomain and schedules", async () => {
    const world = makeDeps();
    await installWatch(world.deps, INPUT, ACCOUNT_ID);
    expect(world.gets).toEqual([
      `/workers/scripts/${WATCH_WORKER}/settings`,
      `/workers/scripts/${WATCH_WORKER}/subdomain`,
      `/workers/scripts/${WATCH_WORKER}/schedules`,
    ]);
  });
  test("settings without the ALERT send_email binding fail", async () => {
    const readbacks = {
      ...READBACKS,
      [`/workers/scripts/${WATCH_WORKER}/settings`]: { bindings: [{ type: "r2_bucket", name: "BACKUP" }] },
    };
    await expect(installWatch(makeDeps(readbacks).deps, INPUT, ACCOUNT_ID)).rejects.toThrow("ALERT send_email binding");
  });
  test("settings without the BACKUP r2 binding fail", async () => {
    const readbacks = {
      ...READBACKS,
      [`/workers/scripts/${WATCH_WORKER}/settings`]: { bindings: [{ type: "send_email", name: "ALERT" }] },
    };
    await expect(installWatch(makeDeps(readbacks).deps, INPUT, ACCOUNT_ID)).rejects.toThrow("BACKUP r2 binding");
  });
  test("an enabled workers.dev subdomain fails", async () => {
    const readbacks = { ...READBACKS, [`/workers/scripts/${WATCH_WORKER}/subdomain`]: { enabled: true } };
    await expect(installWatch(makeDeps(readbacks).deps, INPUT, ACCOUNT_ID)).rejects.toThrow("workers.dev subdomain is enabled");
  });
  test("schedules without the */10 cron fail", async () => {
    const readbacks = { ...READBACKS, [`/workers/scripts/${WATCH_WORKER}/schedules`]: { schedules: [{ cron: "0 3 * * *" }] } };
    await expect(installWatch(makeDeps(readbacks).deps, INPUT, ACCOUNT_ID)).rejects.toThrow(WATCH_CRON);
  });
  test("polls GraphQL every 60 s until the first invocation and records the wait", async () => {
    const world = makeDeps(READBACKS, [0, 0, 2]);
    const result = await installWatch(world.deps, INPUT, ACCOUNT_ID);
    expect(world.graphqlCalls).toHaveLength(3);
    expect(world.sleeps).toEqual([60_000, 60_000]);
    expect(result.waited_minutes).toBe(2);
    expect(world.graphqlCalls[0].variables).toMatchObject({ accountTag: ACCOUNT_ID, scriptName: WATCH_WORKER });
  });
  test("fails when no invocation lands within 60 minutes", async () => {
    const world = makeDeps(READBACKS, []);
    await expect(installWatch(world.deps, INPUT, ACCOUNT_ID)).rejects.toBeInstanceOf(WatchInstallError);
    expect(world.sleeps).toHaveLength(60);
  });
  test("a failed deploy propagates and the temp dir is still removed", async () => {
    const world = makeDeps(READBACKS, [1], new Error("deploy boom"));
    await expect(installWatch(world.deps, INPUT, ACCOUNT_ID)).rejects.toThrow("deploy boom");
    expect(world.cleaned).toHaveLength(1);
    expect(world.gets).toEqual([]);
  });
});
