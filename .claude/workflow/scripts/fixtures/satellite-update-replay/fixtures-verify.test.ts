import { describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "fs";
import { join, resolve, sep } from "path";
import { tmpdir } from "os";
import Ajv2020 from "ajv/dist/2020";

// Verifies the satellite-update-replay fixtures: C1 the recorded producer
// proposal the drip replay consumes, C3 the wrangler-kill-shim behavior.
// The canned-llm-output envelopes and prompt templates are retired; their
// absence is the regression guard.

const WORKTREE = resolve(import.meta.dir, "..", "..", "..", "..", "..");
const FIXTURE_DIR = import.meta.dir;
const CANNED_DIR = join(FIXTURE_DIR, "canned-llm-output");
const SHIM = join(FIXTURE_DIR, "wrangler-kill-shim");
const PROPOSAL = join(FIXTURE_DIR, "proposals", "cycle-1", "drip-proposal.json");
const PROPOSAL_SCHEMA = join(
  WORKTREE,
  ".claude",
  "skills",
  "write-satellite-publish-cadence",
  "data",
  "drip-proposal.schema.json"
);

describe("C1 recorded producer proposal", () => {
  test("canned-llm-output is retired from the replay fixtures", () => {
    expect(existsSync(CANNED_DIR)).toBe(false);
  });

  test("drip-proposal.json exists and validates against data/drip-proposal.schema.json", () => {
    expect(existsSync(PROPOSAL)).toBe(true);
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    const validate = ajv.compile(JSON.parse(readFileSync(PROPOSAL_SCHEMA, "utf8")) as object);
    const proposal = JSON.parse(readFileSync(PROPOSAL, "utf8")) as { readonly network_id: string; readonly sites: readonly { site_id: string }[] };
    expect(validate(proposal), ajv.errorsText(validate.errors)).toBe(true);
    expect(proposal.network_id).toBe("fixture-drip-2026-q2");
    expect(proposal.sites.length).toBeGreaterThan(0);
  });
});

describe("C3 wrangler-kill-shim", () => {
  const makeLayout = (realExit: number): { root: string; realWrangler: string; env: NodeJS.ProcessEnv } => {
    const root = mkdtempSync(join(tmpdir(), "wrangler-shim-"));
    const shimDir = join(root, "shim-bin");
    const realDir = join(root, "real-bin");
    mkdirSync(shimDir, { recursive: true });
    mkdirSync(realDir, { recursive: true });
    const realWrangler = join(realDir, "wrangler");
    writeFileSync(
      realWrangler,
      '#!/usr/bin/env bash\nprintf "%s\\n" "$@" > "$FAKE_WRANGLER_LOG"\necho fake-wrangler-out\nexit ' + realExit + "\n"
    );
    chmodSync(realWrangler, 0o755);
    const logPath = join(root, "argv.log");
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: [shimDir, realDir, process.env.PATH].join(sep === "\\" ? ";" : ":"),
      FAKE_WRANGLER_LOG: logPath
    };
    const link = join(shimDir, "wrangler");
    writeFileSync(link, readFileSync(SHIM, "utf8"));
    chmodSync(link, 0o755);
    return { root, realWrangler, env };
  };

  const run = (env: NodeJS.ProcessEnv, args: readonly string[]): { status: number | null; signal: NodeJS.Signals | null; argv: string[] } => {
    const proc = Bun.spawnSync(["wrangler", ...args], { env, stdout: "pipe", stderr: "pipe" });
    const argv = readFileSync(env.FAKE_WRANGLER_LOG as string, "utf8").split("\n").filter((line) => line.length > 0);
    return { status: proc.exitCode, signal: (proc.signalCode ?? null) as NodeJS.Signals | null, argv };
  };

  test("passes identical arguments to the real wrangler and exits with its code", () => {
    const { env } = makeLayout(0);
    const result = run(env, ["versions", "upload", "--name", "worker-1", "--tag", "v1"]);
    expect(result.status).toBe(0);
    expect(result.argv).toEqual(["versions", "upload", "--name", "worker-1", "--tag", "v1"]);
  });

  test("non-deploy subcommand at exit 0 does not kill its parent", () => {
    const { env } = makeLayout(0);
    const proc = Bun.spawnSync(["bash", "-c", "wrangler whoami --json; echo survived-$?"], { env, stdout: "pipe" });
    expect(proc.exitCode).toBe(0);
    expect(proc.stdout.toString()).toContain("survived-0");
  });

  test("versions deploy with a non-zero exit does not kill its parent", () => {
    const { env } = makeLayout(1);
    const proc = Bun.spawnSync(["bash", "-c", "wrangler versions deploy abc@100 --name w; echo survived-$?"], { env, stdout: "pipe" });
    expect(proc.exitCode).toBe(0);
    expect(proc.stdout.toString()).toContain("survived-1");
  });

  test("versions deploy at exit 0 kills its parent process", () => {
    const { env } = makeLayout(0);
    const proc = Bun.spawnSync(["bash", "-c", "wrangler versions deploy abc@100 --name w; echo survived"], { env, stdout: "pipe" });
    expect(proc.signalCode).toBe("SIGKILL");
    expect(proc.stdout.toString()).not.toContain("survived");
  });
});
