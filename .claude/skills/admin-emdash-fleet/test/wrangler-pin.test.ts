import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import type { ResolvedCloudflareAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { createFleetRunner } from "../scripts/libraries/fleet-runner";
import { replay } from "./helpers/fake-runner";
import { buildAppRootFixture, FIXTURE_BUCKET, FIXTURE_WORKSPACE, type AppRootFixture } from "./helpers/app-root-fixture";

// Criterion 1 boundary: createFleetRunner gates the real Wrangler calls behind
// assertWranglerVersion. A fake project root holds a shim binary that logs its
// argv, so the test observes which Wrangler argv ran, in which order.

const SCRIPTS = path.resolve(import.meta.dir, "..", "scripts");
const RECORDINGS = path.resolve(
  import.meta.dir,
  "..",
  "..",
  "dev-cf-workers-deploy",
  "data",
  "recordings",
  "wrangler-4.143.1",
  "emdash",
);

const ACCOUNT = { resolved_api_token: "token", resolved_account_id: "acct" } as unknown as ResolvedCloudflareAccount;

let root = "";
let log = "";

const project = (version: string | null): string => {
  const dir = mkdtempSync(path.join(tmpdir(), "fleet-pin-"));
  if (version !== null) {
    mkdirSync(path.join(dir, "node_modules", ".bin"), { recursive: true });
    writeFileSync(
      path.join(dir, "node_modules", ".bin", "wrangler"),
      `#!/bin/sh\nprintf '%s\\n' "$@" >> ${log}\n${version === "" ? "exit 1" : `echo "${version}"`}\n`,
    );
    chmodSync(path.join(dir, "node_modules", ".bin", "wrangler"), 0o755);
  }
  return dir;
};

const argvLog = (): string[][] =>
  readFileSync(log, "utf8")
    .trim()
    .split("\n")
    .filter((line) => line.length > 0)
    .map((line) => line.split(" "));

beforeEach(() => {
  log = path.join(mkdtempSync(path.join(tmpdir(), "fleet-pin-log-")), "argv.log");
  root = "";
});

afterEach(() => {
  if (root !== "") rmSync(root, { recursive: true, force: true });
});

const expectCode = async (call: Promise<unknown>, code: string): Promise<void> => {
  const error = await call.then(
    () => null,
    (caught: Error) => caught,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect((error as DeployHalt).code).toBe(code);
};

describe("criterion 1: the pin check precedes the first Wrangler call in each project root", () => {
  test("a root without a project-local wrangler halts WRANGLER_NOT_INSTALLED before any other call", async () => {
    root = project(null);
    const runner = createFleetRunner({ account: ACCOUNT, appRoot: root }, false);
    await expectCode(runner.text(["r2", "bucket", "list"], "test"), "WRANGLER_NOT_INSTALLED");
  });

  test("a mismatched version halts WRANGLER_VERSION_MISMATCH and only --version ran", async () => {
    root = project("9.9.9");
    const runner = createFleetRunner({ account: ACCOUNT, appRoot: root }, false);
    await expectCode(runner.text(["r2", "bucket", "info", "b", "--json"], "test"), "WRANGLER_VERSION_MISMATCH");
    expect(argvLog()).toEqual([["--version"]]);
  });

  test("a read-only call is checked the same way", async () => {
    root = project("9.9.9");
    const runner = createFleetRunner({ account: ACCOUNT, appRoot: root }, false);
    await expectCode(runner.json(["d1", "time-travel", "info", "db", "--json"], "test"), "WRANGLER_VERSION_MISMATCH");
    expect(argvLog()).toEqual([["--version"]]);
  });

  test("the check runs once per runner; a second root's runner checks again (the worktree case)", async () => {
    root = project("4.143.1");
    const worktree = project("9.9.9");
    const repoRunner = createFleetRunner({ account: ACCOUNT, appRoot: root }, false);
    const worktreeRunner = createFleetRunner({ account: ACCOUNT, appRoot: worktree }, false);
    try {
      // The repo runner's check passes; the real call then fails because the
      // shim is not wrangler — what matters is the argv order in the log.
      await repoRunner.text(["whoami"], "test").then(
        () => undefined,
        () => undefined,
      );
      await expectCode(worktreeRunner.text(["deploy"], "test"), "WRANGLER_VERSION_MISMATCH");
      const argv = argvLog();
      expect(argv[0]).toEqual(["--version"]);
      expect(argv.filter((args) => args[0] === "--version")).toHaveLength(2);
      expect(argv.some((args) => args.join(" ") === "deploy")).toBe(false);
    } finally {
      rmSync(worktree, { recursive: true, force: true });
    }
  });
});

describe("wiring: every production runner goes through the fleet factory", () => {
  const productionFiles = (dir: string): string[] =>
    (readdirSync(dir, { recursive: true }) as string[])
      .map((entry) => path.join(dir, entry))
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));

  test("only fleet-runner.ts builds a bare wrangler runner", () => {
    const offenders = productionFiles(SCRIPTS)
      .filter((file) => !file.endsWith("libraries/fleet-runner.ts"))
      .filter((file) => readFileSync(file, "utf8").includes("createWranglerRunner("));
    expect(offenders).toEqual([]);
  });
});

describe("criterion 2 deliberate break: an unrecorded argv fails recording-missing", () => {
  test("a production-shaped argv with no case throws before any world state is touched", () => {
    expect(() => replay(["d1", "create", "db", "--extra-flag"])).toThrow(/recording-missing/);
  });
});

// Criterion 1/2 script boundary: the six fleet scripts that resolve their
// own site run on a subfolder fixture site, with recording wrangler shims in
// both the repo root and the app root logging the cwd of every invocation.
// The live site and the Cloudflare REST/GraphQL calls are faked by the
// --preload fetch shim; wrangler answers come from the recorded 4.143.1
// world through store-wrangler. On main every script hands the repo root to
// the factory, so the root shim logs cwd lines and these cases are red.

const SHIM = path.resolve(import.meta.dir, "helpers", "cf-fetch-shim.ts");

const fixtureEnv = (fixture: AppRootFixture, extra: Record<string, string> = {}): Record<string, string> => ({
  PATH: process.env.PATH ?? "",
  ...fixture.env,
  ...extra,
});

const spawnScript = async (
  fixture: AppRootFixture,
  scriptName: string,
  args: string[],
  extraEnv: Record<string, string> = {},
): Promise<{ stdout: string; stderr: string; code: number }> => {
  const proc = Bun.spawn({
    cmd: ["bun", "--preload", SHIM, path.join(SCRIPTS, scriptName), ...args],
    cwd: fixture.repoRoot,
    env: fixtureEnv(fixture, extraEnv),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { stdout, stderr, code };
};

const logEntries = (fixture: AppRootFixture): Array<{ cwd: string; argv: string }> => {
  try {
    return readFileSync(fixture.logPath, "utf8")
      .trim()
      .split("\n")
      .filter((line) => line.length > 0)
      .map((line) => {
        const separator = line.indexOf("|");
        return { cwd: line.slice(0, separator), argv: line.slice(separator + 1) };
      });
  } catch {
    return [];
  }
};

const expectOnlyAppRootInvocations = (fixture: AppRootFixture): void => {
  const entries = logEntries(fixture);
  expect(entries.length, `expected wrangler invocations in the shim log at ${fixture.logPath}`).toBeGreaterThanOrEqual(2);
  expect(entries[0].argv).toBe("--version");
  expect(entries.every((entry) => entry.cwd === fixture.websiteRoot)).toBe(true);
  expect(entries.some((entry) => entry.cwd === fixture.repoRoot)).toBe(false);
};

// run-alert-test legitimately parks in its 60-minute delivery poll once the
// alert is written; the wrangler cwd observations exist by then, so the test
// waits for the first post---version line with a hard deadline and kills the
// child instead of paying the poll budget.
const spawnAlertTestKilled = async (fixture: AppRootFixture): Promise<void> => {
  const proc = Bun.spawn({
    cmd: ["bun", "--preload", SHIM, path.join(SCRIPTS, "run-alert-test.ts"), "--workspace", FIXTURE_WORKSPACE],
    cwd: fixture.repoRoot,
    env: fixtureEnv(fixture),
    stdout: "pipe",
    stderr: "pipe",
  });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (logEntries(fixture).length >= 2) break;
    await Bun.sleep(200);
  }
  proc.kill();
  await proc.exited;
};

describe("criterion 1: every fleet script runs wrangler in the site app root", () => {
  test("health-site", async () => {
    const fixture = buildAppRootFixture();
    // EMDASH_TOKEN in the spawn env lets main reach wrangler instead of halting in
    // resolveSecret, so the case observes the root defect rather than the token halt.
    await spawnScript(fixture, "health-site.ts", ["--workspace", FIXTURE_WORKSPACE], { EMDASH_TOKEN: "ar-emdash-token" });
    expectOnlyAppRootInvocations(fixture);
  });

  test("write-heartbeat", async () => {
    const fixture = buildAppRootFixture();
    const resultsFile = path.join(fixture.repoRoot, "results.json");
    writeFileSync(resultsFile, JSON.stringify({ run_id: "20261002T030000Z", started_at: "2026-10-02T03:00:00Z", finished_at: "2026-10-02T03:05:00Z", sites: [] }));
    await spawnScript(fixture, "write-heartbeat.ts", ["--workspace", FIXTURE_WORKSPACE, "--results", resultsFile]);
    expectOnlyAppRootInvocations(fixture);
  });

  test("write-health-heartbeat", async () => {
    const fixture = buildAppRootFixture();
    const resultsFile = path.join(fixture.repoRoot, "results.json");
    writeFileSync(resultsFile, JSON.stringify({ run_id: "20261002T030000Z", started_at: "2026-10-02T03:00:00Z", finished_at: "2026-10-02T03:05:00Z", sites: [] }));
    await spawnScript(fixture, "write-health-heartbeat.ts", ["--workspace", FIXTURE_WORKSPACE, "--results", resultsFile]);
    expectOnlyAppRootInvocations(fixture);
  });

  test("run-setup", async () => {
    const fixture = buildAppRootFixture();
    await spawnScript(fixture, "run-setup.ts", ["--workspace", FIXTURE_WORKSPACE]);
    expectOnlyAppRootInvocations(fixture);
  });

  test("run-watch-install", async () => {
    const fixture = buildAppRootFixture();
    await spawnScript(fixture, "run-watch-install.ts", ["--workspace", FIXTURE_WORKSPACE]);
    expectOnlyAppRootInvocations(fixture);
  });

  test("run-alert-test", async () => {
    const fixture = buildAppRootFixture();
    await spawnAlertTestKilled(fixture);
    expectOnlyAppRootInvocations(fixture);
  });
});

describe("criterion 2: health-site reads EMDASH_TOKEN from the app root .env", () => {
  test("a token only in <repo>/website/.env is read, and the health record never carries it", async () => {
    const token = "ar-secret-token-c2";
    const fixture = buildAppRootFixture({ emdashToken: token });
    await spawnScript(fixture, "health-site.ts", ["--workspace", FIXTURE_WORKSPACE], { FLEET_SHIM_TOKEN: token });
    const recordPath = path.join(fixture.storeDir, FIXTURE_BUCKET, `_runner/health/${FIXTURE_WORKSPACE}.json`);
    const record = JSON.parse(readFileSync(recordPath, "utf8")) as { checks: Array<{ id: string; observed: string }> };
    const overdue = record.checks.find((check) => check.id === "overdue-publications");
    expect(overdue, "the health record must hold an overdue-publications check").toBeDefined();
    expect(overdue?.observed ?? "").toContain("<redacted>");
    expect(JSON.stringify(record)).not.toContain(token);
  });

  test("a missing token halts MISSING_ENV naming the variable and the .env file path", async () => {
    const fixture = buildAppRootFixture({ emdashToken: null });
    const { stderr, code } = await spawnScript(fixture, "health-site.ts", ["--workspace", FIXTURE_WORKSPACE]);
    expect(code).not.toBe(0);
    expect(stderr).toContain("MISSING_ENV");
    expect(stderr).toContain("EMDASH_TOKEN");
    expect(stderr).toContain(path.join(fixture.websiteRoot, ".env"));
  });
});

describe("criterion 5: answers are the recorded bytes and mutation stays in the test", () => {
  test("a replayed answer is byte-identical to the recording", () => {
    const args = ["r2", "bucket", "info", "fleet-backups", "--json"];
    const recorded = readFileSync(path.join(RECORDINGS, "p3-r2-bucket-info", "stdout.txt"), "utf8");
    expect(replay(args).stdout).toBe(recorded);
    expect(replay(args).stderr).toBe(readFileSync(path.join(RECORDINGS, "p3-r2-bucket-info", "stderr.txt"), "utf8"));
  });

  test("mutating a returned result changes nothing on the next replay", () => {
    const args = ["d1", "create", "db"];
    const first = replay(args);
    first.stdout = "corrupted";
    first.exit_code = 1;
    const second = replay(args);
    expect(second.exit_code).toBe(0);
    expect(second.stdout).toBe(readFileSync(path.join(RECORDINGS, "p3-d1-create", "stdout.txt"), "utf8"));
  });
});
