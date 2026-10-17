import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import manifestSchema from "../data/backup-manifest.schema.json";
import { backupSite, gitLocalTipAt, type BackupSiteContext, type BackupSiteDeps } from "../scripts/backup-site";
import { parseBuilds, parseDeployments } from "../scripts/libraries/cf-builds";
import type { BackupManifest, BackupRunRecord } from "../scripts/libraries/contracts";
import { resolveDeployedCommit, servingVersionId, type Build, type Deployment, type LocalTipAt } from "../scripts/libraries/deployed-commit";
import { FleetHalt } from "../scripts/libraries/halt";
import { fakeRunner, replay, type FakeRunner } from "./helpers/fake-runner";
import { APPENDED_SQL, withDiscoverRows, type MasterRow } from "./helpers/fleet-dump";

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

// The discovery recording reports _emdash_collections, audit_log, ec_blog, media and
// media_folders, so a valid test dump carries those tables plus the literal
// _emdash_fts_ content row criterion 1 keeps.
const exportBody = (rows: Array<[string, string, string | null]>): string =>
  `PRAGMA defer_foreign_keys=TRUE;\n` +
  `CREATE TABLE _emdash_collections (id TEXT PRIMARY KEY, slug TEXT NOT NULL, search_config TEXT);\n` +
  `INSERT INTO "_emdash_collections" ("id","slug","search_config") VALUES('c-blog','blog','{"enabled":true}');\n` +
  `CREATE TABLE media_folders (id TEXT PRIMARY KEY, name TEXT NOT NULL);\n` +
  `CREATE TABLE media (id TEXT PRIMARY KEY, storage_key TEXT, content_hash TEXT);\n${rows
    .map(([id, key, hash]) => `INSERT INTO media VALUES ('${id}', '${key}', ${hash === null ? "NULL" : `'${hash}'`});`)
    .join("\n")}\n` +
  `CREATE TABLE ec_blog (id TEXT PRIMARY KEY, title TEXT NOT NULL, excerpt TEXT, status TEXT NOT NULL);\n` +
  `INSERT INTO "ec_blog" ("id","title","excerpt","status") VALUES('b1','fleetprobeterm post','holds _emdash_fts_ literal text','published');\n` +
  `CREATE TABLE audit_log (entry_id TEXT NOT NULL);\n`;
const GOOD_EXPORT = exportBody([["1", "ab/logo.png", `sha1:${sha("sha1", LOGO)}`]]);

const MANUAL_BUILD = "build-manual-newest";
const MANUAL_RUNNING_ON = "2026-10-02T10:12:47.091Z";
const allBuilds = (commit: string) => parseBuilds(JSON.parse(readFileSync(path.join(FIXTURES, "builds.json"), "utf8").replaceAll("FIRST_COMMIT", commit)));
const builds = (commit: string) => allBuilds(commit).filter((build) => build.build_uuid !== MANUAL_BUILD);
const manualBuilds = (): Build[] => allBuilds("a".repeat(40));
const manualDeployments = (createdOn: string): Deployment[] => [{ id: "manual-deploy", created_on: createdOn, versions: [{ version_id: "version-manual", percentage: 100 }] }];
const noGit: LocalTipAt = async () => {
  throw new Error("a push Build must not read git history");
};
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

// Whitelist: only the calls a backup is allowed to make. Any other wrangler call throws.
const bucketRunner = (store: Store, body: string): FakeRunner =>
  fakeRunner({
    respond: (args) => {
      if (args[0] === "d1" && args[1] === "time-travel" && args[2] === "info") return replay(args);
      if (args[0] === "d1" && args[1] === "execute" && args.includes("--command")) return replay(args, { case: "fts-discover-schema" });
      if (args[0] === "d1" && args[1] === "export") {
        return replay(args, {
          case: args.includes("--table") ? "fts-export-by-name" : "p3-d1-export",
          fileContents: { "files/export.sql": body },
          mutate: (r) => ({ ...r, stdout: LEAKY_EXPORT_STDOUT }),
        });
      }
      if (!(args[0] === "r2" && args[1] === "object" && (args[2] === "put" || args[2] === "get"))) {
        throw new Error("forbidden backup command: " + args.join(" "));
      }
      const file = args[args.indexOf("--file") + 1];
      if (args[2] === "put") {
        store.set(args[3], readFileSync(file));
        return replay(args);
      }
      const object = store.get(args[3]);
      if (object === undefined) return replay(args, { case: "p3-r2-object-get-absent" });
      return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": object.toString() } });
    },
  });

const r2Objects = (store: Store) => (args: string[]) => {
  if (!(args[0] === "r2" && args[1] === "object" && (args[2] === "put" || args[2] === "get"))) {
    throw new Error("forbidden backup command: " + args.join(" "));
  }
  const file = args[args.indexOf("--file") + 1];
  if (args[2] === "put") {
    store.set(args[3], readFileSync(file));
    return replay(args);
  }
  const object = store.get(args[3]);
  if (object === undefined) return replay(args, { case: "p3-r2-object-get-absent" });
  return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": object.toString() } });
};

const stored = <T>(store: Store, key: string): T => JSON.parse((store.get(`${BACKUP}/${key}`) ?? Buffer.alloc(0)).toString());

const discoverCalls = (runner: FakeRunner): string[][] => runner.calls.filter((args) => args[0] === "d1" && args[1] === "execute" && args.includes("--command"));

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
  subdirectory: "/",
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
  localTipAt: noGit,
  now: () => new Date("2026-10-02T03:00:00Z"),
  tmpRoot,
  ...overrides,
});

const manifestPutCalls = (runner: FakeRunner): string[][] => runner.calls.filter((args) => args[2] === "put" && args[3].endsWith("/manifest.json"));

describe("resolveDeployedCommit", () => {
  test("picks the newest successful Build and skips a newer failed one (criterion 1)", async () => {
    expect(await resolveDeployedCommit(builds("a".repeat(40)), deployments(), noGit)).toEqual({ commit: "a".repeat(40), build_id: "build-success-newest", source: "build" });
  });

  test("halts DEPLOYED_COMMIT_UNVERIFIED when the newest deployment is outside the Build window (criterion 2)", async () => {
    const outside: Deployment[] = [{ id: "direct-deploy", created_on: "2026-10-01T11:00:00.000Z", versions: [{ version_id: "v", percentage: 100 }] }];
    await expect(resolveDeployedCommit(builds("a".repeat(40)), outside, noGit)).rejects.toThrow(FleetHalt);
    await expect(resolveDeployedCommit(builds("a".repeat(40)), outside, noGit)).rejects.toThrow(/outside/);
  });

  test("infers the commit of a manual Build from the local tip of its branch at running_on", async () => {
    const calls: Array<[string, string]> = [];
    const localTipAt: LocalTipAt = async (branch, before) => {
      calls.push([branch, before]);
      return "d".repeat(40);
    };
    expect(await resolveDeployedCommit(manualBuilds(), manualDeployments("2026-10-02T10:15:00.000Z"), localTipAt)).toEqual({ commit: "d".repeat(40), build_id: MANUAL_BUILD, source: "inferred" });
    expect(calls).toEqual([["main", MANUAL_RUNNING_ON]]);
  });

  test("the window check still applies to a manual Build", async () => {
    const outside = manualDeployments("2026-10-02T11:00:00.000Z");
    await expect(resolveDeployedCommit(manualBuilds(), outside, async () => "d".repeat(40))).rejects.toThrow(/outside/);
  });

  test("a Build with neither commit nor branch halts DEPLOYED_COMMIT_UNVERIFIED", async () => {
    const bare = parseBuilds([{ build_uuid: "bare", build_outcome: "success", build_trigger_metadata: { commit_hash: "", branch: "" }, running_on: "2026-10-02T10:00:00.000Z", stopped_on: "2026-10-02T10:05:00.000Z" }]);
    await expect(resolveDeployedCommit(bare, manualDeployments("2026-10-02T10:04:00.000Z"), noGit)).rejects.toThrow(FleetHalt);
  });

  test("an empty tip halts DEPLOYED_COMMIT_UNVERIFIED naming the branch and running_on", async () => {
    const error = await resolveDeployedCommit(manualBuilds(), manualDeployments("2026-10-02T10:15:00.000Z"), async () => null).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(FleetHalt);
    expect((error as FleetHalt).code).toBe("DEPLOYED_COMMIT_UNVERIFIED");
    expect((error as FleetHalt).context).toMatchObject({ branch: "main", running_on: MANUAL_RUNNING_ON });
  });

  test("halts when there is no successful Build or no deployment", async () => {
    await expect(resolveDeployedCommit([], deployments(), noGit)).rejects.toThrow(FleetHalt);
    await expect(resolveDeployedCommit(builds("a".repeat(40)), [], noGit)).rejects.toThrow(FleetHalt);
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

describe("gitLocalTipAt", () => {
  const dated = (cwd: string, date: string, ...args: string[]): string => {
    const proc = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], {
      cwd,
      env: { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date },
    });
    if (proc.exitCode !== 0) throw new Error(proc.stderr.toString());
    return proc.stdout.toString().trim();
  };
  const commitAt = (cwd: string, date: string): string => {
    dated(cwd, date, "commit", "--allow-empty", "-m", date);
    return git(cwd, "rev-parse", "HEAD");
  };
  let tipRepo: string;
  let second: string;
  let third: string;

  beforeEach(() => {
    tipRepo = mkdtempSync(path.join(tmpdir(), "backup-site-tip-"));
    git(tipRepo, "init", "-q", "-b", "main");
    commitAt(tipRepo, "2026-10-01T10:00:00Z");
    second = commitAt(tipRepo, "2026-10-01T10:10:00Z");
    third = commitAt(tipRepo, "2026-10-01T10:30:00Z");
    git(tipRepo, "update-ref", "refs/remotes/origin/main", third);
  });

  afterEach(() => rmSync(tipRepo, { recursive: true, force: true }));

  test("returns the origin/<branch> tip before running_on, not a later commit", async () => {
    expect(await gitLocalTipAt(tipRepo)("main", "2026-10-01T10:20:00.500Z")).toBe(second);
  });

  test("never picks a local-only commit ahead of origin/<branch>", async () => {
    git(tipRepo, "checkout", "-q", "-b", "local-only", "HEAD~2");
    const localOnly = commitAt(tipRepo, "2026-10-01T10:19:00Z");
    expect(git(tipRepo, "rev-parse", "HEAD")).toBe(localOnly);
    expect(await gitLocalTipAt(tipRepo)("main", "2026-10-01T10:20:00.500Z")).toBe(second);
  });

  test("a missing origin/<branch> ref halts DEPLOYED_COMMIT_UNVERIFIED with the branch and running_on", async () => {
    const error = await gitLocalTipAt(tipRepo)("release", "2026-10-01T10:20:00.500Z").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(FleetHalt);
    expect((error as FleetHalt).code).toBe("DEPLOYED_COMMIT_UNVERIFIED");
    expect((error as FleetHalt).context).toMatchObject({ branch: "release", running_on: "2026-10-01T10:20:00.500Z" });
  });

  test("a running_on before the first commit halts DEPLOYED_COMMIT_UNVERIFIED", async () => {
    const early = manualBuilds().filter((build) => build.build_uuid === MANUAL_BUILD).map((build) => ({ ...build, running_on: "2026-10-01T09:00:00.000Z", stopped_on: "2026-10-01T09:05:00.000Z" }));
    await expect(resolveDeployedCommit(early, manualDeployments("2026-10-01T09:01:00.000Z"), gitLocalTipAt(tipRepo))).rejects.toThrow(FleetHalt);
  });
});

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
    expect(manifest.deployed_commit_source).toBe("build");
    expect(manifest.build_id).toBe("build-success-newest");
    expect(manifest.emdash_version).toBe("1.0.1");
    expect(manifest.emdash_cloudflare_version).toBe("1.0.1");
    expect(manifest.lockfile_sha256).toBe(sha("sha256", "lock-v1\n"));
    expect(manifest.active_worker_version).toBe("version-newest");
    expect(manifest.active_worker_version).not.toBe("deployment-newest");
    expect(manifest.time_travel_bookmark).toBe("00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0");
    expect(manifest.export_key).toBe(`${PREFIX}d1.sql`);
    expect(manifest.export_sha256).toBe(sha("sha256", GOOD_EXPORT + APPENDED_SQL));
    expect(manifest.media).toEqual([{ storage_key: "ab/logo.png", sha1: sha("sha1", LOGO) }]);
    expect(store.get(`${BACKUP}/${PREFIX}media/ab/logo.png`)).toEqual(LOGO);
    expect(store.get(`${BACKUP}/${manifest.export_key}`)?.toString()).toBe(GOOD_EXPORT + APPENDED_SQL);
    assertValidSchema(manifestSchema, manifest, "manifest");
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json")).toMatchObject({ status: "ok", manifest_key: `${PREFIX}manifest.json`, error: null });
    expect(runner.calls).toContainEqual(["d1", "time-travel", "info", "site-a-db", "--json"]);
    const exportCall = runner.calls.find((args) => args[0] === "d1" && args[1] === "export") ?? [];
    expect(exportCall.slice(0, 4)).toEqual(["d1", "export", "site-a-db", "--remote"]);
    expect(exportCall[exportCall.length - 2]).toBe("--output");
  });

  test("a manual Build records the inferred commit with source inferred", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(
      deps(runner, {
        readBuilds: async () => manualBuilds(),
        readDeployments: async () => manualDeployments("2026-10-02T10:15:00.000Z"),
        localTipAt: async () => firstCommit,
      }),
    );
    expect(result.status).toBe("ok");
    const manifest = stored<BackupManifest>(store, `${PREFIX}manifest.json`);
    expect(manifest).toMatchObject({ deployed_commit: firstCommit, deployed_commit_source: "inferred", build_id: MANUAL_BUILD, active_worker_version: "version-manual" });
    assertValidSchema(manifestSchema, manifest, "manifest");
  });

  test("a deployment outside a manual Build's window fails the site and writes no manifest", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(
      deps(runner, { readBuilds: async () => manualBuilds(), readDeployments: async () => manualDeployments("2026-10-02T11:00:00.000Z"), localTipAt: async () => firstCommit }),
    );
    expect(result.status).toBe("failed");
    expect(manifestPutCalls(runner)).toEqual([]);
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json")).toMatchObject({ status: "failed", error: { code: "DEPLOYED_COMMIT_UNVERIFIED" } });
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

  test("exports every non-FTS table by name between two schema reads and appends index and trigger SQL (criterion 1)", async () => {
    const runner = bucketRunner(store, GOOD_EXPORT);
    expect((await backupSite(deps(runner))).status).toBe("ok");
    expect(discoverCalls(runner)).toHaveLength(2);
    const exportCalls = runner.calls.filter((args) => args[0] === "d1" && args[1] === "export");
    expect(exportCalls).toHaveLength(1);
    const exportArgs = exportCalls[0];
    expect(exportArgs.slice(0, 4)).toEqual(["d1", "export", "site-a-db", "--remote"]);
    expect(exportArgs.filter((arg, index) => index > 0 && exportArgs[index - 1] === "--table")).toEqual(["_emdash_collections", "audit_log", "ec_blog", "media", "media_folders"]);
    expect(exportArgs.at(-2)).toBe("--output");
    const uploaded = (store.get(`${BACKUP}/${PREFIX}d1.sql`) ?? Buffer.alloc(0)).toString();
    expect(uploaded).toContain(GOOD_EXPORT.trimEnd());
    expect(uploaded.endsWith(APPENDED_SQL)).toBe(true);
    expect(uploaded).not.toMatch(/CREATE\s+(VIRTUAL\s+)?TABLE\s+["'`]?_emdash_fts_/i);
    expect(uploaded).not.toMatch(/INSERT\s+INTO\s+["'`]?_emdash_fts_/i);
    expect(uploaded).not.toMatch(/CREATE\s+TRIGGER\s+["'`]?_emdash_fts_/i);
    expect(uploaded).toContain("holds _emdash_fts_ literal text");
  });

  test("a sqlite_master change during the export fails with EXPORT_SCHEMA_CHANGED before the dump is uploaded (criterion 2)", async () => {
    const runner = fakeRunner({
      respond: (args) => {
        if (args[0] === "d1" && args[1] === "time-travel" && args[2] === "info") return replay(args);
        if (args[0] === "d1" && args[1] === "execute" && args.includes("--command")) {
          const result = replay(args, { case: "fts-discover-schema" });
          return runner.calls.filter((call) => call.includes("--command")).length < 2
            ? result
            : withDiscoverRows(result, (rows) => [...rows, { type: "table", name: "late_table", tbl_name: "late_table", sql: "CREATE TABLE late_table (x TEXT)" }]);
        }
        if (args[0] === "d1" && args[1] === "export") {
          return replay(args, { case: args.includes("--table") ? "fts-export-by-name" : "p3-d1-export", fileContents: { "files/export.sql": GOOD_EXPORT } });
        }
        return r2Objects(store)(args);
      },
    });
    expect((await backupSite(deps(runner))).status).toBe("failed");
    expect(stored<BackupRunRecord>(store, "_runner/backup/site-a.json").error?.code).toBe("EXPORT_SCHEMA_CHANGED");
    expect([...store.keys()].filter((key) => key.endsWith("d1.sql"))).toEqual([]);
    expect(manifestPutCalls(runner)).toEqual([]);
  });

  test.each([
    ["a view", (rows: MasterRow[]) => rows.map((row) => (row.name === "audit_log" ? { ...row, type: "view" } : row)), "audit_log"],
    ["a virtual table outside _emdash_fts_", (rows: MasterRow[]) => [...rows, { type: "table", name: "custom_fts", tbl_name: "custom_fts", sql: "CREATE VIRTUAL TABLE custom_fts USING fts5(x)" }], "custom_fts"],
  ])("%s halts EXPORT_UNSUPPORTED_OBJECT naming it before any upload (criterion 2)", async (_label, transform, objectName) => {
    const runner = fakeRunner({
      respond: (args) => {
        if (args[0] === "d1" && args[1] === "time-travel" && args[2] === "info") return replay(args);
        if (args[0] === "d1" && args[1] === "execute" && args.includes("--command")) {
          return withDiscoverRows(replay(args, { case: "fts-discover-schema" }), transform);
        }
        if (args[0] === "d1" && args[1] === "export") {
          return replay(args, { case: args.includes("--table") ? "fts-export-by-name" : "p3-d1-export", fileContents: { "files/export.sql": GOOD_EXPORT } });
        }
        return r2Objects(store)(args);
      },
    });
    expect((await backupSite(deps(runner))).status).toBe("failed");
    const error = stored<BackupRunRecord>(store, "_runner/backup/site-a.json").error;
    expect(error?.code).toBe("EXPORT_UNSUPPORTED_OBJECT");
    expect(error?.message).toContain(objectName);
    expect([...store.keys()].filter((key) => key.startsWith(`${BACKUP}/${PREFIX}`))).toEqual([]);
  });

  test("with repo_subdirectory website the manifest versions and lockfile_sha256 come from the subfolder (criterion 5)", async () => {
    mkdirSync(path.join(repo, "website"));
    writeFileSync(path.join(repo, "package.json"), JSON.stringify({ dependencies: { emdash: "9.9.9" } }));
    writeFileSync(path.join(repo, "bun.lock"), "root-lock\n");
    writeFileSync(path.join(repo, "website", "package.json"), JSON.stringify({ dependencies: { emdash: "3.3.3", "@emdash-cms/cloudflare": "3.3.3" } }));
    writeFileSync(path.join(repo, "website", "bun.lock"), "sub-lock\n");
    git(repo, "add", "-A");
    git(repo, "commit", "-m", "subfolder");
    const subCommit = git(repo, "rev-parse", "HEAD");
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(deps(runner, { ctx: { ...ctx(), subdirectory: "website" }, readBuilds: async () => builds(subCommit) }));
    expect(result.status).toBe("ok");
    const manifest = stored<BackupManifest>(store, `${PREFIX}manifest.json`);
    expect(manifest.emdash_version).toBe("3.3.3");
    expect(manifest.emdash_cloudflare_version).toBe("3.3.3");
    expect(manifest.lockfile_sha256).toBe(sha("sha256", "sub-lock\n"));
  });

  test("a subfolder without its own bun.lock fails SUBFOLDER_LOCKFILE_MISSING and the root bun.lock is never read (criterion 5)", async () => {
    mkdirSync(path.join(repo, "website"));
    writeFileSync(path.join(repo, "package.json"), JSON.stringify({ dependencies: { emdash: "9.9.9" } }));
    writeFileSync(path.join(repo, "website", "package.json"), JSON.stringify({ dependencies: { emdash: "3.3.3", "@emdash-cms/cloudflare": "3.3.3" } }));
    git(repo, "add", "-A");
    git(repo, "commit", "-m", "subfolder-no-lock");
    const subCommit = git(repo, "rev-parse", "HEAD");
    const runner = bucketRunner(store, GOOD_EXPORT);
    const result = await backupSite(deps(runner, { ctx: { ...ctx(), subdirectory: "website" }, readBuilds: async () => builds(subCommit) }));
    expect(result.status).toBe("failed");
    const error = stored<BackupRunRecord>(store, "_runner/backup/site-a.json").error;
    expect(error?.code).toBe("SUBFOLDER_LOCKFILE_MISSING");
    expect(error?.message).toContain("website/bun.lock");
    expect(manifestPutCalls(runner)).toEqual([]);
  });

  test("no backup script deletes objects or restores a database (criterion 6)", () => {
    const sources = ["backup-site.ts", "run-backup.ts", "write-heartbeat.ts", "libraries/cf-builds.ts", "libraries/deployed-commit.ts"].map((file) =>
      readFileSync(path.join(SCRIPTS, file), "utf8"),
    );
    for (const source of sources) {
      // Tripwires name the call-array elements; space-separated forms could never match this codebase's call form.
      expect(source).not.toContain('"delete"');
      expect(source).not.toContain('"restore"');
      expect(source).not.toContain('"fetch"');
    }
  });
});
