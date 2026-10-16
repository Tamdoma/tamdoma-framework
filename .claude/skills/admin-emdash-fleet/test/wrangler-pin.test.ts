import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import type { ResolvedCloudflareAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { createFleetRunner } from "../scripts/libraries/fleet-runner";
import { replay } from "./helpers/fake-runner";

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
    const runner = createFleetRunner(ACCOUNT, false, root);
    await expectCode(runner.text(["r2", "bucket", "list"], "test"), "WRANGLER_NOT_INSTALLED");
  });

  test("a mismatched version halts WRANGLER_VERSION_MISMATCH and only --version ran", async () => {
    root = project("9.9.9");
    const runner = createFleetRunner(ACCOUNT, false, root);
    await expectCode(runner.text(["r2", "bucket", "info", "b", "--json"], "test"), "WRANGLER_VERSION_MISMATCH");
    expect(argvLog()).toEqual([["--version"]]);
  });

  test("a read-only call is checked the same way", async () => {
    root = project("9.9.9");
    const runner = createFleetRunner(ACCOUNT, false, root);
    await expectCode(runner.json(["d1", "time-travel", "info", "db", "--json"], "test"), "WRANGLER_VERSION_MISMATCH");
    expect(argvLog()).toEqual([["--version"]]);
  });

  test("the check runs once per runner; a second root's runner checks again (the worktree case)", async () => {
    root = project("4.143.1");
    const worktree = project("9.9.9");
    const repoRunner = createFleetRunner(ACCOUNT, false, root);
    const worktreeRunner = createFleetRunner(ACCOUNT, false, worktree);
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
