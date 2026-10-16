import { afterAll, beforeAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Alert, BackupRunRecord, FleetHeartbeat } from "../scripts/libraries/contracts";
import { FleetHalt } from "../scripts/libraries/halt";
import {
  objectExists,
  readBackupObject,
  uploadBackupObject,
  writeAlert,
  writeHeartbeat,
  writeRunRecord,
} from "../scripts/libraries/backup-store";
import { fakeRunner, replay, type FakeRunner } from "./helpers/fake-runner";

const BUCKET = "fleet-backups";
const LEAKY_EXPORT_STDOUT =
  "Uploading to https://x.r2.cloudflarestorage.com/d1-export/abc.sql?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=deadbeef";

type Bucket = Map<string, Buffer>;

const sha256 = (text: string | Buffer): string => createHash("sha256").update(text).digest("hex");

const fileArg = (args: string[]): string => args[args.indexOf("--file") + 1];
const objectArg = (args: string[]): string => args[3].slice(`${BUCKET}/`.length);

const bucketRunner = (store: Bucket, corruptGet = false): FakeRunner =>
  fakeRunner({
    respond: (args) => {
      if (args[0] === "d1") return replay(args, { case: "p3-d1-export", mutate: (r) => ({ ...r, stdout: LEAKY_EXPORT_STDOUT }) });
      if (args[0] !== "r2" || args[1] !== "object") throw new Error(`unexpected command ${args.join(" ")}`);
      if (args[2] === "put") {
        store.set(objectArg(args), readFileSync(fileArg(args)));
        return replay(args);
      }
      const body = store.get(objectArg(args));
      if (body === undefined) return replay(args, { case: "p3-r2-object-get-absent" });
      const bytes = corruptGet ? Buffer.concat([body, Buffer.from("x")]) : body;
      return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": bytes.toString() } });
    },
  });

let dir: string;
let source: string;
const SOURCE_TEXT = "backup body\n";

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "backup-store-test-"));
  source = path.join(dir, "source.txt");
  writeFileSync(source, SOURCE_TEXT);
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const alert: Alert = {
  _schema_version: "1.0.0",
  id: "alert-1",
  created_at: "2026-10-02T00:00:00Z",
  source: "backup",
  worker: "site-a",
  alert_inbox: "ops@example.com",
  subject: "backup failed",
  body: "details",
};

const record: BackupRunRecord = {
  _schema_version: "1.0.0",
  run_id: "20261002T000000Z",
  worker: "site-a",
  status: "ok",
  started_at: "2026-10-02T00:00:00Z",
  finished_at: "2026-10-02T00:01:00Z",
  manifest_key: "sites/site-a/20261002T000000Z/manifest.json",
  alert_inbox: "ops@example.com",
  error: null,
};

const heartbeat: FleetHeartbeat = {
  run_id: "20261002T000000Z",
  kind: "backup",
  started_at: "2026-10-02T00:00:00Z",
  finished_at: "2026-10-02T00:01:00Z",
  sites: [{ worker: "site-a", status: "ok", alert_inbox: "ops@example.com" }],
};

const catchHalt = async (run: Promise<unknown>): Promise<FleetHalt> => {
  const error = await run.then(
    () => {
      throw new Error("expected FleetHalt");
    },
    (e: Error) => e,
  );
  expect(error).toBeInstanceOf(FleetHalt);
  return error as FleetHalt;
};

test("criterion 1: upload puts, reads back, and returns the sha256", async () => {
  const store: Bucket = new Map();
  const runner = bucketRunner(store);
  const digest = await uploadBackupObject(runner, BUCKET, "sites/site-a/run/d1.sql", source);
  expect(digest).toBe(sha256(SOURCE_TEXT));
  expect(runner.calls.map((c) => c.slice(0, 3).join(" "))).toEqual(["r2 object get", "r2 object put", "r2 object get"]);
  expect(runner.calls[1]).toEqual(["r2", "object", "put", `${BUCKET}/sites/site-a/run/d1.sql`, "--file", source, "--remote"]);
  expect(runner.calls[2].slice(0, 4)).toEqual(["r2", "object", "get", `${BUCKET}/sites/site-a/run/d1.sql`]);
  expect(runner.calls[2].slice(-1)).toEqual(["--remote"]);
});

test("criterion 1: readback mismatch halts UPLOAD_READBACK_MISMATCH with key and both digests", async () => {
  const halt = await catchHalt(uploadBackupObject(bucketRunner(new Map(), true), BUCKET, "sites/site-a/run/d1.sql", source));
  expect(halt.code).toBe("UPLOAD_READBACK_MISMATCH");
  expect(halt.context).toMatchObject({
    key: "sites/site-a/run/d1.sql",
    expected_sha256: sha256(SOURCE_TEXT),
    actual_sha256: sha256(`${SOURCE_TEXT}x`),
  });
});

test("criterion 2: existing sites/ key is refused with BACKUP_KEY_EXISTS and not rewritten", async () => {
  const store: Bucket = new Map();
  const runner = bucketRunner(store);
  await uploadBackupObject(runner, BUCKET, "sites/site-a/run/d1.sql", source);
  const second = bucketRunner(store);
  const halt = await catchHalt(uploadBackupObject(second, BUCKET, "sites/site-a/run/d1.sql", source));
  expect(halt.code).toBe("BACKUP_KEY_EXISTS");
  expect(second.calls.some((c) => c[2] === "put")).toBe(false);
});

test("criterion 3: _runner/ and _alerts/ keys may be overwritten", async () => {
  const store: Bucket = new Map();
  const runner = bucketRunner(store);
  for (const key of ["_runner/x.json", "_alerts/y.json"]) {
    await uploadBackupObject(runner, BUCKET, key, source);
    const next = path.join(dir, "next.txt");
    writeFileSync(next, "second");
    expect(await uploadBackupObject(runner, BUCKET, key, next)).toBe(sha256("second"));
    expect(store.get(key)?.toString()).toBe("second");
  }
});

test("criterion 4: readBackupObject returns text via --file and removes the temp file", async () => {
  const store: Bucket = new Map([["_runner/x.json", Buffer.from("hello")]]);
  const runner = bucketRunner(store);
  expect(await readBackupObject(runner, BUCKET, "_runner/x.json")).toBe("hello");
  expect(runner.calls).toHaveLength(1);
  expect(runner.calls[0]).toContain("--file");
  expect(runner.calls[0]).not.toContain("--pipe");
  expect(existsSync(fileArg(runner.calls[0]))).toBe(false);
});

test("criterion 5: objectExists true on success, false on DeployHalt, rethrows other errors", async () => {
  const store: Bucket = new Map([["_runner/x.json", Buffer.from("hello")]]);
  const runner = bucketRunner(store);
  expect(await objectExists(runner, BUCKET, "_runner/x.json")).toBe(true);
  expect(existsSync(fileArg(runner.calls[0]))).toBe(false);
  expect(await objectExists(runner, BUCKET, "_runner/missing.json")).toBe(false);
  const broken = fakeRunner({
    respond: (args) => {
      replay(args, { case: "p3-r2-object-get-absent" });
      throw new TypeError("boom");
    },
  });
  await expect(objectExists(broken, BUCKET, "k")).rejects.toThrow(TypeError);
});

test("criterion 6: writeAlert validates and writes _alerts/<id>.json", async () => {
  const store: Bucket = new Map();
  await writeAlert(bucketRunner(store), BUCKET, alert);
  expect(JSON.parse(store.get("_alerts/alert-1.json")!.toString())).toEqual(alert);
  await expect(writeAlert(bucketRunner(store), BUCKET, { ...alert, subject: "" })).rejects.toThrow(/schema validation failed/);
});

test("criterion 6: writeRunRecord validates and writes _runner/backup/<worker>.json", async () => {
  const store: Bucket = new Map();
  await writeRunRecord(bucketRunner(store), BUCKET, record);
  expect(JSON.parse(store.get("_runner/backup/site-a.json")!.toString())).toEqual(record);
  await expect(writeRunRecord(bucketRunner(store), BUCKET, { ...record, run_id: "bad" })).rejects.toThrow(/schema validation failed/);
});

test("criterion 6: writeHeartbeat validates and writes _runner/backup-heartbeat.json", async () => {
  const store: Bucket = new Map();
  await writeHeartbeat(bucketRunner(store), BUCKET, heartbeat);
  expect(JSON.parse(store.get("_runner/backup-heartbeat.json")!.toString())).toEqual(heartbeat);
  await expect(writeHeartbeat(bucketRunner(store), BUCKET, { ...heartbeat, kind: "bogus" } as unknown as FleetHeartbeat)).rejects.toThrow(/schema validation failed/);
});

test("criterion 7: no invocation holds X-Amz- or r2.cloudflarestorage.com after export plus store helpers", async () => {
  const store: Bucket = new Map();
  const runner = bucketRunner(store);
  const exportPath = path.join(dir, "d1.sql");
  await runner.exportToFile(["d1", "export", "db", "--remote", "--output", exportPath], exportPath);
  await uploadBackupObject(runner, BUCKET, "sites/site-a/run/d1.sql", exportPath);
  await readBackupObject(runner, BUCKET, "sites/site-a/run/d1.sql");
  await objectExists(runner, BUCKET, "sites/site-a/run/d1.sql");
  await writeAlert(runner, BUCKET, alert);
  await writeRunRecord(runner, BUCKET, record);
  await writeHeartbeat(runner, BUCKET, heartbeat);
  const serialized = JSON.stringify(runner.invocations);
  expect(runner.invocations.length).toBeGreaterThan(6);
  expect(serialized).not.toContain("X-Amz-");
  expect(serialized).not.toContain("r2.cloudflarestorage.com");
});
