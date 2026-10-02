import { describe, expect, test } from "bun:test";
import type { Alert } from "../scripts/libraries/contracts";
import {
  AlertTestError,
  FleetWatchMissingError,
  alertTest,
  type AlertTestDeps,
  type AlertTestInput,
  type SentRecord,
} from "../scripts/run-alert-test";

const INPUT: AlertTestInput = { workspace: "ws-1", workerName: "fleet-site", alertInbox: "ops@agency.example.com" };

type World = {
  deps: AlertTestDeps;
  sentReads: number;
  sleeps: number[];
  written: Alert[];
};

const makeDeps = (scripts: string[], sentResponses: Array<SentRecord | null>): World => {
  let clock = new Date("2026-10-03T00:00:00Z").getTime();
  const queue = [...sentResponses];
  const written: Alert[] = [];
  const sleeps: number[] = [];
  const world: World = {
    sentReads: 0,
    sleeps,
    written,
    deps: {
      listWorkerScripts: () => Promise.resolve(scripts.map((id) => ({ id }))),
      writeAlert: (alert) => {
        written.push(alert);
        return Promise.resolve("sha");
      },
      readSent: () => {
        world.sentReads += 1;
        return Promise.resolve(queue.length > 0 ? queue.shift() ?? null : null);
      },
      newId: () => "alert-test-20261003T000000Z-deadbeef",
      now: () => new Date(clock),
      sleep: (milliseconds) => {
        clock += milliseconds;
        sleeps.push(milliseconds);
        return Promise.resolve();
      },
    },
  };
  return world;
};

const DELIVERED: SentRecord = { ok: true, message_id: "msg-1", sent_at: "2026-10-03T00:10:00Z" };

describe("alertTest", () => {
  test("halts FLEET_WATCH_MISSING naming the watch-install command when the worker is absent", async () => {
    const world = makeDeps(["other-worker"], []);
    let thrown: unknown;
    try {
      await alertTest(world.deps, INPUT);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(FleetWatchMissingError);
    expect((thrown as FleetWatchMissingError).code).toBe("FLEET_WATCH_MISSING");
    expect((thrown as FleetWatchMissingError).message).toContain("watch-install");
    expect(world.written).toEqual([]);
  });
  test("writes a source:health alert named Alert test and exits on ok:true + message_id", async () => {
    const world = makeDeps(["emdash-fleet-watch"], [null, DELIVERED]);
    const alert = await alertTest(world.deps, INPUT);
    expect(world.written).toHaveLength(1);
    const queued = world.written[0];
    expect(queued).toMatchObject({
      id: "alert-test-20261003T000000Z-deadbeef",
      source: "health",
      worker: "fleet-site",
      alert_inbox: "ops@agency.example.com",
      subject: "Alert test",
    });
    expect(queued.body).toContain("ws-1");
    expect(queued.body).toContain("fleet-site");
    expect(alert.id).toBe(queued.id);
    expect(world.sentReads).toBe(2);
    expect(world.sleeps).toEqual([60_000]);
  });
  test("keeps polling when the sent record lacks a message_id", async () => {
    const world = makeDeps(["emdash-fleet-watch"], [{ ok: false }, { ok: true }, DELIVERED]);
    await alertTest(world.deps, INPUT);
    expect(world.sentReads).toBe(3);
    expect(world.sleeps).toEqual([60_000, 60_000]);
  });
  test("fails non-zero when no delivered record appears within 60 minutes", async () => {
    const world = makeDeps(["emdash-fleet-watch"], []);
    await expect(alertTest(world.deps, INPUT)).rejects.toBeInstanceOf(AlertTestError);
    expect(world.sleeps).toHaveLength(60);
    expect(world.sentReads).toBe(61);
  });
});
