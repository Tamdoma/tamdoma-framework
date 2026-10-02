import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import manifestSchema from "../data/backup-manifest.schema.json";
import { backupSite, type BackupSiteContext, type BackupSiteDeps } from "../scripts/backup-site";
import { parseBuilds, parseDeployments } from "../scripts/libraries/cf-builds";
import type { BackupManifest, BackupRunRecord } from "../scripts/libraries/contracts";
import { resolveDeployedCommit, servingVersionId, type Deployment } from "../scripts/libraries/deployed-commit";
import { FleetHalt } from "../scripts/libraries/halt";
import { fakeRunner, type FakeRunner } from "./helpers/fake-runner";

const SCRIPTS = path.join(import.meta.dir, "..", "scripts");
const BACKUP = "fleet-backups";
const MEDIA_BUCKET = "site-a-media";
const RUN_ID = "20261002T030000Z";
const PREFIX = `sites/site-a/${RUN_ID}/`;
const LEAKY_EXPORT_STDOUT =
  "Uploading to https://x.r2.cloudflarestorage.com/d1-export/abc.sql?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=deadbeef";
const FIRST_COMMIT = "1111111111111111111111111111111111111111";
const FIXTURES = path.join(import.meta.dir, "fixtures");

const sha = (algorithm: "sha1" | "sha256", content: string | Buffer): string => createHash(algorithm).update(content).digest("hex");
const LOGO = Buffer.from("logo bytes");

const exportBody = (rows: Array<[string, string, string | null]>): string =>
  `CREATE TABLE media (id TEXT PRIMARY KEY, storage_key TEXT, content_hash TEXT);\n${rows
    .map(([id, key, hash]) => `INSERT INTO media VALUES ('${id}', '${key}', ${hash === null ? "NULL" : `'${hash}'`});`)
    .join("\n")}\n`;
const GOOD_EXPORT = exportBody([["1", "ab/logo.png", `sha1:${sha("sha1", LOGO)}`]]);

const builds = (commit: string) => parseBuilds(JSON.parse(readFileSync(path.join(FIXTURES, "builds.json"), "utf8").replaceAll("FIRST_COMMIT", commit)));
const deployments = (): Deployment[] => JSON.parse(readFileSync(path.join(FIXTURES, "deployments.json"), "utf8"));

const git = (cwd: string, ...args: string[]): string => {
  const proc = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd });
  if (proc.exitCode !== 0) throw new Error(proc.stderr.toString());
  return proc.stdout.toString().trim();
};

const commitFiles = (repo: string, emdashVersion: string, lock: string): string => {
  writeFileSync(path.join(repo, "package.json"), JSON.stringify({ dependencies: { emdash: emdashVersion, "@emdash-cms/cloudflare": emdashVersion } }));
  writeFileSync(path.join(repo, "bun.lock"), lock);
  git(repo, "add", "package.json", "bun.lock");
  git(repo, "commit", "-m", lock);
  return git(repo, "rev-parse", "HEAD");
};

type Store = Map<string, Buffer>;

const bucketRunner = (store: Store, body: string): FakeRunner =>
  fakeRunner({
    exportBody: body,
    respond: (args) => {
      if (args[0] === "d1" && args[1] === "time-travel") return JSON.stringify({ bookmark: "00000003-aaaa" });
      if (args[0] === "d1") return LEAKY_EXPORT_STDOUT;
      const file = args[args.indexOf("--file") + 1];
      if (args[2] === "put") {
        store.set(args[3], readFileSync(file));
        return "";
      }
      const object = store.get(args[3]);
      if (object === undefined) throw new DeployHalt("WORKER_ESTABLISH_FAILED", "The specified key does not exist", "test");
      writeFileSync(file, object);
      return "";
    },
  });

const stored = <T>(store: Store, key: string): T => JSON.parse((store.get(`${BACKUP}/${key}`) ?? Buffer.alloc(0)).toString());

let repo: string;
let tmpRoot: string;
let firstCommit: string;
let store: Store;

beforeEach(() => {
  repo = mkdtempSync(path.join(tmpdir(), "backup-site-repo-"));
  tmpRoot = mkdtempSync(path.join(tmpdir(), "backup-site-tmp-"));
  git(repo, "init", "-q");
  firstCommit = commitFiles(repo, "1.0.1", "lock-v1\n");
  commitFiles(repo, "2.0.0", "lock-v2\n");
  store = new Map([[`${MEDIA_BUCKET}/ab/logo.png`, LOGO]]);
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
  rmSync(tmpRoot, { recursive: true, force: true });
});

const ctx = (): BackupSiteContext => ({
  repoRoot: repo,
  bucket: BACKUP,
  workerName: "site-a",
  workerTag: "tag-a",
  accountLabel: "TAMDOMA",
  d1DatabaseName: "site-a-db",
  d1DatabaseId: "d1-uuid",
  mediaBucket: MEDIA_BUCKET,
  alertInbox: "ops@example.com",
});

const deps = (runner: FakeRunner, overrides: Partial<BackupSiteDeps> = {}): BackupSiteDeps => ({
  ctx: ctx(),
  runner,
  readBuilds: async () => builds(firstCommit),
  readDeployments: async () => deployments(),
  now: () => new Date("2026-10-02T03:00:00Z"),
  tmpRoot,
  ...overrides,
});

const manifestPutCalls = (runner: FakeRunner): string[][] => runner.calls.filter((args) => args[2] === "put" && args[3].endsWith("/manifest.json"));

describe("resolveDeployedCommit", () => {
  test("picks the newest successful Build and skips a newer failed one (criterion 1)", () => {
    expect(resolveDeployedCommit(builds("a".repeat(40)), deployments())).toEqual({ commit: "a".repeat(40), build_id: "build-success-newest" });
  });

  test("halts DEPLOYED_COMMIT_UNVERIFIED when the newest deployment is outside the Build window (criterion 2)", () => {
    const outside: Deployment[] = [{ id: "direct-deploy", created_on: "2026-10-01T11:00:00.000Z", versions: [{ version_id: "v", percentage: 100 }] }];
    expect(() => resolveDeployedCommit(builds("a".repeat(40)), outside)).toThrow(FleetHalt);
    expect(() => resolveDeployedCommit(builds("a".repeat(40)), outside)).toThrow(/outside/);
  });

  test("halts DEPLOYED_COMMIT_UNVERIFIED when the newest successful Build was started manually with an empty commit_hash", () => {
    const manual = parseBuilds([{ build_uuid: "manual-build", build_outcome: "success", build_trigger_metadata: { commit_hash: "" }, running_on: "2026-10-02T10:00:00.000Z", stopped_on: "2026-10-02T10:05:00.000Z" }]);
    const inWindow: Deployment[] = [{ id: "deployment-1", created_on: "2026-10-02T10:04:00.000Z", versions: [{ version_id: "v", percentage: 100 }] }];
    expect(() => resolveDeployedCommit(manual, inWindow)).toThrow(FleetHalt);
    expect(() => resolveDeployedCommit(manual, inWindow)).toThrow(/no commit_hash/);
  });

  test("halts when there is no successful Build or no deployment", () => {
    expect(() => resolveDeployedCommit([], deployments())).toThrow(FleetHalt);
    expect(() => resolveDeployedCommit(builds("a".repeat(40)), [])).toThrow(FleetHalt);
  });
});

// Shape of a real GET /workers/scripts/<name>/deployments result: the deployment id and the serving version id differ.
const CF_DEPLOYMENTS_RESULT = {
  deployments: [
    {
      id: "d689449c-5fda-4617-89c3-6dea050340a9",
      source: "api",
      strategy: "percentage",
      author_email: "ops@example.com",
      created_on: "2026-10-01T10:03:00.000Z",
      annotations: { "workers/triggered_by": "upload" },
      versions: [{ version_id: "056412bf-9c7f-42a4-99a6-61d1236cfc01", percentage: 100 }],
    },
  ],
};

describe("active Worker version", () => {
  test("parseDeployments keeps the deployment id, created_on and the serving versions", () => {
    expect(parseDeployments(CF_DEPLOYMENTS_RESULT)).toEqual([
      { id: "d689449c-5fda-4617-89c3-6dea050340a9", created_on: "2026-10-01T10:03:00.000Z", versions: [{ version_id: "056412bf-9c7f-42a4-99a6-61d1236cfc01", percentage: 100 }] },
    ]);
  });

  test("the manifest records the version serving 100%, not the deployment id", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const live = parseDeployments({ deployments: [{ ...CF_DEPLOYMENTS_RESULT.deployments[0], created_on: "2026-10-01T10:03:00.000Z" }] });
    expect((await backupSite(deps(runner, { readDeployments: async () => live }))).status).toBe("ok");
    expect(stored<BackupManifest>(store, `${PREFIX}manifest.json`).active_worker_version).toBe("056412bf-9c7f-42a4-99a6-61d1236cfc01");
  });

  test("servingVersionId picks the version at 100% of the newest deployment", () => {
    expect(servingVersionId(deployments()[0])).toBe("version-newest");
  });

  test.each([
    ["no version at 100%", [{ version_id: "a", percentage: 60 }, { version_id: "b", percentage: 40 }]],
    ["no versions", []],
    ["two versions at 100%", [{ version_id: "a", percentage: 100 }, { version_id: "b", percentage: 100 }]],
  ])("a newest deployment with %s halts DEPLOYED_COMMIT_UNVERIFIED naming the deployment and writes no manifest", async (_label, versions) => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const split: Deployment[] = [{ ...deployments()[0], versions }];
    expect(() => servingVersionId(split[0])).toThrow(/deployment-newest/);
    expect((await backupSite(deps(runner, { readDeployments: async () => split }))).status).toBe("failed");
    expect(manifestPutCalls(runner)).toEqual([]);
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json")).toMatchObject({ status: "failed", error: { code: "DEPLOYED_COMMIT_UNVERIFIED" } });
  });
});

describe("backupSite", () => {
  test("records the Build's commit when local HEAD is ahead and writes a valid manifest (criteria 1, 3)", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(deps(runner));
    const manifest = stored<BackupManifest>(store, `${PREFIX}manifest.json`);
    const head = git(repo, "rev-parse", "HEAD");
    expect(result).toEqual({ worker: "site-a", status: "ok", alert_inbox: "ops@example.com", account_label: "TAMDOMA", run_id: RUN_ID });
    expect(head).not.toBe(firstCommit);
    expect(manifest.deployed_commit).toBe(firstCommit);
    expect(manifest.build_id).toBe("build-success-newest");
    expect(manifest.emdash_version).toBe("1.0.1");
    expect(manifest.emdash_cloudflare_version).toBe("1.0.1");
    expect(manifest.lockfile_sha256).toBe(sha("sha256", "lock-v1\n"));
    expect(manifest.active_worker_version).toBe("version-newest");
    expect(manifest.active_worker_version).not.toBe("deployment-newest");
    expect(manifest.time_travel_bookmark).toBe("00000003-aaaa");
    expect(manifest.export_key).toBe(`${PREFIX}d1.sql`);
    expect(manifest.export_sha256).toBe(sha("sha256", GOOD_EXPORT));
    expect(manifest.media).toEqual([{ storage_key: "ab/logo.png", sha1: sha("sha1", LOGO) }]);
    expect(store.get(`${BACKUP}/${PREFIX}media/ab/logo.png`)).toEqual(LOGO);
    expect(store.get(`${BACKUP}/${manifest.export_key}`)?.toString()).toBe(GOOD_EXPORT);
    assertValidSchema(manifestSchema, manifest, "manifest");
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json")).toMatchObject({ status: "ok", manifest_key: `${PREFIX}manifest.json`, error: null });
    expect(runner.calls).toContainEqual(["d1", "time-travel", "info", "site-a-db", "--json"]);
    expect(runner.calls[1].slice(0, 5)).toEqual(["d1", "export", "site-a-db", "--remote", "--output"]);
  });

  test("a failure message holding terminal color codes is stored and alerted without them", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(deps(runner, { readBuilds: async () => { throw new Error("\u001b[31m✘ \u001b[1mCouldn't find a D1 DB\u001b[0m"); } }));
    expect(result.status).toBe("failed");
    const record = stored<BackupRunRecord>(store, "_runner/backup/site-a.json");
    expect(record.error?.message).toBe("✘ Couldn't find a D1 DB");
    expect(JSON.stringify(stored(store, `_alerts/${RUN_ID}-site-a.json`))).not.toContain("\u001b");
  });

  test("a deployment outside the Build window fails the site, writes no manifest, one alert (criteria 2, 4)", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(deps(runner, { readDeployments: async () => [{ id: "direct-deploy", created_on: "2026-10-01T11:00:00.000Z", versions: [{ version_id: "v", percentage: 100 }] }] }));
    expect(result.status).toBe("failed");
    expect(manifestPutCalls(runner)).toEqual([]);
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json")).toMatchObject({ status: "failed", manifest_key: null, error: { code: "DEPLOYED_COMMIT_UNVERIFIED" } });
    expect(stored(store, `_alerts/${RUN_ID}-site-a.json`)).toMatchObject({ source: "backup", worker: "site-a", alert_inbox: "ops@example.com", id: `${RUN_ID}-site-a` });
    expect([...store.keys()].filter((key) => key.startsWith(`${BACKUP}/_alerts/`))).toHaveLength(1);
  });

  test("a null content_hash fails the site with MEDIA_HASH_UNVERIFIABLE", async () => {
    const runner = bucketRunner(store, exportBody([["1", "ab/logo.png", null]]));
    expect((await backupSite(deps(runner))).status).toBe("failed");
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json").error?.code).toBe("MEDIA_HASH_UNVERIFIABLE");
    expect(manifestPutCalls(runner)).toEqual([]);
  });

  test("a non-sha1 prefix fails the site with MEDIA_HASH_UNVERIFIABLE", async () => {
    const runner = bucketRunner(store, exportBody([["1", "ab/logo.png", `md5:${sha("sha1", LOGO)}`]]));
    expect((await backupSite(deps(runner))).status).toBe("failed");
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json").error?.code).toBe("MEDIA_HASH_UNVERIFIABLE");
  });

  test("a sha1 mismatch fails the site with MEDIA_HASH_MISMATCH and uploads no media", async () => {
    const runner = bucketRunner(store, exportBody([["1", "ab/logo.png", `sha1:${sha("sha1", "other")}`]]));
    expect((await backupSite(deps(runner))).status).toBe("failed");
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json").error?.code).toBe("MEDIA_HASH_MISMATCH");
    expect(store.has(`${BACKUP}/${PREFIX}media/ab/logo.png`)).toBe(false);
  });

  test("no invocation record holds a presigned export URL (criterion 6)", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    await backupSite(deps(runner));
    const recorded = JSON.stringify([runner.invocations, runner.calls]);
    expect(runner.invocations.some((invocation) => invocation.args[1] === "export")).toBe(true);
    expect(recorded).not.toContain("X-Amz-");
    expect(recorded).not.toContain("r2.cloudflarestorage.com");
  });

  test("no temp file survives on success or failure (criterion 6)", async () => {
    await backupSite(deps(bucketRunner(store, GOOD_EXPORT)));
    expect(readdirSync(tmpRoot)).toEqual([]);
    await backupSite(deps(bucketRunner(new Map(), GOOD_EXPORT), { readDeployments: async () => [] }));
    expect(readdirSync(tmpRoot)).toEqual([]);
  });

  test("no backup script deletes objects or restores a database (criterion 6)", () => {
    const sources = ["backup-site.ts", "run-backup.ts", "write-heartbeat.ts", "libraries/cf-builds.ts", "libraries/deployed-commit.ts"].map((file) =>
      readFileSync(path.join(SCRIPTS, file), "utf8"),
    );
    for (const source of sources) {
      expect(source).not.toContain("object delete");
      expect(source).not.toContain("time-travel restore");
      expect(source).not.toContain('"restore"');
    }
  });
});
