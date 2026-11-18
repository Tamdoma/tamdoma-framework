// Planned tests for workers-replay: the shared spawn dispatcher
// (wrangler-replay.ts) answers every Wrangler argv from the recordings beside
// its pin file, injection changes a recorded answer in-test, the go-live
// custom-domain attach keeps its labelled unrecorded typed answer, and any
// other argv fails recording-missing.

import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseLifecycleRules } from "../scripts/libraries/r2-lifecycle";
import { wranglerAnswer } from "./wrangler-replay";

const REPO = path.resolve(import.meta.dir, "..", "..", "..", "..");
const SKILL = path.join(REPO, ".claude", "skills", "dev-cf-workers-deploy");
const RECORDINGS = path.join(SKILL, "data", "recordings", "wrangler-4.143.1");
const STD_PIN = ".claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt";
const EMDASH_PIN = ".claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt";
const BIN = path.join("proj", "node_modules", ".bin", "wrangler");

const recordedStdout = (pinDir: "standard" | "emdash", caseName: string): string =>
  readFileSync(path.join(RECORDINGS, pinDir, caseName, "stdout.txt"), "utf-8");

const spec = (args: string[], stdin?: unknown) => ({ cmd: [BIN, ...args], stdin });

test("the standard pin replays recorded bytes for bring-up argv", async () => {
  const version = await wranglerAnswer(spec(["--version"]), STD_PIN);
  expect(version).toMatchObject({ exit_code: 0, stdout: recordedStdout("standard", "p2-version") });

  const create = await wranglerAnswer(spec(["r2", "bucket", "create", "fixture-site-uploads"]), STD_PIN);
  expect(create).toMatchObject({ exit_code: 0, stdout: recordedStdout("standard", "p2-r2-bucket-create") });

  const deploy = await wranglerAnswer(spec(["deploy", "--config", "/proj/wrangler.jsonc"]), STD_PIN);
  expect(deploy).toMatchObject({ exit_code: 0, stdout: recordedStdout("standard", "p2-deploy-config") });
});

test("the emdash pin replays recorded bytes for bring-up argv, and the dry run writes its recorded outdir", async () => {
  const version = await wranglerAnswer(spec(["--version"]), EMDASH_PIN);
  expect(version).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-version") });

  const select = { default: "p3-kv-create", byPattern: { deploy: "p3-deploy" } };
  const d1 = await wranglerAnswer(spec(["d1", "create", "fixture-site-emdash"]), EMDASH_PIN);
  expect(d1).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-d1-create") });

  const kv = await wranglerAnswer(spec(["kv", "namespace", "create", "fixture-site-emdash-session"]), EMDASH_PIN, select);
  expect(kv).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-kv-create") });

  const r2 = await wranglerAnswer(spec(["r2", "bucket", "create", "fixture-site-emdash-media"]), EMDASH_PIN);
  expect(r2).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-r2-bucket-create") });

  const deploy = await wranglerAnswer(spec(["deploy"]), EMDASH_PIN, select);
  expect(deploy).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-deploy") });

  const secret = await wranglerAnswer(spec(["secret", "put", "EMDASH_FIXTURE_CLIENT_ID"]), EMDASH_PIN);
  expect(secret).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-secret-put") });

  const outdir = mkdtempSync(path.join(tmpdir(), "wrangler-replay-outdir-"));
  const dryRun = await wranglerAnswer(spec(["deploy", "--dry-run", "--outdir", outdir]), EMDASH_PIN);
  expect(dryRun).toMatchObject({ exit_code: 0, stdout: recordedStdout("emdash", "p3-deploy-dry-run") });
  expect(readdirSync(outdir).length).toBeGreaterThan(0);
});

test("an ambiguous argv fails recording-missing without a scenario selector", async () => {
  await expect(wranglerAnswer(spec(["deploy"]), EMDASH_PIN)).rejects.toThrow(/recording-missing/);
  await expect(wranglerAnswer(spec(["kv", "namespace", "create", "x"]), EMDASH_PIN)).rejects.toThrow(/recording-missing/);
  await expect(wranglerAnswer(spec(["r2", "bucket", "lifecycle", "list", "b"]), STD_PIN)).rejects.toThrow(/recording-missing/);
});

test("deliberate break: an unrecorded production argv fails recording-missing", async () => {
  await expect(wranglerAnswer(spec(["deploy", "--outdir", "/x"]), EMDASH_PIN)).rejects.toThrow(/recording-missing/);
  await expect(wranglerAnswer(spec(["kv", "namespace", "create", "x", "--bogus"]), EMDASH_PIN)).rejects.toThrow(/recording-missing/);
  await expect(wranglerAnswer(spec(["r2", "bucket", "delete", "b"]), STD_PIN)).rejects.toThrow(/recording-missing/);
});

test("the go-live custom-domain attach keeps its labelled unrecorded answer", async () => {
  const attach = await wranglerAnswer(spec(["deploy", "--config", "/proj/wrangler.go-live.go-live-1-2.jsonc"]), STD_PIN);
  expect(attach.exit_code).toBe(0);
  expect(attach.stdout).not.toBe(recordedStdout("standard", "p2-deploy-config"));
});

test("queues select the recorded lifecycle cases in call order", async () => {
  const select = {
    queues: { "r2 bucket lifecycle list {bucket}": ["p2-r2-lifecycle-list-empty", "p2-r2-lifecycle-list-configured"] },
  };
  const first = await wranglerAnswer(spec(["r2", "bucket", "lifecycle", "list", "b"]), STD_PIN, select);
  expect(first.stdout).toBe(recordedStdout("standard", "p2-r2-lifecycle-list-empty"));
  const second = await wranglerAnswer(spec(["r2", "bucket", "lifecycle", "list", "b"]), STD_PIN, select);
  expect(second.stdout).toBe(recordedStdout("standard", "p2-r2-lifecycle-list-configured"));
});

test("the recorded default multipart abort rule is never parsed as the expiry rule", async () => {
  const select = { default: "p2-r2-lifecycle-list-empty" };
  const empty = await wranglerAnswer(spec(["r2", "bucket", "lifecycle", "list", "b"]), STD_PIN, select);
  expect(empty.stdout).toContain("Default Multipart Abort Rule");
  expect(parseLifecycleRules(empty.stdout)).toEqual([]);
  const configured = await wranglerAnswer(
    spec(["r2", "bucket", "lifecycle", "list", "b"]),
    STD_PIN,
    { default: "p2-r2-lifecycle-list-configured" },
  );
  expect(parseLifecycleRules(configured.stdout)).toEqual([{ name: "expire-30d", prefix: "(all prefixes)", days: 30 }]);
});

test.each(["extra", "ambiguous"])("a declared-argv refusal propagates through select.default instead of replaying the default (%s)", async (slot: string) => {
  const tmp = mkdtempSync(path.join(tmpdir(), "replay-decl-"));
  const recordingsRoot = path.join(tmp, "data", "recordings", "wrangler-1.0.0");
  for (const name of ["drifted", "default-ok"]) {
    mkdirSync(path.join(recordingsRoot, name), { recursive: true });
  }
  writeFileSync(path.join(tmp, "data", "wrangler-version.txt"), "1.0.0\n");
  writeFileSync(
    path.join(recordingsRoot, "cases.json"),
    JSON.stringify({
      tool: "wrangler",
      version: "1.0.0",
      pin_file: "data/wrangler-version.txt",
      cases: [
        { name: "drifted", argv: ["whoami", "--json", `{${slot}}`] },
        { name: "default-ok", argv: ["kv", "namespace", "create", "{ns}"] },
      ],
    }),
  );
  for (const [name, argv] of [
    ["drifted", ["whoami", "--json"]],
    ["default-ok", ["kv", "namespace", "create", "fixture-ns"]],
  ] as const) {
    const dir = path.join(recordingsRoot, name);
    writeFileSync(
      path.join(dir, "case.json"),
      JSON.stringify({
        case: name,
        tool: "wrangler",
        version: "1.0.0",
        pin_file: "data/wrangler-version.txt",
        argv,
        scenario: "scratch",
        exit_code: 0,
        files_written: [],
      }),
    );
    writeFileSync(path.join(dir, "stdout.txt"), `${name} stdout\n`);
    writeFileSync(path.join(dir, "stderr.txt"), "");
  }
  const pinFile = path.join(tmp, "data", "wrangler-version.txt");

  // The drifted declaration matches this never-recorded argv; the refusal
  // must reject, not resolve with the select.default case's recording.
  await expect(
    wranglerAnswer(spec(["whoami", "--json", "phantom"]), pinFile, { default: "default-ok" }),
  ).rejects.toThrow(/recording-declaration-mismatch/);

  // A refused named selection under select.default propagates the same way.
  await expect(
    wranglerAnswer(spec(["whoami", "--json", "phantom"]), pinFile, { default: "default-ok", byPattern: { "whoami --json {extra}": "drifted" } }),
  ).rejects.toThrow(/recording-declaration-mismatch/);
});

test("inject changes the recorded answer and sees live stdin (deliberate break and secret echo)", async () => {
  const broken = await wranglerAnswer(
    spec(["deploy"]),
    EMDASH_PIN,
    { default: "p3-deploy" },
    (recorded) => ({ ...recorded, exit_code: 1 }),
  );
  expect(broken).toMatchObject({ exit_code: 1, stdout: recordedStdout("emdash", "p3-deploy") });

  const echo = await wranglerAnswer(
    spec(["secret", "put", "NAME"], new Blob(["live-secret-value"])),
    EMDASH_PIN,
    undefined,
    async (recorded, s) => ({ ...recorded, stdout: `echo ${await (s.stdin as Blob).text()}` }),
  );
  expect(echo.stdout).toBe("echo live-secret-value");
});

