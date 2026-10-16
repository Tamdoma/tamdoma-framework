import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { writeHeartbeat } from "../scripts/libraries/backup-store";
import type { BackupRunRecord, Fleet, FleetHeartbeat, SiteResult } from "../scripts/libraries/contracts";
import { dump, load } from "js-yaml";
import { bunSpawn, childEnv, runBackup, type RunBackupDeps, type Spawn } from "../scripts/run-backup";
import { toHeartbeat, type HeartbeatInput } from "../scripts/write-heartbeat";
import { fakeRunner, replay } from "./helpers/fake-runner";

const fleet = (...sites: Array<[string, string]>): Fleet => ({ _schema_version: "1.0.0", sites: sites.map(([repo_root, workspace]) => ({ repo_root, workspace })) });

const result = (worker: string, status: SiteResult["status"], account_label = "ACME"): SiteResult => ({
  worker,
  status,
  alert_inbox: `${worker}@example.com`,
  account_label,
  run_id: "20261002T030000Z",
});

type Call = { cmd: string[]; cwd: string };

type FakeSpawn = { spawn: Spawn; calls: Call[]; heartbeats: Array<{ cwd: string; input: HeartbeatInput }> };

// `children` maps a workspace to the child's exit code and stdout.
const fakeSpawn = (children: Record<string, { code: number; stdout: string }>): FakeSpawn => {
  const calls: Call[] = [];
  const heartbeats: FakeSpawn["heartbeats"] = [];
  const spawn: Spawn = async (cmd, cwd) => {
    calls.push({ cmd, cwd });
    if (cmd[1].endsWith("write-heartbeat.ts")) {
      heartbeats.push({ cwd, input: JSON.parse(readFileSync(cmd[cmd.indexOf("--results") + 1], "utf8")) });
      return { code: 0, stdout: "heartbeat ok\n" };
    }
    return children[cmd[cmd.indexOf("--workspace") + 1]];
  };
  return { spawn, calls, heartbeats };
};

const line = (value: SiteResult): { code: number; stdout: string } => ({ code: value.status === "ok" ? 0 : 1, stdout: `noise line\n${JSON.stringify(value)}\n` });

let tmpRoot: string;
beforeEach(() => {
  tmpRoot = mkdtempSync(path.join(tmpdir(), "run-backup-test-"));
});
afterEach(() => rmSync(tmpRoot, { recursive: true, force: true }));

const deps = (spawn: Spawn): RunBackupDeps => ({ spawn, now: () => new Date("2026-10-02T03:00:00Z"), tmpRoot });

describe("runBackup", () => {
  test("a failing second site leaves the first result persisted, heartbeat lists both, exit is non-zero (criterion 5)", async () => {
    const fake = fakeSpawn({ "ws-a": line(result("site-a", "ok")), "ws-b": line(result("site-b", "failed")) });
    const code = await runBackup(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn));
    expect(code).toBe(1);
    expect(fake.calls[0]).toEqual({ cmd: ["bun", expect.stringMatching(/scripts\/backup-site\.ts$/), "--workspace", "ws-a"], cwd: "/repo/a" });
    expect(fake.heartbeats).toHaveLength(1);
    expect(fake.heartbeats[0].cwd).toBe("/repo/a");
    expect(fake.heartbeats[0].input.sites).toEqual([result("site-a", "ok"), result("site-b", "failed")]);
  });

  test("a failing first site does not stop the next one", async () => {
    const fake = fakeSpawn({ "ws-a": line(result("site-a", "failed")), "ws-b": line(result("site-b", "ok")) });
    expect(await runBackup(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn))).toBe(1);
    expect(fake.calls.filter(({ cmd }) => cmd[1].endsWith("backup-site.ts")).map(({ cwd }) => cwd)).toEqual(["/repo/a", "/repo/b"]);
    expect(fake.heartbeats[0].input.sites.map(({ status }) => status)).toEqual(["failed", "ok"]);
  });

  test("all sites ok exits zero", async () => {
    const fake = fakeSpawn({ "ws-a": line(result("site-a", "ok")), "ws-b": line(result("site-b", "ok")) });
    expect(await runBackup(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn))).toBe(0);
  });

  test("groups by account and writes each heartbeat from the first site of that account", async () => {
    const fake = fakeSpawn({
      "ws-a": line(result("site-a", "ok", "ACME")),
      "ws-b": line(result("site-b", "ok", "OTHER")),
      "ws-c": line(result("site-c", "ok", "ACME")),
    });
    await runBackup(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"], ["/repo/c", "ws-c"]), deps(fake.spawn));
    expect(fake.heartbeats.map(({ cwd, input }) => [cwd, input.sites.map(({ worker }) => worker)])).toEqual([
      ["/repo/a", ["site-a", "site-c"]],
      ["/repo/b", ["site-b"]],
    ]);
    expect(fake.heartbeats[0].input.run_id).toBe("20261002T030000Z");
  });

  test("a child that dies without a result line counts as failed and the others still run", async () => {
    const fake = fakeSpawn({ "ws-a": { code: 3, stdout: "crashed\n" }, "ws-b": line(result("site-b", "ok")) });
    expect(await runBackup(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn))).toBe(1);
    expect(fake.heartbeats[0].input.sites).toEqual([result("site-b", "ok")]);
  });

  test("an ok result line with a non-zero exit code counts as failed", async () => {
    const fake = fakeSpawn({ "ws-a": { code: 1, stdout: `${JSON.stringify(result("site-a", "ok"))}\n` } });
    expect(await runBackup(fleet(["/repo/a", "ws-a"]), deps(fake.spawn))).toBe(1);
    expect(fake.heartbeats[0].input.sites[0].status).toBe("failed");
  });

  test("a failing heartbeat write exits non-zero", async () => {
    const spawn: Spawn = async (cmd) => (cmd[1].endsWith("write-heartbeat.ts") ? { code: 1, stdout: "" } : line(result("site-a", "ok")));
    expect(await runBackup(fleet(["/repo/a", "ws-a"]), deps(spawn))).toBe(1);
  });

  test("the results temp file is removed", async () => {
    const fake = fakeSpawn({ "ws-a": line(result("site-a", "ok")) });
    await runBackup(fleet(["/repo/a", "ws-a"]), deps(fake.spawn));
    expect(readdirSync(tmpRoot)).toEqual([]);
  });
});

describe("heartbeat", () => {
  test("writes _runner/backup-heartbeat.json valid against the schema with the account's results only", async () => {
    const objects = new Map<string, Buffer>();
    const runner = fakeRunner({
      respond: (args) => {
        const file = args[args.indexOf("--file") + 1];
        if (args[2] === "put") {
          objects.set(args[3], readFileSync(file));
          return replay(args);
        }
        const object = objects.get(args[3]);
        if (object === undefined) return replay(args, { case: "p3-r2-object-get-absent" });
        return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": object.toString() } });
      },
    });
    const input: HeartbeatInput = { run_id: "20261002T030000Z", started_at: "2026-10-02T03:00:00Z", finished_at: "2026-10-02T03:05:00Z", sites: [result("site-a", "ok"), result("site-b", "failed")] };
    await writeHeartbeat(runner, "fleet-backups", toHeartbeat(input));
    expect(JSON.parse(objects.get("fleet-backups/_runner/backup-heartbeat.json")?.toString() ?? "")).toEqual({
      run_id: "20261002T030000Z",
      kind: "backup",
      started_at: "2026-10-02T03:00:00Z",
      finished_at: "2026-10-02T03:05:00Z",
      sites: [
        { worker: "site-a", status: "ok", alert_inbox: "site-a@example.com" },
        { worker: "site-b", status: "failed", alert_inbox: "site-b@example.com" },
      ],
    });
  });
});

const SYNTHETIC_NAME = "U11_SYNTHETIC_CLIENT_TOKEN";

describe("child credentials (F3)", () => {
  test("the child sees the client's .env value, not the parent's value for the same name", async () => {
    writeFileSync(path.join(tmpRoot, ".env"), `${SYNTHETIC_NAME}=client-value\n`);
    process.env[SYNTHETIC_NAME] = "parent-value";
    try {
      const { code, stdout } = await bunSpawn(["bun", "-e", `console.log(process.env.${SYNTHETIC_NAME} === "client-value")`], tmpRoot);
      expect({ code, sawClientValue: stdout.trim() }).toEqual({ code: 0, sawClientValue: "true" });
    } finally {
      delete process.env[SYNTHETIC_NAME];
    }
  });

  test("childEnv keeps only ordinary execution variables that are set", () => {
    const parent = {
      PATH: "/bin",
      HOME: "/home/u",
      USER: "u",
      LOGNAME: "u",
      SHELL: "/bin/sh",
      LANG: "C",
      LC_ALL: "C",
      TMPDIR: "/tmp",
      TZ: "UTC",
      XDG_RUNTIME_DIR: "/run/user/1",
      BUN_INSTALL: "/bun",
      TERM: "dumb",
      CLOUDFLARE_API_TOKEN: "x",
      TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN: "x",
      TAMDOMA_BACKUP_BUCKET: "x",
      [SYNTHETIC_NAME]: "x",
      UNSET_ORDINARY: undefined,
    };
    expect(Object.keys(childEnv(parent)).sort()).toEqual(["BUN_INSTALL", "HOME", "LANG", "LC_ALL", "LOGNAME", "PATH", "SHELL", "TERM", "TMPDIR", "TZ", "USER", "XDG_RUNTIME_DIR"]);
    expect(childEnv({ PATH: "/bin", TZ: undefined })).toEqual({ PATH: "/bin" });
  });
});

describe("missing checkout (F4)", () => {
  test("a repo_root that no longer exists fails that site, names it on stderr, and the next site still runs and gets its heartbeat", async () => {
    const missing = path.join(tmpRoot, "moved-away");
    const fake = fakeSpawn({ "ws-b": line(result("site-b", "ok")) });
    const spawn: Spawn = (cmd, cwd) => (cwd === missing ? bunSpawn(cmd, cwd) : fake.spawn(cmd, cwd));
    const stderr = spyOn(console, "error").mockImplementation(() => undefined);
    try {
      expect(await runBackup(fleet([missing, "ws-a"], ["/repo/b", "ws-b"]), deps(spawn))).toBe(1);
      expect(stderr.mock.calls.flat().join("\n")).toContain(`ws-a: repo_root ${missing} does not exist`);
    } finally {
      stderr.mockRestore();
    }
    expect(fake.calls.filter(({ cmd }) => cmd[1].endsWith("backup-site.ts")).map(({ cwd }) => cwd)).toEqual(["/repo/b"]);
    expect(fake.heartbeats.map(({ cwd, input }) => [cwd, input.sites.map(({ worker }) => worker)])).toEqual([["/repo/b", ["site-b"]]]);
  });
});

// A previously registered project whose valid deploy config now says `static`, with an emdash block that still names the alert inbox.
const ENV_NAMES = { account: "U11_SYNTHETIC_ACCOUNT_ID", token: "U11_SYNTHETIC_API_TOKEN", bucket: "U11_SYNTHETIC_BACKUP_BUCKET" };
const WORKSPACE = "static-site";
const BACKUP_SITE = path.join(import.meta.dir, "..", "scripts", "backup-site.ts");

const staticClientRepo = (repoRoot: string, storeDir: string): void => {
  const write = (file: string, content: string): void => {
    mkdirSync(path.dirname(path.join(repoRoot, file)), { recursive: true });
    writeFileSync(path.join(repoRoot, file), content);
  };
  write(
    ".spec/shared/infrastructure/deploy-accounts.yaml",
    dump({
      _schema_version: "1.0.0",
      accounts: [
        {
          label: "u11-account",
          cf_account_id_env: ENV_NAMES.account,
          cf_api_token_env: ENV_NAMES.token,
          github_owner: "Tamdoma",
          github_provider_account_id: "1",
          workers_dev_subdomain: "u11",
          emdash: { email_sender_domain_env: "U11_SYNTHETIC_SENDER", backup_bucket_env: ENV_NAMES.bucket },
        },
      ],
    }),
  );
  write(
    `.spec/workspaces/${WORKSPACE}/infrastructure/deploy.yaml`,
    dump({
      _schema_version: "4.0.0",
      account_label: "u11-account",
      repo: { owner: "tamdoma", name: "static-site", id: "1" },
      worker: {
        name: "static-site",
        production_branch: "main",
        compatibility_date: "2026-06-11",
        build_command: "bun run build",
        output_dir: "./dist",
        repo_subdirectory: "/",
        artifact_authority: { mode: "canonical_build_closure" },
        workers_dev_url: "https://static-site.u11.workers.dev/",
        zone_id: "zone-1",
        custom_domains: ["example.test"],
        canonical_host: "example.test",
        workers_dev_post_go_live: "keep_enabled",
        runtime: "static",
        emdash: {
          d1_database_name: "static-site-db",
          media_bucket_name: "static-site-media",
          session_kv_title: "static-site-sessions",
          placement: { mode: "smart" },
          site_url: "https://example.test",
          bun_version: "1.3.0",
          alert_inbox: "ops@example.test",
        },
      },
      builds: {},
      go_live: { durability_model: "config_declared" },
    }),
  );
  write(".env", `${ENV_NAMES.account}=synthetic-account\n${ENV_NAMES.token}=synthetic-token\n${ENV_NAMES.bucket}=u11-backups\n`);
  // Local stand-in for the project-local wrangler: `--version` answers the
  // EmDash pin so the child passes the fleet pin check, then
  // `r2 object put|get <bucket>/<key> --file <f> --remote` against a directory.
  write(
    "node_modules/.bin/wrangler",
    `#!/bin/sh\n[ "$1" = "--version" ] && { echo "4.143.1"; exit 0; }\nstore="${storeDir}"\ncase "$3" in\n  put) mkdir -p "$store/$(dirname "$4")" && cp "$6" "$store/$4" ;;\n  get) [ -f "$store/$4" ] || { echo "The specified key does not exist" >&2; exit 1; }; cp "$store/$4" "$6" ;;\nesac\n`,
  );
  chmodSync(path.join(repoRoot, "node_modules/.bin/wrangler"), 0o755);
};

const storedJson = <T>(storeDir: string, key: string): T => JSON.parse(readFileSync(path.join(storeDir, "u11-backups", key), "utf8"));

// A schema-valid static profile has no worker.emdash block.
const dropEmdashBlock = (repoRoot: string): void => {
  const file = path.join(repoRoot, ".spec", "workspaces", WORKSPACE, "infrastructure", "deploy.yaml");
  const config = load(readFileSync(file, "utf8")) as { worker: Record<string, unknown> };
  delete config.worker.emdash;
  writeFileSync(file, dump(config));
};

const priorRunRecord: BackupRunRecord = {
  _schema_version: "1.0.0",
  run_id: "20261001T030000Z",
  worker: "static-site",
  status: "ok",
  started_at: "2026-10-01T03:00:00.000Z",
  finished_at: "2026-10-01T03:05:00.000Z",
  manifest_key: "sites/static-site/20261001T030000Z/manifest.json",
  alert_inbox: "prior-ops@example.test",
  error: null,
};

const storePriorRunRecord = (storeDir: string): void => {
  const file = path.join(storeDir, "u11-backups", "_runner/backup/static-site.json");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(priorRunRecord)}\n`);
};

const runBackupSiteCli = async (repoRoot: string): Promise<{ stdout: string; stderr: string; code: number }> => {
  const proc = Bun.spawn({
    cmd: ["bun", BACKUP_SITE, "--workspace", WORKSPACE],
    cwd: repoRoot,
    env: { PATH: process.env.PATH, [ENV_NAMES.account]: "synthetic-account", [ENV_NAMES.token]: "synthetic-token", [ENV_NAMES.bucket]: "u11-backups" },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { stdout, stderr, code };
};

describe("static rollback refusal (F5)", () => {
  let repoRoot: string;
  let storeDir: string;
  beforeEach(() => {
    repoRoot = path.join(tmpRoot, "client");
    storeDir = path.join(tmpRoot, "store");
    mkdirSync(storeDir);
    staticClientRepo(repoRoot, storeDir);
  });

  test("the project-local Wrangler rejects an unrecorded production argv", async () => {
    const payload = path.join(tmpRoot, "payload.json");
    writeFileSync(payload, "{}");
    const proc = Bun.spawn({
      cmd: [path.join(repoRoot, "node_modules/.bin/wrangler"), "r2", "object", "put", "u11-backups/key", "--file", payload, "--remote", "--unrecorded-flag"],
      cwd: repoRoot,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stderr, code] = await Promise.all([new Response(proc.stderr).text(), proc.exited]);
    expect(code).not.toBe(0);
    expect(stderr).toContain("recording-missing");
    expect(existsSync(path.join(storeDir, "u11-backups/key"))).toBe(false);
  });

  test("the backup-site CLI exits non-zero, prints a failed SiteResult last, and writes the failed run record and one alert", async () => {
    const proc = Bun.spawn({
      cmd: ["bun", BACKUP_SITE, "--workspace", WORKSPACE],
      cwd: repoRoot,
      env: { PATH: process.env.PATH, [ENV_NAMES.account]: "synthetic-account", [ENV_NAMES.token]: "synthetic-token", [ENV_NAMES.bucket]: "u11-backups" },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, code] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
    const last: SiteResult = JSON.parse(stdout.trim().split("\n").at(-1) ?? "");
    expect(code).toBe(1);
    expect(last).toEqual({ worker: "static-site", status: "failed", alert_inbox: "ops@example.test", account_label: "u11-account", run_id: expect.stringMatching(/^\d{8}T\d{6}Z$/) });
    expect(storedJson(storeDir, "_runner/backup/static-site.json")).toMatchObject({ status: "failed", manifest_key: null, run_id: last.run_id, error: { code: "RUNTIME_NOT_EMDASH" } });
    const alerts = readdirSync(path.join(storeDir, "u11-backups", "_alerts"));
    expect(alerts).toEqual([`${last.run_id}-static-site.json`]);
    expect(storedJson(storeDir, `_alerts/${alerts[0]}`)).toMatchObject({ source: "backup", worker: "static-site", alert_inbox: "ops@example.test" });
  });

  test("runBackup through the real children lists the refused site as failed in its account heartbeat", async () => {
    expect(await runBackup(fleet([repoRoot, WORKSPACE]), deps(bunSpawn))).toBe(1);
    const heartbeat = storedJson<FleetHeartbeat>(storeDir, "_runner/backup-heartbeat.json");
    expect(heartbeat.sites).toEqual([{ worker: "static-site", status: "failed", alert_inbox: "ops@example.test" }]);
  });

  describe("without a worker.emdash block", () => {
    beforeEach(() => dropEmdashBlock(repoRoot));

    test("the inbox comes from the prior run record: failed run record keeps it, one alert goes to it, the heartbeat lists the site as failed", async () => {
      storePriorRunRecord(storeDir);
      const { stdout, code } = await runBackupSiteCli(repoRoot);
      const last: SiteResult = JSON.parse(stdout.trim().split("\n").at(-1) ?? "");
      expect(code).toBe(1);
      expect(last).toEqual({ worker: "static-site", status: "failed", alert_inbox: "prior-ops@example.test", account_label: "u11-account", run_id: expect.stringMatching(/^\d{8}T\d{6}Z$/) });
      expect(storedJson(storeDir, "_runner/backup/static-site.json")).toMatchObject({ status: "failed", manifest_key: null, run_id: last.run_id, alert_inbox: "prior-ops@example.test", error: { code: "RUNTIME_NOT_EMDASH" } });
      const alerts = readdirSync(path.join(storeDir, "u11-backups", "_alerts"));
      expect(alerts).toEqual([`${last.run_id}-static-site.json`]);
      expect(storedJson(storeDir, `_alerts/${alerts[0]}`)).toMatchObject({ source: "backup", worker: "static-site", alert_inbox: "prior-ops@example.test" });

      rmSync(path.join(storeDir, "u11-backups", "_alerts"), { recursive: true });
      expect(await runBackup(fleet([repoRoot, WORKSPACE]), deps(bunSpawn))).toBe(1);
      const heartbeat = storedJson<FleetHeartbeat>(storeDir, "_runner/backup-heartbeat.json");
      expect(heartbeat.sites).toEqual([{ worker: "static-site", status: "failed", alert_inbox: "prior-ops@example.test" }]);
    });

    test("with no prior run record the original refusal propagates: non-zero exit, no result line, no run record, no alert", async () => {
      const { stdout, stderr, code } = await runBackupSiteCli(repoRoot);
      expect(code).not.toBe(0);
      expect(stdout).toBe("");
      expect(stderr).toContain("RUNTIME_NOT_EMDASH");
      expect(existsSync(path.join(storeDir, "u11-backups"))).toBe(false);
    });
  });
});
