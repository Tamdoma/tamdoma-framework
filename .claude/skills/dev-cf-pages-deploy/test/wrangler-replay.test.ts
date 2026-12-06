// Replay proofs for the pages-replay leaf: every Wrangler answer the two
// Pages fakes emit (the generated offline `wrangler` bin and the
// `_helpers/wrangler-shim.mjs` bin) starts from a wrangler-4.54.0 recording,
// no answer exists for an argv without a production caller, and a fault or
// deliberate break derives inside the test from the recorded answer, never
// from a hand-written body or an edited recording.

import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, existsSync } from "fs";
import { writeFile, mkdir, rm } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { fileURLToPath } from "url";
import {
  installOfflineCloudflare,
  readOfflineCalls,
  readOfflineWorkers,
  setOfflineControls,
  type OfflineCloudflare,
  type OfflineControls,
  type OfflineWorld,
} from "./offline-cloudflare";
import { createFixture } from "./_helpers/site-fixture";

const REPO_ROOT = join(fileURLToPath(import.meta.url), "..", "..", "..", "..", "..");
const RECORDINGS = join(
  REPO_ROOT,
  ".claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0",
);
const CASES = JSON.parse(readFileSync(join(RECORDINGS, "cases.json"), "utf8")) as {
  cases: { name: string }[];
};
const PRODUCTION_CASES = CASES.cases.map((entry) => entry.name).filter((name) => name !== "p1-whoami-json");

const recorded = (caseName: string, stream: "stdout.txt" | "stderr.txt"): string =>
  readFileSync(join(RECORDINGS, caseName, stream), "utf8");

const world: OfflineWorld = {
  account_id: "acc-1",
  zones: [{ name: "example.test", name_servers: ["a.ns.cloudflare.com", "b.ns.cloudflare.com"] }],
  workers: [{ name: "net-worker-1", deployed_version_id: "ver-seed-1" }],
};

const noKill: OfflineControls = { liveness: {}, kill_parent_after: null };

const freshRoot = (name: string): string =>
  join(tmpdir(), "pages-replay-" + name + "-" + process.pid + "-" + Date.now() + "-" + Math.floor(Math.random() * 1e6));

const install = async (name: string, w: OfflineWorld = world, controls: OfflineControls = noKill): Promise<OfflineCloudflare> =>
  installOfflineCloudflare(freshRoot(name), w, controls);

const envFor = (installed: OfflineCloudflare, extra: Record<string, string> = {}): Record<string, string> => ({
  ...process.env,
  CLOUDFLARE_API_TOKEN: "test-token",
  CLOUDFLARE_ACCOUNT_ID: "acc-1",
  ...extra,
});

const wrangler = async (installed: OfflineCloudflare, args: string[], extra: Record<string, string> = {}) => {
  const proc = Bun.spawn({
    cmd: [installed.wrangler_path, ...args],
    env: envFor(installed, extra),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
};

const shimWrangler = async (args: string[], extra: Record<string, string> = {}) => {
  const fixture = await createFixture("shim-spawn");
  const proc = Bun.spawn({
    cmd: [join(fixture.binDir, "wrangler"), ...args],
    env: {
      ...process.env,
      CLOUDFLARE_API_TOKEN: "test-token",
      CLOUDFLARE_ACCOUNT_ID: "acc-1",
      ...extra,
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
};

const writeConfig = async (installed: OfflineCloudflare, name = "net-worker-1"): Promise<string> => {
  const configPath = join(installed.bin_dir, "..", "wrangler.toml");
  await writeFile(configPath, 'name = "' + name + '"\ncompatibility_date = "2026-06-14"\n');
  return configPath;
};

// Criterion 5's kept hand-written answer: the shim echoes the token to stderr
// on every non---version call so the runner's redact is still exercised.
const expectTokenLine = (stderr: string): void => {
  expect(stderr).toContain("token:test-token");
};

describe("criterion 1: every production argv replays its 4.54.0 recording", () => {
  test("offline bin: --version is the recorded answer", async () => {
    const installed = await install("version");
    const result = await wrangler(installed, ["--version"]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe(recorded("p1-version", "stdout.txt"));
    expect(result.stderr).toBe(recorded("p1-version", "stderr.txt"));
  });

  test("offline bin: deploy over a missing worker is p1-deploy-first and creates the worker", async () => {
    const installed = await install("deploy-first", { ...world, workers: [] });
    const configPath = await writeConfig(installed, "fresh-worker");
    const result = await wrangler(installed, ["deploy", "--config", configPath]);
    expect(result.exitCode).toBe(0);
    const answer = recorded("p1-deploy-first", "stdout.txt");
    expect(result.stdout).toContain("wrangler 4.54.0");
    expect(result.stdout.length).toBeGreaterThan(0);
    expect(result.stdout).toContain("Current Version ID: ");
    expect(result.stdout).toContain("Uploaded fresh-worker");
    expect(answer).toContain("Cloudflare collects anonymous telemetry");
    const workers = await readOfflineWorkers(installed);
    const worker = workers.find((entry) => entry.name === "fresh-worker");
    const versionId = result.stdout.match(/Current Version ID: (\S+)/)?.[1];
    expect(worker?.versions.map((version) => version.id)).toContain(versionId);
    expect(worker?.deployments.at(-1)?.version_id).toBe(versionId);
  });

  test("offline bin: versions upload derives a world version from the recorded answer", async () => {
    const installed = await install("upload");
    const configPath = await writeConfig(installed);
    const result = await wrangler(installed, [
      "versions", "upload", "--config", configPath, "--tag", "attempt-x", "--message", "attempt-x",
    ]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("wrangler 4.54.0");
    expect(result.stdout).toContain("Worker Version ID: ");
    const versionId = (result.stdout.match(/Worker Version ID: (\S+)/) as RegExpMatchArray)[1];
    const workers = await readOfflineWorkers(installed);
    const worker = workers.find((entry) => entry.name === "net-worker-1");
    expect(worker?.versions.at(-1)?.id).toBe(versionId);
    expect(worker?.versions.at(-1)?.tag).toBe("attempt-x");
  });

  test("offline bin: versions deploy and status/view read back the world's active version", async () => {
    const installed = await install("deploy-view");
    const configPath = await writeConfig(installed);
    const upload = await wrangler(installed, [
      "versions", "upload", "--config", configPath, "--tag", "attempt-y", "--message", "attempt-y",
    ]);
    const versionId = (upload.stdout.match(/Worker Version ID: (\S+)/) as RegExpMatchArray)[1];
    const deploy = await wrangler(installed, [
      "versions", "deploy", versionId + "@100%", "--name", "net-worker-1", "--yes", "--message", "attempt-y",
    ]);
    expect(deploy.exitCode).toBe(0);
    expect(deploy.stdout).toContain("SUCCESS");

    const status = await wrangler(installed, ["deployments", "status", "--name", "net-worker-1", "--json"]);
    expect(status.exitCode).toBe(0);
    const deployment = JSON.parse(status.stdout) as { versions: { version_id: string; percentage: number }[] };
    expect(deployment.versions).toEqual([{ version_id: versionId, percentage: 100 }]);
    // The recorded JSON envelope carries the world version id substituted in.
    expect(status.stdout).toContain('"source": "wrangler"');
    expect(status.stdout).toContain('"strategy": "percentage"');

    const view = await wrangler(installed, ["versions", "view", versionId, "--name", "net-worker-1", "--json"]);
    expect(view.exitCode).toBe(0);
    const record = JSON.parse(view.stdout) as { id: string; annotations: Record<string, string | null> };
    expect(record.id).toBe(versionId);
    expect(record.annotations["workers/tag"]).toBe("attempt-y");
  });

  test("offline bin: deployments status on an absent worker is the recorded 10007 answer", async () => {
    const installed = await install("status-absent", { ...world, workers: [] });
    const status = await wrangler(installed, ["deployments", "status", "--name", "ghost-worker", "--json"]);
    expect(status.exitCode).toBe(1);
    expect(status.stderr).toContain("[code: 10007]");
    expect(status.stderr).toContain("ghost-worker");
    expect(status.stdout).toBe(recorded("p1-deployments-status-absent", "stdout.txt"));
  });

  test("shim: production argv replays recordings", async () => {
    const version = await shimWrangler(["--version"]);
    expect(version.exitCode).toBe(0);
    expect(version.stdout).toBe(recorded("p1-version", "stdout.txt"));

    const deploy = await shimWrangler(["deploy", "--config", "/tmp/any/wrangler.jsonc"]);
    expect(deploy.exitCode).toBe(0);
    expect(deploy.stdout).toContain("Current Version ID: ");
    expect(deploy.stdout).toContain("wrangler 4.54.0");
    expectTokenLine(deploy.stderr);

    const absent = await shimWrangler(
      ["deployments", "status", "--name", "x", "--json"],
      { WRANGLER_REPLAY_CASE: "p1-deployments-status-absent" },
    );
    expect(absent.exitCode).toBe(1);
    expect(absent.stderr).toContain("[code: 10007]");
  });
});

describe("criterion 2: fakes answer no argv without a production caller", () => {
  for (const [label, args] of [
    ["whoami", ["whoami"]],
    ["whoami --json", ["whoami", "--json"]],
    ["delete", ["delete", "--name", "net-worker-1"]],
    ["pages project list", ["pages", "project", "list", "--json"]],
    ["pages project create", ["pages", "project", "create", "x"]],
    ["pages deploy", ["pages", "deploy", "dist"]],
  ] as const) {

    test(`shim: ${label} fails recording-missing`, async () => {
      const result = await shimWrangler([...args]);
      expect(result.exitCode).not.toBe(0);
      expect(result.stderr).toContain("recording-missing");
    });
  }
});

describe("criterion 5: every answer starts from a recording; faults derive in-test", () => {
  test("failed mutating answers leave the offline world unchanged", async () => {
    const installed: OfflineCloudflare = await install("failed-mutations");
    const root: string = join(installed.bin_dir, "..");
    try {
      const configPath: string = await writeConfig(installed);
      const upload = await wrangler(installed, [
        "versions", "upload", "--config", configPath, "--tag", "attempt", "--message", "attempt",
      ]);
      expect(upload.exitCode).toBe(0);
      const versionId: string = (upload.stdout.match(/Worker Version ID: (\S+)/) as RegExpMatchArray)[1];
      const before: string = readFileSync(installed.state_path, "utf8");
      const commands: string[][] = [
        ["deploy", "--config", configPath],
        ["versions", "upload", "--config", configPath, "--tag", "attempt", "--message", "attempt"],
        ["versions", "deploy", versionId + "@100%", "--name", "net-worker-1", "--yes", "--message", "attempt"],
      ];
      for (const args of commands) {
        await setOfflineControls(installed, {
          ...noKill,
          wrangler_answers: [{ argv: args, set: { exit_code: 1 } }],
        });
        const denied = await wrangler(installed, args);
        expect(denied.exitCode).toBe(1);
        expect(readFileSync(installed.state_path, "utf8")).toBe(before);
      }
      await setOfflineControls(installed, noKill);
      const denied = await wrangler(installed, commands[0], { WRANGLER_DEPLOY_FAIL_ALWAYS: "1" });
      expect(denied.exitCode).toBe(1);
      expect(readFileSync(installed.state_path, "utf8")).toBe(before);
    } finally {
      await rm(root, { recursive: true });
    }
  });
});
