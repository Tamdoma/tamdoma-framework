import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DeployHalt } from "../../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "../../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import type { WranglerRunner } from "../../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import alertSchema from "../../data/alert.schema.json";
import runRecordSchema from "../../data/backup-run-record.schema.json";
import heartbeatSchema from "../../data/fleet-heartbeat.schema.json";
import type { Alert, BackupRunRecord, FleetHeartbeat, HealthHeartbeat } from "./contracts";
import { fleetHalt } from "./halt";

const PHASE = "fleet/backup-store";
const WRITE_ONCE_PREFIX = "sites/";

const sha256File = (file: string): string => createHash("sha256").update(readFileSync(file)).digest("hex");

const withTempDir = async <T>(use: (dir: string) => Promise<T>): Promise<T> => {
  const dir = mkdtempSync(path.join(tmpdir(), "backup-store-"));
  try {
    return await use(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const getToFile = (runner: WranglerRunner, bucket: string, key: string, file: string): Promise<string> =>
  runner.text(["r2", "object", "get", `${bucket}/${key}`, "--file", file, "--remote"], PHASE);

export const readBackupObject = (runner: WranglerRunner, bucket: string, key: string): Promise<string> =>
  withTempDir(async (dir) => {
    const file = path.join(dir, "object");
    await getToFile(runner, bucket, key, file);
    return readFileSync(file, "utf8");
  });

export const NOT_FOUND = /does not exist|not found|NoSuchKey|404/i;

// The worker's last run record, or null when the bucket has none. Any other read failure propagates.
export const readRunRecord = async (runner: WranglerRunner, bucket: string, worker: string): Promise<BackupRunRecord | null> => {
  const text = await readBackupObject(runner, bucket, `_runner/backup/${worker}.json`).catch((error: Error) => {
    if (error instanceof DeployHalt && NOT_FOUND.test(error.message)) return null;
    throw error;
  });
  if (text === null) return null;
  const record: BackupRunRecord = JSON.parse(text);
  assertValidSchema(runRecordSchema, record, "backup run record");
  return record;
};

export const objectExists = (runner: WranglerRunner, bucket: string, key: string): Promise<boolean> =>
  withTempDir(async (dir) => {
    try {
      await getToFile(runner, bucket, key, path.join(dir, "object"));
      return true;
    } catch (error) {
      if (error instanceof DeployHalt) return false;
      throw error;
    }
  });

export const uploadBackupObject = async (runner: WranglerRunner, bucket: string, key: string, file: string): Promise<string> => {
  if (key.startsWith(WRITE_ONCE_PREFIX) && (await objectExists(runner, bucket, key))) {
    fleetHalt("BACKUP_KEY_EXISTS", "sites/ backup keys are write-once", { bucket, key });
  }
  await runner.text(["r2", "object", "put", `${bucket}/${key}`, "--file", file, "--remote"], PHASE);
  const expected = sha256File(file);
  const actual = await withTempDir(async (dir) => {
    const readback = path.join(dir, "object");
    await getToFile(runner, bucket, key, readback);
    return sha256File(readback);
  });
  if (actual !== expected) {
    fleetHalt("UPLOAD_READBACK_MISMATCH", "read-back sha256 differs from the uploaded file", { bucket, key, expected_sha256: expected, actual_sha256: actual });
  }
  return expected;
};

const uploadJson = async <T>(runner: WranglerRunner, bucket: string, key: string, schema: object, value: T, label: string): Promise<string> => {
  assertValidSchema(schema, value, label);
  return withTempDir(async (dir) => {
    const file = path.join(dir, "object.json");
    writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
    return uploadBackupObject(runner, bucket, key, file);
  });
};

export const writeAlert = (runner: WranglerRunner, bucket: string, alert: Alert): Promise<string> =>
  uploadJson(runner, bucket, `_alerts/${alert.id}.json`, alertSchema, alert, "alert");

export const writeRunRecord = (runner: WranglerRunner, bucket: string, record: BackupRunRecord): Promise<string> =>
  uploadJson(runner, bucket, `_runner/backup/${record.worker}.json`, runRecordSchema, record, "backup run record");

export const writeHeartbeat = (runner: WranglerRunner, bucket: string, heartbeat: FleetHeartbeat): Promise<string> =>
  uploadJson(runner, bucket, "_runner/backup-heartbeat.json", heartbeatSchema, heartbeat, "fleet heartbeat");

export const writeHealthHeartbeat = (runner: WranglerRunner, bucket: string, heartbeat: HealthHeartbeat): Promise<string> =>
  uploadJson(runner, bucket, "_runner/health-heartbeat.json", heartbeatSchema, heartbeat, "fleet heartbeat");
