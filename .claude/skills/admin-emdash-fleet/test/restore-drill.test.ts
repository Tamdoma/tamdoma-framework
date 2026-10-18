import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { prosemirrorToPortableText } from "emdash";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { renderEmdashDrillConfig, type EmdashWranglerConfig } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import type { BackupManifest, BackupRunRecord } from "../scripts/libraries/contracts";
import { FleetHalt, type FleetHaltCode } from "../scripts/libraries/halt";
import { runDrill, type DrillDeps, type DrillEvidence, type DrillInput } from "../scripts/run-restore-drill";
import { fakeRunner, replay, type FakeRunner } from "./helpers/fake-runner";
import { withAppended, withDiscoverRows } from "./helpers/fleet-dump";

const SKILL = path.join(import.meta.dir, "..");
const RAW_EXPORT = readFileSync(path.join(import.meta.dir, "fixtures", "export-raw.sql"), "utf8");
const BYNAME_EXPORT = readFileSync(path.join(import.meta.dir, "fixtures", "export-by-name.sql"), "utf8");
const WORKER = "fleet-site";
const BACKUP_BUCKET = "fleet-backups";
const RUN_ID = "20261002T030000Z";
const OLDER_RUN_ID = "20261001T030000Z";
const NOW = new Date("2026-10-02T04:00:00Z");
const TS = "20261002T040000Z";
const DRILL = `drill-${WORKER}-${TS}`.toLowerCase();
const R2_BUCKET_NAME = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const SUBDOMAIN = "fleet-test";
const COMMIT = "a".repeat(40);
const MEDIA_KEY = "01ABC.png";
const MEDIA_BYTES = Buffer.from("png bytes");
const MEDIA_SHA1 = createHash("sha1").update(MEDIA_BYTES).digest("hex");
const NOT_FOUND = "The specified key does not exist";

type World = {
  store: Map<string, Buffer>;
  d1: Array<{ uuid: string; name: string }>;
  kv: Array<{ id: string; title: string }>;
  buckets: string[];
  workers: string[];
  events: string[];
  buildEnvs: Array<Record<string, string>>;
  buildCwds: string[];
  deployRoots: string[];
  executedSql: string | null;
  editedSql: string[];
  searchFetches: string[];
  evidenceAtKvCreate: DrillEvidence | null;
  config: EmdashWranglerConfig | null;
};

type Knobs = {
  haveCommit: boolean;
  exportBody: string;
  d1ExecuteCase: "p3-d1-execute-ordered" | "p3-d1-execute-fk-order";
  discoverRows: ((rows: Array<{ type: string; name: string; tbl_name: string; sql: string | null }>) => Array<{ type: string; name: string; tbl_name: string; sql: string | null }>) | null;
  stubbornD1: boolean;
  stubbornObject: boolean;
  objectGetError: string;
  builtBindings: "complete" | "no-images";
  builtCrons: string[];
  pageStatus: number;
  pageNotReadyFetches: number;
  mediaBytes: Buffer;
  searchItems: "entry" | "empty" | number;
  settingsBindings: Array<{ type: string; name: string }>;
};

const defaultKnobs = (): Knobs => ({
  haveCommit: true,
  exportBody: BYNAME_EXPORT,
  d1ExecuteCase: "p3-d1-execute-ordered",
  discoverRows: null,
  stubbornD1: false,
  stubbornObject: false,
  objectGetError: NOT_FOUND,
  builtBindings: "complete",
  builtCrons: [],
  pageStatus: 200,
  pageNotReadyFetches: 0,
  mediaBytes: MEDIA_BYTES,
  searchItems: "entry",
  settingsBindings: [{ type: "d1", name: "DB" }],
});

const manifestFor = (runId: string): BackupManifest => ({
  _schema_version: "1.0.0",
  worker: WORKER,
  run_id: runId,
  created_at: "2026-10-02T03:00:00Z",
  d1_database_id: "prod-d1-id",
  time_travel_bookmark: "bookmark",
  deployed_commit: COMMIT,
  deployed_commit_source: "build",
  build_id: "build-1",
  active_worker_version: "version-1",
  emdash_version: "1.0.1",
  emdash_cloudflare_version: "1.0.1",
  lockfile_sha256: "b".repeat(64),
  export_key: `sites/${WORKER}/${runId}/d1.sql`,
  export_sha256: "c".repeat(64),
  media_prefix: `sites/${WORKER}/${runId}/media/`,
  media: [{ storage_key: MEDIA_KEY, sha1: MEDIA_SHA1 }],
});

const runRecord = (runId: string, overrides: Partial<BackupRunRecord> = {}): BackupRunRecord => ({
  _schema_version: "1.0.0",
  run_id: runId,
  worker: WORKER,
  status: "ok",
  started_at: "2026-10-02T03:00:00Z",
  finished_at: "2026-10-02T03:05:00Z",
  manifest_key: `sites/${WORKER}/${runId}/manifest.json`,
  alert_inbox: "ops@example.com",
  error: null,
  ...overrides,
});

const seedBackup = (store: Map<string, Buffer>, runId: string, exportSql: string = withAppended(BYNAME_EXPORT)): void => {
  const manifest = manifestFor(runId);
  store.set(`${BACKUP_BUCKET}/sites/${WORKER}/${runId}/manifest.json`, Buffer.from(JSON.stringify(manifest)));
  store.set(`${BACKUP_BUCKET}/${manifest.export_key}`, Buffer.from(exportSql));
  store.set(`${BACKUP_BUCKET}/${manifest.media_prefix}${MEDIA_KEY}`, MEDIA_BYTES);
};

let repoRoot: string;
let world: World;
let knobs: Knobs;
let repoRunner: FakeRunner;
let deployRunnerFake: FakeRunner;
let gitCalls: string[][];

const evidencePath = (): string => path.join(repoRoot, ".spec/workspaces/ws/infrastructure", `restore-drill-${TS}.json`);
const readEvidence = (): DrillEvidence => JSON.parse(readFileSync(evidencePath(), "utf8")) as DrillEvidence;

const argsKey = (args: string[]): string => args.join(" ");
const fileArg = (args: string[]): string => args[args.indexOf("--file") + 1];

const respond = (args: string[]) => {
  world.events.push(argsKey(args).replace(repoRoot, "<repo>"));
  const [group, sub, third, fourth] = args;
  if (group === "r2" && sub === "object") {
    const key = third === "get" || third === "put" || third === "delete" ? args[3] : "";
    if (third === "get") {
      const body = world.store.get(key);
      if (body === undefined) {
        return replay(args, { case: "p3-r2-object-get-absent", mutate: (result) => knobs.objectGetError === NOT_FOUND ? result : { ...result, stderr: knobs.objectGetError } });
      }
      return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": body.toString() } });
    }
    if (third === "put") {
      world.store.set(key, readFileSync(fileArg(args)));
      return replay(args);
    }
    if (!knobs.stubbornObject) world.store.delete(key);
    return replay(args);
  }
  if (group === "r2" && sub === "bucket") {
    if (third === "create") {
      if (!R2_BUCKET_NAME.test(args[3])) return replay(args, { mutate: (result) => ({ ...result, exit_code: 1, stderr: `The bucket name "${args[3]}" is invalid` }) });
      world.buckets.push(args[3]);
    }
    else world.buckets = world.buckets.filter((name) => name !== args[3]);
    return replay(args);
  }
  if (group === "d1" && sub === "create") {
    world.d1.push({ uuid: "drill-d1-id", name: third });
    return replay(args);
  }
  if (group === "d1" && sub === "execute" && args.includes("--command")) {
    const result = replay(args, { case: "fts-discover-schema" });
    return knobs.discoverRows === null ? result : withDiscoverRows(result, knobs.discoverRows);
  }
  if (group === "d1" && sub === "execute") {
    const result = replay(args, { case: knobs.d1ExecuteCase });
    if (result.exit_code === 0) {
      const file = fileArg(args);
      if (path.basename(file) === "edit.sql") world.editedSql.push(readFileSync(file, "utf8"));
      else world.executedSql = readFileSync(file, "utf8");
    }
    return result;
  }
  if (group === "d1" && sub === "export") {
    // Wrangler writes table rows only; exportD1ByName appends the index and
    // trigger definitions itself after this call returns.
    return replay(args, {
      case: args.includes("--table") ? "fts-export-by-name" : "p3-d1-export",
      fileContents: { "files/export.sql": knobs.exportBody },
    });
  }
  if (group === "d1" && sub === "delete") {
    if (!knobs.stubbornD1) world.d1 = world.d1.filter((db) => db.name !== third);
    return replay(args);
  }
  if (group === "kv" && third === "create") {
    world.evidenceAtKvCreate = existsSync(evidencePath()) ? readEvidence() : null;
    world.kv.push({ id: "drill-kv-id", title: fourth });
    return replay(args, { case: "p3-kv-create" });
  }
  if (group === "kv" && third === "delete") {
    world.kv = world.kv.filter((namespace) => namespace.id !== args[args.indexOf("--namespace-id") + 1]);
    return replay(args);
  }
  if (group === "delete") {
    world.workers = world.workers.filter((name) => name !== args[args.indexOf("--name") + 1]);
    return replay(args);
  }
  throw new Error(`unexpected wrangler call: ${argsKey(args)}`);
};

const makeDeps = (): DrillDeps => {
  repoRunner = fakeRunner({ respond, projectRoot: repoRoot });
  deployRunnerFake = fakeRunner({
    respond: (args) => {
      world.events.push(`deploy-runner ${argsKey(args)}`);
      if (args[0] !== "deploy") throw new Error(`unexpected deploy call: ${argsKey(args)}`);
      world.workers.push(DRILL);
      return replay(args, { case: "p3-deploy" });
    },
  });
  return {
    runner: repoRunner,
    deployRunner: (root: string) => {
      world.deployRoots.push(root);
      return deployRunnerFake;
    },
    client: {
      listWorkerScripts: async () => world.workers.map((id) => ({ id, tag: `tag-${id}` })),
      listD1Databases: async () => world.d1,
      listKvNamespaces: async () => world.kv,
      listR2Buckets: async () => world.buckets.map((name) => ({ name })),
      workerSettings: async () => ({ vars: {}, bindings: knobs.settingsBindings }),
    },
    git: async (args) => {
      gitCalls.push(args);
      world.events.push(`git ${args.slice(0, 2).join(" ")}`);
      if (args[0] === "cat-file") return { exitCode: knobs.haveCommit ? 0 : 128, stderr: "" };
      if (args[0] === "worktree" && args[1] === "add") {
        mkdirSync(path.join(args[2], "src"), { recursive: true });
        mkdirSync(path.join(args[2], "website", "src"), { recursive: true });
        writeFileSync(path.join(args[2], "src/worker.ts"), "export default {};\n");
        writeFileSync(path.join(args[2], "website", "src", "worker.ts"), "export default {};\n");
        return { exitCode: 0, stderr: "" };
      }
      if (args[0] === "worktree" && args[1] === "remove") {
        rmSync(args[3], { recursive: true, force: true });
        return { exitCode: 0, stderr: "" };
      }
      throw new Error(`unexpected git call: ${argsKey(args)}`);
    },
    build: async (command, cwd, env) => {
      world.events.push(`build ${command.join(" ")}`);
      world.buildEnvs.push(env);
      world.buildCwds.push(cwd);
      if (command[1] === "install") return;
      world.config = JSON.parse(readFileSync(path.join(cwd, "wrangler.jsonc"), "utf8")) as EmdashWranglerConfig;
      const { d1_databases, kv_namespaces, r2_buckets, images } = world.config;
      mkdirSync(path.join(cwd, ".wrangler/deploy"), { recursive: true });
      mkdirSync(path.join(cwd, "dist/server"), { recursive: true });
      writeFileSync(path.join(cwd, ".wrangler/deploy/config.json"), JSON.stringify({ configPath: "../../dist/server/wrangler.json" }));
      writeFileSync(path.join(cwd, "dist/server/entry.mjs"), "export default {};\n");
      writeFileSync(
        path.join(cwd, "dist/server/wrangler.json"),
        JSON.stringify({
          main: "entry.mjs",
          d1_databases,
          kv_namespaces,
          r2_buckets,
          ...(knobs.builtBindings === "complete" ? { images } : {}),
          triggers: { crons: knobs.builtCrons },
        }),
      );
    },
    fetchUrl: async (url) => {
      world.events.push(`fetch ${url}`);
      if (url.includes("/_emdash/api/search?")) {
        world.searchFetches.push(url);
        if (typeof knobs.searchItems === "number") return { status: knobs.searchItems, bytes: new Uint8Array() };
        const items = knobs.searchItems === "empty" ? [] : [{ collection: "blog", id: "b1", slug: "b1", title: "t", snippet: "s", score: 1 }];
        return { status: 200, bytes: new TextEncoder().encode(JSON.stringify({ success: true, data: { items } })) };
      }
      return url.includes("/_emdash/api/media/file/")
        ? { status: 200, bytes: new Uint8Array(knobs.mediaBytes) }
        : { status: knobs.pageNotReadyFetches-- > 0 ? 404 : knobs.pageStatus, bytes: new Uint8Array() };
    },
    sleep: async () => {},
    now: () => NOW,
  };
};

const input = (overrides: Partial<DrillInput> = {}): DrillInput => ({
  repoRoot,
  workspace: "ws",
  worker: WORKER,
  backupBucket: BACKUP_BUCKET,
  compatibilityDate: "2026-06-11",
  buildCommand: "bun run build",
  workersDevSubdomain: SUBDOMAIN,
  runId: RUN_ID,
  location: "eeur",
  ...overrides,
});

const expectHalt = async (promise: Promise<unknown>, code: FleetHaltCode): Promise<void> => {
  const error = await promise.then(
    () => null,
    (caught: Error) => caught,
  );
  expect(error).toBeInstanceOf(FleetHalt);
  expect((error as FleetHalt).code).toBe(code);
};

const indexOfEvent = (prefix: string): number => world.events.findIndex((event) => event.startsWith(prefix));

beforeEach(() => {
  repoRoot = mkdtempSync(path.join(tmpdir(), "restore-drill-test-"));
  world = {
    store: new Map(),
    d1: [],
    kv: [],
    buckets: [],
    workers: [],
    events: [],
    buildEnvs: [],
    buildCwds: [],
    deployRoots: [],
    executedSql: null,
    editedSql: [],
    searchFetches: [],
    evidenceAtKvCreate: null,
    config: null,
  };
  knobs = defaultKnobs();
  gitCalls = [];
  seedBackup(world.store, RUN_ID);
});

afterEach(() => rmSync(repoRoot, { recursive: true, force: true }));

describe("criterion 1 and 2: the drill", () => {
  test("a passing drill runs the steps in order, proves all three conditions and leaves nothing behind", async () => {
    const evidence = await runDrill(makeDeps(), input());

    expect(evidence.status).toBe("passed");
    const order = [
      "r2 object get fleet-backups/sites/fleet-site/20261002T030000Z/manifest.json",
      "git cat-file",
      "git worktree add",
      "build bun install --frozen-lockfile",
      `d1 create ${DRILL}`,
      `d1 execute ${DRILL} --remote --file`,
      `r2 bucket create ${DRILL}`,
      `r2 object put ${DRILL}/${MEDIA_KEY}`,
      `kv namespace create ${DRILL}-session`,
      "build bun run build",
      "deploy-runner deploy",
      `fetch https://${DRILL}.${SUBDOMAIN}.workers.dev/`,
      `delete --name ${DRILL} --force`,
      `d1 delete ${DRILL} -y`,
      "kv namespace delete --namespace-id drill-kv-id -y",
      `r2 object delete ${DRILL}/${MEDIA_KEY} --remote`,
      `r2 bucket delete ${DRILL}`,
      "git worktree remove",
    ];
    const positions = order.map(indexOfEvent);
    expect(order.filter((_, index) => positions[index] < 0)).toEqual([]);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(world.d1).toEqual([]);
    expect(world.kv).toEqual([]);
    expect(world.buckets).toEqual([]);
    expect(world.workers).toEqual([]);
    expect([...world.store.keys()].filter((key) => key.startsWith(DRILL))).toEqual([]);
  });

  test("restores the reordered export, re-exports the drill D1 and compares sorted statements", async () => {
    await runDrill(makeDeps(), input());
    const executed = world.executedSql ?? "";
    expect(executed.indexOf("CREATE TABLE media_folders")).toBeGreaterThan(-1);
    expect(executed.indexOf("CREATE TABLE media_folders")).toBeLessThan(executed.indexOf("INSERT INTO \"media\""));
    const exportCall = repoRunner.calls.find((args) => args[0] === "d1" && args[1] === "export") ?? [];
    expect(exportCall.slice(0, 4)).toEqual(["d1", "export", DRILL, "--remote"]);
    expect(exportCall[exportCall.length - 2]).toBe("--output");
    expect(exportCall[exportCall.length - 1].endsWith("/reexport.sql")).toBe(true);
    const evidence = readEvidence();
    expect(evidence.reorder_check).toEqual({ reorder: "ok", check: "ok" });
    expect(evidence.sorted_equal?.a).toBe(evidence.sorted_equal?.b ?? -1);
    expect(evidence.sorted_equal?.a).toBeGreaterThan(8);
  });

  test("the recorded FK-order execute failure halts EMDASH_RESOURCE_CREATE_FAILED and every created resource is removed with read-back", async () => {
    knobs.d1ExecuteCase = "p3-d1-execute-fk-order";
    const error = await runDrill(makeDeps(), input()).then(
      () => null,
      (caught: Error) => caught,
    );
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("EMDASH_RESOURCE_CREATE_FAILED");
    expect((error as DeployHalt).message).toContain("no such table: main.media_folders");
    expect(world.d1).toEqual([]);
    expect(world.kv).toEqual([]);
    expect(world.buckets).toEqual([]);
    expect(world.workers).toEqual([]);
    expect([...world.store.keys()].filter((key) => key.startsWith(DRILL))).toEqual([]);
    const evidence = readEvidence();
    expect(evidence.status).toBe("failed");
    expect(evidence.cleanup?.every((step) => step.proven)).toBe(true);
  });

  test("an unequal re-export throws RESTORE_COMPARE_FAILED and cleanup still runs", async () => {
    knobs.exportBody = BYNAME_EXPORT.replace("PRAGMA defer_foreign_keys=TRUE;", "PRAGMA defer_foreign_keys=FALSE;");
    await expectHalt(runDrill(makeDeps(), input()), "RESTORE_COMPARE_FAILED");
    expect(world.events.some((event) => event.startsWith("deploy-runner"))).toBe(false);
    expect(world.d1).toEqual([]);
    expect(world.buckets).toEqual([]);
    expect(readEvidence().status).toBe("failed");
  });

  test("drill resources come from renderEmdashDrillConfig with the workers.dev site url", async () => {
    await runDrill(makeDeps(), input());
    expect(world.config).toEqual(
      renderEmdashDrillConfig({
        name: DRILL,
        compatibilityDate: "2026-06-11",
        d1Name: DRILL,
        d1Id: "drill-d1-id",
        mediaBucket: DRILL,
        kvId: "drill-kv-id",
        siteUrl: `https://${DRILL}.${SUBDOMAIN}.workers.dev`,
      }),
    );
    expect(world.config?.triggers.crons).toEqual([]);
    expect(world.config?.send_email).toBeUndefined();
  });

  test("assertEmdashDeployedConfig runs before wrangler deploy: a missing drill binding stops the deploy", async () => {
    knobs.builtBindings = "no-images";
    const error = await runDrill(makeDeps(), input()).then(
      () => null,
      (caught: Error) => caught,
    );
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("EMDASH_ENTRY_PROOF_FAILED");
    expect(deployRunnerFake.calls).toEqual([]);
    expect(world.d1).toEqual([]);
    expect(world.kv).toEqual([]);
    expect(world.buckets).toEqual([]);
  });

  test("a cron in the built drill config stops the deploy", async () => {
    knobs.builtCrons = ["* * * * *"];
    await expect(runDrill(makeDeps(), input())).rejects.toBeInstanceOf(DeployHalt);
    expect(deployRunnerFake.calls).toEqual([]);
  });

  test("the build gets SITE set to the drill Worker URL, like a Builds trigger variable", async () => {
    await runDrill(makeDeps(), input());
    expect(world.buildEnvs.at(-1)).toEqual({ SITE: `https://${DRILL}.${SUBDOMAIN}.workers.dev` });
  });

  test("a fresh drill hostname that answers 404 a few times before 200 still passes", async () => {
    knobs.pageNotReadyFetches = 3;
    const evidence = await runDrill(makeDeps(), input());
    expect(evidence.status).toBe("passed");
    expect(world.events.filter((event) => event === `fetch https://${DRILL}.${SUBDOMAIN}.workers.dev/`)).toHaveLength(4);
  });

  test("the drill bundle is built with the project build command in the worktree", async () => {
    await runDrill(makeDeps(), input({ buildCommand: "npm run build:site" }));
    expect(world.events).toContain("build npm run build:site");
  });

  test("a page that is not 200 fails the drill and cleanup still proves every resource gone", async () => {
    knobs.pageStatus = 503;
    await expect(runDrill(makeDeps(), input())).rejects.toBeInstanceOf(DeployHalt);
    expect(world.workers).toEqual([]);
    expect(world.d1).toEqual([]);
    expect(readEvidence().page).toEqual({ status: 503 });
  });

  test("a media sha1 that differs from the manifest fails with MEDIA_HASH_MISMATCH", async () => {
    knobs.mediaBytes = Buffer.from("other bytes");
    await expectHalt(runDrill(makeDeps(), input()), "MEDIA_HASH_MISMATCH");
    expect(readEvidence().media).toEqual({ storage_key: MEDIA_KEY, sha1_match: false });
  });

  test("a drill Worker that declares send_email fails", async () => {
    knobs.settingsBindings = [{ type: "send_email", name: "EMAIL" }];
    await expect(runDrill(makeDeps(), input())).rejects.toBeInstanceOf(DeployHalt);
    expect(world.workers).toEqual([]);
  });

  test("without --run-id the newest backup run comes from the backup run record", async () => {
    seedBackup(world.store, OLDER_RUN_ID);
    world.store.set(`${BACKUP_BUCKET}/_runner/backup/${WORKER}.json`, Buffer.from(JSON.stringify(runRecord(RUN_ID))));
    const evidence = await runDrill(makeDeps(), input({ runId: undefined }));
    expect(evidence.run_id).toBe(RUN_ID);
    expect(world.events.some((event) => event.includes(OLDER_RUN_ID))).toBe(false);
  });

  test("without --run-id a failed newest run halts before anything is created", async () => {
    world.store.set(`${BACKUP_BUCKET}/_runner/backup/${WORKER}.json`, Buffer.from(JSON.stringify(runRecord(RUN_ID, { status: "failed", manifest_key: null, error: { code: "X", message: "y" } }))));
    await expect(runDrill(makeDeps(), input({ runId: undefined }))).rejects.toBeInstanceOf(DeployHalt);
    expect(repoRunner.calls.filter((args) => args.includes("create"))).toEqual([]);
  });
});

describe("d1-location (criterion 3)", () => {
  test("the drill creates its D1 with --location <hint> and records the hint in the evidence", async () => {
    const evidence = await runDrill(makeDeps(), input());

    expect(evidence.status).toBe("passed");
    const createArgs = repoRunner.calls.find((args) => args[0] === "d1" && args[1] === "create");
    expect(createArgs).toEqual(["d1", "create", DRILL, "--location", "eeur"]);
    expect(readEvidence().d1_location).toBe("eeur");
  });

  test("an input with no location halts INVALID_CONFIG naming worker.emdash.location before the manifest read and every create", async () => {
    const error = await runDrill(makeDeps(), input({ location: undefined })).then(
      () => { throw new Error("expected location refusal"); },
      (caught: Error) => caught,
    );

    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("INVALID_CONFIG");
    expect((error as DeployHalt).message).toContain("worker.emdash.location");
    expect(repoRunner.calls).toEqual([]);
    expect(gitCalls).toEqual([]);
    expect(readEvidence().error?.code).toBe("INVALID_CONFIG");
  });
});

describe("manifests written before deployed_commit_source existed", () => {
  const manifestKey = `${BACKUP_BUCKET}/sites/${WORKER}/${RUN_ID}/manifest.json`;

  test("a stored manifest without the field is accepted and the drill passes", async () => {
    const { deployed_commit_source: _absent, ...storedBeforeTheField } = manifestFor(RUN_ID);
    world.store.set(manifestKey, Buffer.from(JSON.stringify(storedBeforeTheField)));
    const evidence = await runDrill(makeDeps(), input({ runId: RUN_ID }));
    expect(evidence.status).toBe("passed");
    expect(world.events.some((event) => event.startsWith("git cat-file"))).toBe(true);
  });

  test("a manifest with a value outside build and inferred is still rejected before anything is created", async () => {
    world.store.set(manifestKey, Buffer.from(JSON.stringify({ ...manifestFor(RUN_ID), deployed_commit_source: "guess" })));
    await expect(runDrill(makeDeps(), input({ runId: RUN_ID }))).rejects.toThrow("deployed_commit_source");
    expect(repoRunner.calls.filter((args) => args.includes("create"))).toEqual([]);
  });
});

describe("criterion 2b: deployed commit must be local", () => {
  test("a missing commit halts before any create call and spawns no fetch", async () => {
    knobs.haveCommit = false;
    await expectHalt(runDrill(makeDeps(), input()), "DEPLOYED_COMMIT_MISSING_LOCALLY");
    expect(gitCalls[0]).toEqual(["cat-file", "-e", `${COMMIT}^{commit}`]);
    expect(gitCalls.map((args) => args[0])).not.toContain("fetch");
    expect(gitCalls.some((args) => args[0] === "worktree")).toBe(false);
    expect(repoRunner.calls.filter((args) => args.includes("create"))).toEqual([]);
    expect(repoRunner.calls.filter((args) => args[0] === "d1" || args[1] === "bucket" || args[1] === "namespace")).toEqual([]);
    expect(deployRunnerFake.calls).toEqual([]);
  });
});

describe("criterion 3: cleanup is proven by read-back", () => {
  test("a D1 that is still listed after its delete command throws DRILL_CLEANUP_UNPROVEN", async () => {
    knobs.stubbornD1 = true;
    await expectHalt(runDrill(makeDeps(), input()), "DRILL_CLEANUP_UNPROVEN");
    const cleanup = readEvidence().cleanup ?? [];
    expect(cleanup.find((step) => step.resource === "d1")?.proven).toBe(false);
    expect(cleanup.find((step) => step.resource === "bucket")?.proven).toBe(true);
    expect(readEvidence().status).toBe("failed");
  });

  test("an object that survives its delete command is unproven", async () => {
    knobs.stubbornObject = true;
    await expectHalt(runDrill(makeDeps(), input()), "DRILL_CLEANUP_UNPROVEN");
    expect((readEvidence().cleanup ?? []).find((step) => step.resource === `object:${MEDIA_KEY}`)?.proven).toBe(false);
  });

  test("a read-back error that is not a not-found message leaves the object unproven", async () => {
    knobs.objectGetError = "Access Denied";
    await expectHalt(runDrill(makeDeps(), input()), "DRILL_CLEANUP_UNPROVEN");
    const step = (readEvidence().cleanup ?? []).find((entry) => entry.resource === `object:${MEDIA_KEY}`);
    expect(step?.proven).toBe(false);
    expect(step?.detail).toContain("Access Denied");
  });

  test("when the drill itself failed, the original error is rethrown even if cleanup is unproven", async () => {
    knobs.pageStatus = 500;
    knobs.stubbornD1 = true;
    const error = await runDrill(makeDeps(), input()).then(
      () => null,
      (caught: Error) => caught,
    );
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("EMDASH_ENTRY_PROOF_FAILED");
    expect((readEvidence().cleanup ?? []).find((step) => step.resource === "d1")?.proven).toBe(false);
  });

  test("the temporary directory and worktree are gone after the drill", async () => {
    await runDrill(makeDeps(), input());
    const worktreeAdd = gitCalls.find((args) => args[0] === "worktree" && args[1] === "add") ?? [];
    expect(worktreeAdd.slice(3)).toEqual([COMMIT]);
    expect(existsSync(worktreeAdd[2])).toBe(false);
    expect(existsSync(path.dirname(worktreeAdd[2]))).toBe(false);
  });
});

describe("search-enabled backup export (criteria 3, 4)", () => {
  test("the re-export goes through the shared by-name path: two schema reads, one --table export (criterion 3)", async () => {
    const evidence = await runDrill(makeDeps(), input());
    expect(evidence.status).toBe("passed");
    const discovery = repoRunner.calls.filter((args) => args[0] === "d1" && args[1] === "execute" && args.includes("--command"));
    expect(discovery).toHaveLength(2);
    expect(discovery[0].slice(0, 6)).toEqual(["d1", "execute", DRILL, "--remote", "--json", "--command"]);
    const exportCall = repoRunner.calls.find((args) => args[0] === "d1" && args[1] === "export") ?? [];
    expect(exportCall.filter((arg, index) => index > 0 && exportCall[index - 1] === "--table")).toEqual([
      "_emdash_collections",
      "audit_log",
      "ec_blog",
      "media",
      "media_folders",
    ]);
    expect(evidence.sorted_equal?.a).toBe(evidence.sorted_equal?.b ?? -1);
  });

  test("after deploy the drill requires the entry in search results, then the edited word finds it (criterion 4)", async () => {
    const evidence = await runDrill(makeDeps(), input());
    expect(evidence.status).toBe("passed");
    expect(world.searchFetches).toHaveLength(2);
    expect(world.searchFetches[0]).toContain(`/_emdash/api/search?q=fleetprobeterm`);
    expect(world.editedSql).toHaveLength(1);
    expect(world.editedSql[0]).toMatch(/UPDATE\s+"?ec_blog"?/);
    expect(world.editedSql[0]).toContain("b1");
    const editWord = /q=(\w+)/.exec(world.searchFetches[1])?.[1] ?? "";
    expect(editWord).not.toBe("fleetprobeterm");
    expect(world.editedSql[0]).toContain(editWord);
    expect((evidence as { search?: Array<{ collection: string; outcome: string; entry_id?: string }> }).search).toEqual([
      { collection: "blog", outcome: "passed", entry_id: "b1" },
    ]);
  });

  test("a searchable Portable Text field uses indexed prose and stays valid after the SQL edit (F1)", async () => {
    const blocks = prosemirrorToPortableText({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello world" }] }] });
    const stored: string = JSON.stringify(blocks);
    const dump: string = BYNAME_EXPORT
      .replace("fleetprobeterm post", stored)
      .replace("DEFAULT 'string'", "DEFAULT 'portableText'")
      .replace("'f-blog-excerpt','c-blog','excerpt',1", "'f-blog-excerpt','c-blog','excerpt',0");
    seedBackup(world.store, RUN_ID, withAppended(dump));
    knobs.exportBody = dump;
    const restored: Database = new Database(":memory:");
    restored.exec(withAppended(dump));
    restored.exec("CREATE VIRTUAL TABLE search USING fts5(id UNINDEXED, title)");
    const deps: DrillDeps = makeDeps();
    try {
      const evidence: DrillEvidence = await runDrill({
        ...deps,
        fetchUrl: async (url: string): Promise<{ status: number; bytes: Uint8Array }> => {
          if (!url.includes("/_emdash/api/search?")) return deps.fetchUrl(url);
          if (world.editedSql.length === 1) restored.exec(world.editedSql[0]);
          expect(restored.query("SELECT json_valid(title) AS valid FROM ec_blog WHERE id = 'b1'").get()).toEqual({ valid: 1 });
          // EmDash FtsManager.searchValueExpr indexes these JSON leaves, excluding generated keys.
          restored.exec("DELETE FROM search; INSERT INTO search SELECT id, (SELECT group_concat(j.value, ' ') FROM json_tree(title) AS j WHERE j.key IN ('text','alt','caption','code') AND j.type = 'text') FROM ec_blog");
          const word: string = new URL(url).searchParams.get("q")!;
          const items: Array<{ collection: string; id: string }> = restored.query("SELECT 'blog' AS collection, id FROM search WHERE search MATCH ?").all(word) as Array<{ collection: string; id: string }>;
          return { status: 200, bytes: new TextEncoder().encode(JSON.stringify({ data: { items } })) };
        },
      }, input());
      expect(evidence.search).toEqual([{ collection: "blog", entry_id: "b1", outcome: "passed" }]);
      expect(world.editedSql).toHaveLength(1);
      const edited: { title: string } = restored.query("SELECT title FROM ec_blog WHERE id = 'b1'").get() as { title: string };
      expect(JSON.parse(edited.title)[0].children[0].text).toContain("Hello world");
    } finally {
      restored.close();
    }
  });

  test("a 200 search answer without the entry fails DRILL_SEARCH_FAILED (criterion 4)", async () => {
    knobs.searchItems = "empty";
    await expectHalt(runDrill(makeDeps(), input()), "DRILL_SEARCH_FAILED");
    expect(world.d1).toEqual([]);
    expect(readEvidence().status).toBe("failed");
    expect(readEvidence().error?.code).toBe("DRILL_SEARCH_FAILED");
  });

  test("a non-200 search answer fails DRILL_SEARCH_FAILED (criterion 4)", async () => {
    knobs.searchItems = 503;
    await expectHalt(runDrill(makeDeps(), input()), "DRILL_SEARCH_FAILED");
  });

  test("a searchable collection with no published entry is recorded search not checked, never passed (criterion 4)", async () => {
    const noEntry = BYNAME_EXPORT.replace("'published'", "'draft'");
    seedBackup(world.store, RUN_ID, withAppended(noEntry));
    knobs.exportBody = noEntry;
    const evidence = await runDrill(makeDeps(), input());
    expect(evidence.status).toBe("passed");
    expect(world.searchFetches).toEqual([]);
    expect((evidence as { search?: Array<{ collection: string; outcome: string }> }).search).toEqual([
      expect.objectContaining({ collection: "blog", outcome: "search not checked" }),
    ]);
  });
});

describe("repo_subdirectory (criterion 6)", () => {
  test("with website the install, config write, build and deploy runner all run in <worktree>/website", async () => {
    const evidence = await runDrill(makeDeps(), input({ repoSubdirectory: "website" }));
    expect(evidence.status).toBe("passed");
    const worktree = world.deployRoots[0].replace(/\/website$/, "");
    expect(world.buildCwds).toEqual([path.join(worktree, "website"), path.join(worktree, "website")]);
    expect(existsSync(path.join(worktree, "wrangler.jsonc"))).toBe(false);
    expect(world.deployRoots).toEqual([path.join(worktree, "website")]);
  });

  test("with / everything stays at the worktree root", async () => {
    const evidence = await runDrill(makeDeps(), input({ repoSubdirectory: "/" }));
    expect(evidence.status).toBe("passed");
    const worktree = world.deployRoots[0];
    expect(world.buildCwds).toEqual([worktree, worktree]);
  });
});

describe("backups written before the by-name export (criterion 9)", () => {
  test("an old whole export restores and the canonicalized re-export passes sorted-equal", async () => {
    seedBackup(world.store, RUN_ID, RAW_EXPORT);
    // The re-export writes the same text forms an old backup carried (IF NOT
    // EXISTS, whitespace before the semicolon): sorted-equal's
    // canonicalization must still compare them equal.
    knobs.exportBody = RAW_EXPORT;
    knobs.discoverRows = (rows) => rows.filter((row) => row.type !== "index" && row.type !== "trigger");
    const evidence = await runDrill(makeDeps(), input());
    expect(evidence.status).toBe("passed");
    expect(evidence.sorted_equal?.a).toBe(evidence.sorted_equal?.b ?? -1);
  });

  test("a real data difference still fails the comparison", async () => {
    seedBackup(world.store, RUN_ID, RAW_EXPORT);
    knobs.exportBody = `${RAW_EXPORT}INSERT INTO "media" ("id") VALUES('planted');\n`;
    knobs.discoverRows = (rows) => rows.filter((row) => row.type !== "index" && row.type !== "trigger");
    await expectHalt(runDrill(makeDeps(), input()), "RESTORE_COMPARE_FAILED");
    expect(readEvidence().status).toBe("failed");
  });
});

describe("criterion 4: evidence", () => {
  test("names are written before each later create so a crashed drill can be cleaned", async () => {
    await runDrill(makeDeps(), input());
    const atKv = world.evidenceAtKvCreate;
    expect(atKv?.status).toBe("running");
    expect(atKv?.resources.d1).toBe(DRILL);
    expect(atKv?.resources.bucket).toBe(DRILL);
    expect(atKv?.resources.objects).toEqual([MEDIA_KEY]);
    expect(atKv?.resources.kv).toBe(`${DRILL}-session`);
  });

  test("the final file holds manifest summary, tool results, page, media, config read-back and cleanup read-backs", async () => {
    await runDrill(makeDeps(), input());
    const evidence = readEvidence();
    expect(evidence.manifest).toMatchObject({ run_id: RUN_ID, deployed_commit: COMMIT, media_count: 1 });
    expect(evidence.page).toEqual({ status: 200 });
    expect(evidence.media).toEqual({ storage_key: MEDIA_KEY, sha1_match: true });
    expect(evidence.drill_config).toEqual({ built_crons: 0, send_email_binding: false });
    expect((evidence.cleanup ?? []).map((step) => step.resource)).toEqual(["worker", "d1", "kv", `object:${MEDIA_KEY}`, "bucket", "worktree"]);
    expect((evidence.cleanup ?? []).every((step) => step.proven)).toBe(true);
    expect(evidence.error).toBeNull();
    expect(evidence.status).toBe("passed");
  });

  test("the failed halt is recorded with its code", async () => {
    knobs.haveCommit = false;
    await expect(runDrill(makeDeps(), input())).rejects.toBeInstanceOf(FleetHalt);
    expect(readEvidence().error?.code).toBe("DEPLOYED_COMMIT_MISSING_LOCALLY");
  });
});

describe("criterion 5: forbidden commands and leaked URLs", () => {
  test("the script text holds no d1 restore call, no git remote update and no linger command", () => {
    // Tripwires name the call-array elements; space-separated forms could never match this codebase's call form.
    const text = readFileSync(path.join(SKILL, "scripts", "run-restore-drill.ts"), "utf8");
    expect(text.includes('"time-travel"')).toBe(false);
    expect(text.includes('"fetch"')).toBe(false);
    expect(text.includes("enable-linger")).toBe(false);
  });

  test("a leaky d1 export stdout never reaches an invocation record or the evidence file", async () => {
    const deps = makeDeps();
    const leaky = "Uploading to https://x.r2.cloudflarestorage.com/d1-export/abc.sql?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=deadbeef";
    const leakyRunner = fakeRunner({
      respond: (args) =>
        args[0] === "d1" && args[1] === "export"
          ? replay(args, { case: args.includes("--table") ? "fts-export-by-name" : "p3-d1-export", fileContents: { "files/export.sql": knobs.exportBody }, mutate: (r) => ({ ...r, stdout: leaky }) })
          : respond(args),
      projectRoot: repoRoot,
    });
    await runDrill({ ...deps, runner: leakyRunner }, input());
    const records = JSON.stringify([...leakyRunner.invocations, ...deployRunnerFake.invocations]);
    expect(records).not.toContain("X-Amz-");
    expect(records).not.toContain("r2.cloudflarestorage.com");
    expect(readFileSync(evidencePath(), "utf8")).not.toContain("X-Amz-");
    expect(leakyRunner.calls.some((args) => args[0] === "d1" && args[1] === "export")).toBe(true);
  });
});
