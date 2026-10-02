import { closeSync, mkdirSync, openSync, statSync, unlinkSync } from "fs";
import path from "path";
import { fleetHalt } from "./halt";

export type FleetLockOptions = { retryDelayMs: number; maxWaitMs: number };

export const DEFAULT_FLEET_LOCK_OPTIONS: FleetLockOptions = { retryDelayMs: 50, maxWaitMs: 10_000 };

const isExists = (error: unknown): boolean => (error as NodeJS.ErrnoException).code === "EEXIST";

const acquire = async (lockPath: string, { retryDelayMs, maxWaitMs }: FleetLockOptions): Promise<number> => {
  const deadline = Date.now() + maxWaitMs;
  for (;;) {
    try {
      return openSync(lockPath, "wx");
    } catch (error) {
      if (!isExists(error)) throw error;
    }
    if (Date.now() >= deadline) {
      return fleetHalt(
        "FLEET_FILE_LOCKED",
        "fleet file lock is held. Remove the lock file only after confirming no register is running",
        { lock_path: lockPath, lock_age_seconds: Math.round((Date.now() - statSync(lockPath).mtimeMs) / 1000), waited_ms: maxWaitMs },
      );
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  }
};

export const withFleetLock = async <T>(fleetPath: string, run: () => Promise<T>, options: FleetLockOptions = DEFAULT_FLEET_LOCK_OPTIONS): Promise<T> => {
  const lockPath = `${fleetPath}.lock`;
  mkdirSync(path.dirname(lockPath), { recursive: true });
  const fd = await acquire(lockPath, options);
  try {
    return await run();
  } finally {
    closeSync(fd);
    unlinkSync(lockPath);
  }
};
