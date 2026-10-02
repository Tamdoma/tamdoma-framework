import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { writeHeartbeat } from "../scripts/libraries/backup-store";
import type { Fleet, SiteResult } from "../scripts/libraries/contracts";
import { runBackup, type RunBackupDeps, type Spawn } from "../scripts/run-backup";
import { toHeartbeat, type HeartbeatInput } from "../scripts/write-heartbeat";
import { fakeRunner } from "./helpers/fake-runner";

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
          return "";
        }
        const object = objects.get(args[3]);
        if (object === undefined) throw new DeployHalt("WORKER_ESTABLISH_FAILED", "The specified key does not exist", "test");
        writeFileSync(file, object);
        return "";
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
