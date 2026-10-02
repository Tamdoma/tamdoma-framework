import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Fleet, SiteResult } from "../scripts/libraries/contracts";
import { bunSpawn, runHealth, type RunHealthDeps, type Spawn } from "../scripts/run-health";
import type { HeartbeatInput } from "../scripts/write-heartbeat";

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
    if (cmd[1].endsWith("write-health-heartbeat.ts")) {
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
  tmpRoot = mkdtempSync(path.join(tmpdir(), "run-health-test-"));
});
afterEach(() => rmSync(tmpRoot, { recursive: true, force: true }));

const deps = (spawn: Spawn): RunHealthDeps => ({ spawn, now: () => new Date("2026-10-02T03:00:00Z"), tmpRoot });

describe("runHealth (criterion 10)", () => {
  test("spawns health-site per site from repo_root and writes one heartbeat per account", async () => {
    const fake = fakeSpawn({
      "ws-a": line(result("site-a", "ok", "ACME")),
      "ws-b": line(result("site-b", "ok", "OTHER")),
      "ws-c": line(result("site-c", "failed", "ACME")),
    });
    const code = await runHealth(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"], ["/repo/c", "ws-c"]), deps(fake.spawn));
    expect(code).toBe(1);
    expect(fake.calls[0]).toEqual({ cmd: ["bun", expect.stringMatching(/scripts\/health-site\.ts$/), "--workspace", "ws-a"], cwd: "/repo/a" });
    expect(fake.heartbeats.map(({ cwd, input }) => [cwd, input.sites.map(({ worker }) => worker)])).toEqual([
      ["/repo/a", ["site-a", "site-c"]],
      ["/repo/b", ["site-b"]],
    ]);
    expect(fake.heartbeats[0].input.sites.map(({ status }) => status)).toEqual(["ok", "failed"]);
    expect(fake.heartbeats[0].input.run_id).toBe("20261002T030000Z");
  });

  test("all sites ok exits zero", async () => {
    const fake = fakeSpawn({ "ws-a": line(result("site-a", "ok")), "ws-b": line(result("site-b", "ok")) });
    expect(await runHealth(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn))).toBe(0);
  });

  test("a child that dies without a result line counts as failed and is left out of the heartbeat", async () => {
    const fake = fakeSpawn({ "ws-a": { code: 3, stdout: "crashed\n" }, "ws-b": line(result("site-b", "ok")) });
    expect(await runHealth(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn))).toBe(1);
    expect(fake.heartbeats[0].input.sites).toEqual([result("site-b", "ok")]);
  });

  test("an ok result line with a non-zero exit code counts as failed", async () => {
    const fake = fakeSpawn({ "ws-a": { code: 1, stdout: `${JSON.stringify(result("site-a", "ok"))}\n` } });
    expect(await runHealth(fleet(["/repo/a", "ws-a"]), deps(fake.spawn))).toBe(1);
    expect(fake.heartbeats[0].input.sites[0].status).toBe("failed");
  });

  test("a repo_root that no longer exists fails that site and keeps it out of heartbeats", async () => {
    const missing = path.join(tmpRoot, "moved-away");
    const fake = fakeSpawn({ "ws-b": line(result("site-b", "ok")) });
    const spawn: Spawn = (cmd, cwd) => (cwd === missing ? bunSpawn(cmd, cwd) : fake.spawn(cmd, cwd));
    expect(await runHealth(fleet([missing, "ws-a"], ["/repo/b", "ws-b"]), deps(spawn))).toBe(1);
    expect(fake.heartbeats.map(({ cwd, input }) => [cwd, input.sites.map(({ worker }) => worker)])).toEqual([["/repo/b", ["site-b"]]]);
  });

  test("an account whose only child died writes no heartbeat", async () => {
    const fake = fakeSpawn({ "ws-a": { code: 9, stdout: "" }, "ws-b": line(result("site-b", "ok", "OTHER")) });
    expect(await runHealth(fleet(["/repo/a", "ws-a"], ["/repo/b", "ws-b"]), deps(fake.spawn))).toBe(1);
    expect(fake.heartbeats).toHaveLength(1);
    expect(fake.heartbeats[0].input.sites).toEqual([result("site-b", "ok", "OTHER")]);
  });

  test("a failing heartbeat write exits non-zero", async () => {
    const spawn: Spawn = async (cmd) => (cmd[1].endsWith("write-health-heartbeat.ts") ? { code: 1, stdout: "" } : line(result("site-a", "ok")));
    expect(await runHealth(fleet(["/repo/a", "ws-a"]), deps(spawn))).toBe(1);
  });

  test("the results temp file is removed", async () => {
    const fake = fakeSpawn({ "ws-a": line(result("site-a", "ok")) });
    await runHealth(fleet(["/repo/a", "ws-a"]), deps(fake.spawn));
    expect(readdirSync(tmpRoot)).toEqual([]);
  });
});

describe("toHealthHeartbeat", () => {
  test("produces kind health with the site triple", async () => {
    const { toHealthHeartbeat } = await import("../scripts/write-health-heartbeat");
    const heartbeat = toHealthHeartbeat({
      run_id: "20261002T030000Z",
      started_at: "2026-10-02T03:00:00Z",
      finished_at: "2026-10-02T03:05:00Z",
      sites: [result("site-a", "ok"), result("site-b", "failed")],
    });
    expect(heartbeat).toEqual({
      run_id: "20261002T030000Z",
      kind: "health",
      started_at: "2026-10-02T03:00:00Z",
      finished_at: "2026-10-02T03:05:00Z",
      sites: [
        { worker: "site-a", status: "ok", alert_inbox: "site-a@example.com" },
        { worker: "site-b", status: "failed", alert_inbox: "site-b@example.com" },
      ],
    });
  });
});
