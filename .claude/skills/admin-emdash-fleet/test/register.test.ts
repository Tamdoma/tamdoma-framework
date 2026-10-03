import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { mkdir, mkdtemp, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { dump, load } from "js-yaml";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import fleetSchema from "../data/emdash-fleet.schema.json";
import type { BackupRunRecord, Fleet } from "../scripts/libraries/contracts";
import { FleetHalt } from "../scripts/libraries/halt";
import type { SiteResult } from "../scripts/libraries/contracts";
import { runRegister, type RegisterDeps, type SpawnResult } from "../scripts/run-register";
import { fakeRunner, type FakeRunner } from "./helpers/fake-runner";

const ENV_NAMES = ["FLEET_TEST_ACCOUNT_ID", "FLEET_TEST_API_TOKEN", "FLEET_TEST_BACKUP_BUCKET"] as const;
const originalEnv: Record<string, string | undefined> = Object.fromEntries(ENV_NAMES.map((name) => [name, process.env[name]]));

const BUCKET = "backups-bucket";
const WORKER = "fleet-site";
const WORKSPACE = "site-a";
const RECORD_KEY = `${BUCKET}/_runner/backup/${WORKER}.json`;
const SKILL_SCRIPTS = path.resolve(import.meta.dir, "../scripts");
const EXTENSION_YAML = path.resolve(import.meta.dir, "../../../extensions/emdash-cms/extension.yaml");

const registry = {
  _schema_version: "1.0.0",
  accounts: [
    {
      label: "fleet-test",
      cf_account_id_env: "FLEET_TEST_ACCOUNT_ID",
      cf_api_token_env: "FLEET_TEST_API_TOKEN",
      github_owner: "Tamdoma",
      github_provider_account_id: "1",
      workers_dev_subdomain: "fleet-test",
      emdash: { email_sender_domain_env: "FLEET_TEST_SENDER", backup_bucket_env: "FLEET_TEST_BACKUP_BUCKET" },
    },
  ],
};

const deployConfig = {
  _schema_version: "4.0.0",
  account_label: "fleet-test",
  repo: { owner: "tamdoma", name: "fleet-site", id: "1" },
  worker: {
    name: WORKER,
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    artifact_authority: { mode: "canonical_build_closure" },
    workers_dev_url: "https://fleet-site.fleet-test.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["example.test"],
    canonical_host: "example.test",
    workers_dev_post_go_live: "keep_enabled",
    runtime: "emdash",
    emdash: {
      d1_database_name: "fleet-site-db",
      media_bucket_name: "fleet-site-media",
      session_kv_title: "fleet-site-sessions",
      placement: { mode: "smart" },
      site_url: "https://example.test",
      bun_version: "1.3.0",
      alert_inbox: "ops@example.test",
    },
  },
  builds: {},
  go_live: { durability_model: "config_declared" },
};

const runRecord = (overrides: Partial<BackupRunRecord> = {}): BackupRunRecord => ({
  _schema_version: "1.0.0",
  run_id: "20261002T030000Z",
  worker: WORKER,
  status: "ok",
  started_at: "2026-10-02T03:00:00Z",
  finished_at: "2026-10-02T03:01:00Z",
  manifest_key: `sites/${WORKER}/20261002T030000Z/manifest.json`,
  alert_inbox: "ops@example.test",
  error: null,
  ...overrides,
});

const siteResult = (status: "ok" | "failed"): SiteResult => ({
  worker: WORKER,
  status,
  alert_inbox: "ops@example.test",
  account_label: "fleet-test",
  run_id: "20261002T030000Z",
});

let tmp: string;
let repoRoot: string;
let fleetPath: string;

type Harness = {
  deps: RegisterDeps;
  runner: FakeRunner;
  writes: string[];
  spawns: Array<{ cmd: string[]; cwd: string }>;
  listCalls: () => number;
};

type HarnessOptions = {
  buckets?: string[];
  record?: BackupRunRecord;
  spawnResult?: SpawnResult;
  env?: Record<string, string | undefined>;
};

const harness = ({ buckets = [BUCKET], record = runRecord(), spawnResult, env = { EMDASH_FLEET_FILE: fleetPath } }: HarnessOptions = {}): Harness => {
  const writes: string[] = [];
  const spawns: Array<{ cmd: string[]; cwd: string }> = [];
  let listed = 0;
  const runner = fakeRunner({
    respond: (args) => {
      if (args.join(" ").startsWith(`r2 object get ${RECORD_KEY} --file `)) {
        writeFileSync(args[args.indexOf("--file") + 1], JSON.stringify(record));
        return "Download complete";
      }
      throw new Error(`unexpected wrangler call: ${args.join(" ")}`);
    },
  });
  return {
    runner,
    writes,
    spawns,
    listCalls: () => listed,
    deps: {
      connect: () => ({
        client: {
          listR2Buckets: async () => {
            listed += 1;
            return buckets.map((name) => ({ name }));
          },
        },
        runner,
      }),
      spawn: async (cmd, cwd) => {
        spawns.push({ cmd, cwd });
        return spawnResult ?? { stdout: `progress line\n${JSON.stringify(siteResult(record.status))}\n`, stderr: "", exitCode: 0 };
      },
      writeFile: async (filePath, content) => {
        writes.push(filePath);
        await writeFile(filePath, content);
      },
      env,
    },
  };
};

const input = (): { repo_root: string; workspace: string } => ({ repo_root: repoRoot, workspace: WORKSPACE });

const haltOf = async (run: () => Promise<unknown>): Promise<FleetHalt> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof FleetHalt) return error;
    throw error;
  }
  throw new Error("expected FleetHalt");
};

beforeEach(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "register-test-"));
  repoRoot = path.join(tmp, "repo");
  fleetPath = path.join(tmp, "emdash-fleet.yaml");
  await mkdir(path.join(repoRoot, ".spec/shared/infrastructure"), { recursive: true });
  await mkdir(path.join(repoRoot, `.spec/workspaces/${WORKSPACE}/infrastructure`), { recursive: true });
  await writeFile(path.join(repoRoot, ".spec/shared/infrastructure/deploy-accounts.yaml"), dump(registry));
  await writeFile(path.join(repoRoot, `.spec/workspaces/${WORKSPACE}/infrastructure/deploy.yaml`), dump(deployConfig));
  process.env.FLEET_TEST_ACCOUNT_ID = "acct-1";
  process.env.FLEET_TEST_API_TOKEN = "token-1";
  process.env.FLEET_TEST_BACKUP_BUCKET = BUCKET;
});

afterEach(async () => {
  for (const name of ENV_NAMES) {
    const original = originalEnv[name];
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  }
  await rm(tmp, { recursive: true, force: true });
});

describe("criterion 1: setup check precedes any fleet access", () => {
  test("halts FLEET_SETUP_MISSING naming admin-emdash-fleet setup, with no write and no spawn", async () => {
    await writeFile(fleetPath, dump({ _schema_version: "1.0.0", sites: [] }));
    const before = readFileSync(fleetPath, "utf8");
    const h = harness({ buckets: ["other-bucket"] });
    const halt = await haltOf(() => runRegister(h.deps, input()));
    expect(halt.code).toBe("FLEET_SETUP_MISSING");
    expect(halt.message).toContain("admin-emdash-fleet setup");
    expect(h.listCalls()).toBe(1);
    expect(h.writes).toEqual([]);
    expect(h.spawns).toEqual([]);
    expect(readFileSync(fleetPath, "utf8")).toBe(before);
  });

  test("a missing bucket halts before an unset EMDASH_FLEET_FILE is read", async () => {
    const h = harness({ buckets: [], env: {} });
    expect((await haltOf(() => runRegister(h.deps, input()))).code).toBe("FLEET_SETUP_MISSING");
  });

  test("a missing bucket creates no fleet file", async () => {
    const h = harness({ buckets: [] });
    await haltOf(() => runRegister(h.deps, input()));
    expect(existsSync(fleetPath)).toBe(false);
  });
});

describe("criterion 2: EMDASH_FLEET_FILE", () => {
  test("unset throws FLEET_FILE_MISSING", async () => {
    const h = harness({ env: {} });
    expect((await haltOf(() => runRegister(h.deps, input()))).code).toBe("FLEET_FILE_MISSING");
    expect(h.writes).toEqual([]);
    expect(h.spawns).toEqual([]);
  });

  test("empty throws FLEET_FILE_MISSING", async () => {
    const h = harness({ env: { EMDASH_FLEET_FILE: "" } });
    expect((await haltOf(() => runRegister(h.deps, input()))).code).toBe("FLEET_FILE_MISSING");
    expect(h.writes).toEqual([]);
  });
});

describe("criterion 3: fleet file", () => {
  test("creates the file from an empty fleet and writes a schema-valid site entry", async () => {
    const h = harness();
    await runRegister(h.deps, input());
    const written = load(readFileSync(fleetPath, "utf8"));
    assertValidSchema(fleetSchema, written, "written fleet");
    expect(written).toEqual({ _schema_version: "1.0.0", sites: [{ repo_root: repoRoot, workspace: WORKSPACE }] });
    expect(h.writes).toEqual([fleetPath]);
  });

  test("appends to an existing fleet and keeps its other sites", async () => {
    const existing: Fleet = { _schema_version: "1.0.0", sites: [{ repo_root: "/srv/other", workspace: "w" }] };
    await writeFile(fleetPath, dump(existing));
    await runRegister(harness().deps, input());
    const written = load(readFileSync(fleetPath, "utf8")) as Fleet;
    assertValidSchema(fleetSchema, written, "written fleet");
    expect(written.sites).toEqual([...existing.sites, { repo_root: repoRoot, workspace: WORKSPACE }]);
  });

  test("registering the same site twice writes nothing and adds no second entry", async () => {
    const h = harness();
    await runRegister(h.deps, input());
    await runRegister(h.deps, input());
    const written = load(readFileSync(fleetPath, "utf8")) as Fleet;
    expect(written.sites).toEqual([{ repo_root: repoRoot, workspace: WORKSPACE }]);
    expect(h.writes).toEqual([fleetPath]);
  });

  test("two concurrent registrations on one fleet file both survive", async () => {
    const otherWorkspace = "site-b";
    await mkdir(path.join(repoRoot, `.spec/workspaces/${otherWorkspace}/infrastructure`), { recursive: true });
    await writeFile(path.join(repoRoot, `.spec/workspaces/${otherWorkspace}/infrastructure/deploy.yaml`), dump(deployConfig));
    const preexisting: Fleet = { _schema_version: "1.0.0", sites: [{ repo_root: "/srv/other", workspace: "w" }] };
    await writeFile(fleetPath, dump(preexisting));
    const yieldingDeps = (): RegisterDeps => {
      const { deps } = harness();
      return {
        ...deps,
        writeFile: async (filePath, content) => {
          await new Promise((resolve) => setTimeout(resolve, 30));
          await writeFile(filePath, content);
        },
      };
    };
    await Promise.all([
      runRegister(yieldingDeps(), input()),
      runRegister(yieldingDeps(), { repo_root: repoRoot, workspace: otherWorkspace }),
    ]);
    const written = load(readFileSync(fleetPath, "utf8")) as Fleet;
    assertValidSchema(fleetSchema, written, "written fleet");
    expect(written.sites).toHaveLength(3);
    expect(written.sites).toContainEqual(preexisting.sites[0]);
    expect(written.sites).toContainEqual({ repo_root: repoRoot, workspace: WORKSPACE });
    expect(written.sites).toContainEqual({ repo_root: repoRoot, workspace: otherWorkspace });
    expect(existsSync(`${fleetPath}.lock`)).toBe(false);
  });

  test("the lock file is absent after a register that halts mid-way and after one that succeeds", async () => {
    await writeFile(fleetPath, dump({ _schema_version: "1.0.0", sites: [], extra: true }));
    await expect(runRegister(harness().deps, input())).rejects.toThrow();
    expect(existsSync(`${fleetPath}.lock`)).toBe(false);
    await rm(fleetPath);
    await runRegister(harness().deps, input());
    expect(existsSync(`${fleetPath}.lock`)).toBe(false);
  });

  test("the backup spawn runs outside the lock", async () => {
    const h = harness();
    const lockedDuringSpawn: boolean[] = [];
    const deps: RegisterDeps = {
      ...h.deps,
      spawn: async (cmd, cwd) => {
        lockedDuringSpawn.push(existsSync(`${fleetPath}.lock`));
        return h.deps.spawn(cmd, cwd);
      },
    };
    await runRegister(deps, input());
    expect(lockedDuringSpawn).toEqual([false]);
  });

  test("an invalid existing fleet file throws and is not overwritten", async () => {
    await writeFile(fleetPath, dump({ _schema_version: "1.0.0", sites: [], extra: true }));
    const before = readFileSync(fleetPath, "utf8");
    const h = harness();
    await expect(runRegister(h.deps, input())).rejects.toThrow();
    expect(h.writes).toEqual([]);
    expect(readFileSync(fleetPath, "utf8")).toBe(before);
  });
});

describe("criterion 4: one backup for the site", () => {
  test("spawns backup-site.ts with the workspace and cwd of the client repo, reads the record back and returns the site result", async () => {
    const h = harness();
    const result = await runRegister(h.deps, input());
    expect(h.spawns).toEqual([{ cmd: ["bun", path.join(SKILL_SCRIPTS, "backup-site.ts"), "--workspace", WORKSPACE], cwd: repoRoot }]);
    expect(h.runner.calls.map((args) => args.slice(0, 4).join(" "))).toEqual([`r2 object get ${RECORD_KEY}`]);
    expect(result).toEqual(siteResult("ok"));
  });

  test("parses the last stdout line even when earlier lines are not JSON", async () => {
    const h = harness({ spawnResult: { stdout: `noise\n{"not":"it"}\n${JSON.stringify(siteResult("ok"))}\n\n`, stderr: "", exitCode: 0 } });
    expect(await runRegister(h.deps, input())).toEqual(siteResult("ok"));
  });

  test("a failed run record throws with the recorded code and message", async () => {
    const h = harness({
      record: runRecord({ status: "failed", manifest_key: null, error: { code: "DEPLOYED_COMMIT_UNVERIFIED", message: "deployment is not from the newest build" } }),
      spawnResult: { stdout: `${JSON.stringify(siteResult("failed"))}\n`, stderr: "", exitCode: 1 },
    });
    await expect(runRegister(h.deps, input())).rejects.toThrow(/DEPLOYED_COMMIT_UNVERIFIED.*deployment is not from the newest build/);
  });

  test("an unparsable last stdout line throws with the exit code and stderr", async () => {
    const h = harness({ spawnResult: { stdout: "crashed\n", stderr: "boom", exitCode: 2 } });
    await expect(runRegister(h.deps, input())).rejects.toThrow(/exit code 2.*boom/s);
  });
});

describe("criterion 5: extension phases", () => {
  type Phase = { name: string; skill: string; route: string; checkpoint: boolean };
  const phases = (load(readFileSync(EXTENSION_YAML, "utf8")) as { phases: Phase[] }).phases;
  const names = phases.map((phase) => phase.name);

  test("inserts register then restore-drill directly after acceptance and keeps go-live-ready last", () => {
    const acceptance = names.indexOf("emdash-acceptance");
    expect(names.slice(acceptance, acceptance + 5)).toEqual(["emdash-acceptance", "emdash-fleet-register", "emdash-restore-drill", "emdash-alert-test", "emdash-go-live-ready"]);
    expect(names[names.length - 1]).toBe("emdash-go-live-ready");
  });

  test("routes and checkpoints", () => {
    const byName = (name: string): Phase => phases.find((phase) => phase.name === name) as Phase;
    expect(byName("emdash-fleet-register")).toEqual({ name: "emdash-fleet-register", skill: "admin-emdash-fleet", route: "register", checkpoint: false });
    expect(byName("emdash-restore-drill")).toEqual({ name: "emdash-restore-drill", skill: "admin-emdash-fleet", route: "restore-drill", checkpoint: false });
  });
});
