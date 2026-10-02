import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, utimesSync, writeFileSync } from "fs";
import { mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { withFleetLock } from "../scripts/libraries/fleet-lock";
import { FleetHalt } from "../scripts/libraries/halt";

let tmp: string;
let fleetPath: string;
let lockPath: string;

beforeEach(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "fleet-lock-test-"));
  fleetPath = path.join(tmp, "fleet.yaml");
  lockPath = `${fleetPath}.lock`;
});

afterEach(async () => {
  await rm(tmp, { recursive: true, force: true });
});

describe("withFleetLock", () => {
  test("a held lock halts FLEET_FILE_LOCKED naming the lock path and age, and leaves the lock in place", async () => {
    writeFileSync(lockPath, "");
    const aged = new Date(Date.now() - 120_000);
    utimesSync(lockPath, aged, aged);
    let ran = false;
    const error = await withFleetLock(fleetPath, async () => { ran = true; }, { retryDelayMs: 5, maxWaitMs: 30 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(FleetHalt);
    const halt = error as FleetHalt;
    expect(halt.code).toBe("FLEET_FILE_LOCKED");
    expect(halt.context.lock_path).toBe(lockPath);
    expect(halt.context.lock_age_seconds).toBeGreaterThanOrEqual(120);
    expect(ran).toBe(false);
    expect(existsSync(lockPath)).toBe(true);
  });

  test("waits for a lock released within the bound", async () => {
    writeFileSync(lockPath, "");
    setTimeout(() => void rm(lockPath), 30);
    expect(await withFleetLock(fleetPath, async () => "done", { retryDelayMs: 5, maxWaitMs: 2000 })).toBe("done");
    expect(existsSync(lockPath)).toBe(false);
  });

  test("releases the lock when the critical section throws", async () => {
    await expect(withFleetLock(fleetPath, async () => { throw new Error("boom"); })).rejects.toThrow("boom");
    expect(existsSync(lockPath)).toBe(false);
  });
});
