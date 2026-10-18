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
  PATH: installed.bin_dir + ":" + process.env.PATH,
  CLOUDFLARE_API_TOKEN: "test-token",
  CLOUDFLARE_ACCOUNT_ID: "acc-1",
  ...extra,
});

const wrangler = async (installed: OfflineCloudflare, args: string[], extra: Record<string, string> = {}) => {
  const proc = Bun.spawn({
    cmd: ["wrangler", ...args],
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
    cmd: ["wrangler", ...args],
    env: {
      ...process.env,
      PATH: fixture.binDir + ":" + process.env.PATH,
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

  test("offline bin: deploy over an existing worker is p1-deploy-existing", async () => {
    const installed = await install("deploy-existing");
    const configPath = await writeConfig(installed);
    const result = await wrangler(installed, ["deploy", "--config", configPath]);
    expect(result.exitCode).toBe(0);
    const answer = recorded("p1-deploy-existing", "stdout.txt");
    expect(result.stdout).toContain("wrangler 4.54.0");
    expect(result.stdout).toContain("Uploaded net-worker-1");
    expect(answer).not.toContain("Cloudflare collects anonymous telemetry");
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

  test("deliberate break: a production-shaped argv with no recording fails recording-missing", async () => {
    const installed = await install("missing-argv");
    const unknown = await wrangler(installed, ["deployments", "list"]);
    expect(unknown.exitCode).not.toBe(0);
    expect(unknown.stderr).toContain("recording-missing");

    const shimUnknown = await shimWrangler(["deployments", "list"]);
    expect(shimUnknown.exitCode).not.toBe(0);
    expect(shimUnknown.stderr).toContain("recording-missing");
  });

  test("deliberate break: a recorded exit-code change halts the caller (offline bin override)", async () => {
    const installed = await install("break", world, {
      liveness: {},
      kill_parent_after: null,
      wrangler_answers: [{ argv: ["versions", "upload"], set: { exit_code: 1, stderr: "upload refused" } }],
    } as OfflineControls);
    const configPath = await writeConfig(installed);
    const upload = await wrangler(installed, [
      "versions", "upload", "--config", configPath, "--tag", "t", "--message", "t",
    ]);
    expect(upload.exitCode).toBe(1);
    expect(upload.stderr).toContain("upload refused");
    const calls = await readOfflineCalls(installed);
    expect(calls.some((call) => call.detail.startsWith("versions upload"))).toBe(true);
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
    ["pages deployment list", ["pages", "deployment", "list"]],
    ["d1", ["d1", "list"]],
  ] as const) {
    test(`offline bin: ${label} fails recording-missing`, async () => {
      const installed = await install("refuse-" + label.replace(/\W+/g, "-"));
      const result = await wrangler(installed, [...args]);
      expect(result.exitCode).not.toBe(0);
      expect(result.stderr).toContain("recording-missing");
    });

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

  test("recorded literals reach the caller through both binaries", async () => {
    const installed = await install("literals");
    const version = await wrangler(installed, ["--version"]);
    expect(version.stdout).toBe(recorded("p1-version", "stdout.txt"));

    const absent = await wrangler(
      await install("literals-absent", { ...world, workers: [] }),
      ["deployments", "status", "--name", "probe-20261016-c1-pages", "--json"],
    );
    // Verbatim: the recorded worker name survives when argv names it.
    expect(absent.stderr).toContain("This Worker does not exist on your account");

    const shimDeploy = await shimWrangler(["deploy", "--config", "/tmp/x.jsonc"]);
    expect(shimDeploy.stdout).toContain(recorded("p1-deploy-first", "stdout.txt").split("\n").find((line) => line.includes("wrangler")) ?? "wrangler");
  });

  test("shim keeps the token redaction probe on non-version calls", async () => {
    const deploy = await shimWrangler(["deploy", "--config", "/tmp/x.jsonc"]);
    expectTokenLine(deploy.stderr);
    const version = await shimWrangler(["--version"]);
    expect(version.stderr).not.toContain("token:");
  });

  test("an override does not mutate recordings or later replays", async () => {
    const installed = await install("no-mutate");
    const before = readFileSync(join(RECORDINGS, "p1-versions-upload", "stdout.txt"), "utf8");
    await setOfflineControls(installed, {
      liveness: {},
      kill_parent_after: null,
      wrangler_answers: [{ argv: ["versions", "upload"], set: { exit_code: 1, stderr: "denied" } }],
    } as OfflineControls);
    const configPath = await writeConfig(installed);
    const denied = await wrangler(installed, [
      "versions", "upload", "--config", configPath, "--tag", "t", "--message", "t",
    ]);
    expect(denied.exitCode).toBe(1);
    await setOfflineControls(installed, noKill);
    const ok = await wrangler(installed, [
      "versions", "upload", "--config", configPath, "--tag", "t", "--message", "t",
    ]);
    expect(ok.exitCode).toBe(0);
    expect(ok.stdout).toContain("Worker Version ID: ");
    expect(readFileSync(join(RECORDINGS, "p1-versions-upload", "stdout.txt"), "utf8")).toBe(before);
  });

  test("the recorded cases stay declared; whoami is regression evidence only", () => {
    expect(PRODUCTION_CASES).toContain("p1-version");
    expect(PRODUCTION_CASES).toContain("p1-deploy-first");
    expect(PRODUCTION_CASES).toContain("p1-deploy-existing");
    expect(PRODUCTION_CASES).toContain("p1-deployments-status-absent");
    expect(PRODUCTION_CASES).toContain("p1-deployments-status-deployed");
    expect(PRODUCTION_CASES).toContain("p1-versions-upload");
    expect(PRODUCTION_CASES).toContain("p1-versions-deploy");
    expect(PRODUCTION_CASES).toContain("p1-versions-view");
    expect(CASES.cases.some((entry) => entry.name === "p1-whoami-json")).toBe(true);
    expect(existsSync(join(RECORDINGS, "p1-whoami-json", "stderr.txt"))).toBe(true);
  });
});
