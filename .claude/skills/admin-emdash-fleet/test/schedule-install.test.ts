import { describe, expect, test } from "bun:test";
import { FleetHalt } from "../scripts/libraries/halt";
import {
  FLEET_UNITS,
  ScheduleInstallError,
  checkLinger,
  installSchedule,
  renderHealthService,
  renderHealthTimer,
  renderService,
  renderTimer,
  type ScheduleDeps,
  type UnitContext,
} from "../scripts/run-schedule-install";

const ctx: UnitContext = {
  consumerRepo: "/repo/consumer",
  fleetPath: "/home/op/emdash-fleet.yaml",
  bunPath: "/usr/bin/bun",
  unitPath: "/unit/test-path",
};
const UNIT_DIR = "/fake-home/.config/systemd/user";
const TIMER_LISTING = [
  "NEXT                        LEFT     LAST PASSED UNIT                      ACTIVATES",
  "Sat 2026-10-03 03:00:00 UTC 5h 2min  -    -      emdash-fleet-backup.timer emdash-fleet-backup.service",
  "",
  "1 timers listed.",
].join("\n");
const HEALTH_TIMER_LISTING = [
  "NEXT                        LEFT     LAST PASSED UNIT                      ACTIVATES",
  "Sat 2026-10-03 04:00:00 UTC 23min    -    -      emdash-fleet-health.timer emdash-fleet-health.service",
  "",
  "1 timers listed.",
].join("\n");
const SHOW_OK = "Result=success\nExecMainStatus=0\n";

type Fakes = { deps: ScheduleDeps; calls: string[]; writes: Array<{ path: string; content: string }> };

const fakes = (responses: Record<string, string>): Fakes => {
  const calls: string[] = [];
  const writes: Array<{ path: string; content: string }> = [];
  return {
    calls,
    writes,
    deps: {
      user: "op",
      unitDir: UNIT_DIR,
      exec: async (cmd: string[]): Promise<string> => {
        const line = cmd.join(" ");
        calls.push(line);
        if (responses[line] === "MISSING") throw new ScheduleInstallError(`command failed: ${line}`, { exit_code: "1" });
        return responses[line] ?? "";
      },
      writeFile: async (filePath: string, content: string): Promise<void> => {
        calls.push(`write ${filePath}`);
        writes.push({ path: filePath, content });
      },
    },
  };
};

const happy: Record<string, string> = {
  "which bun": "/usr/bin/bun\n",
  "which node": "/unit/test-path/node\n",
  "which python3": "/usr/bin/python3\n",
  "which git": "/usr/bin/git\n",
  "loginctl show-user op -p Linger": "Linger=yes\n",
  "systemctl --user list-timers emdash-fleet-backup.timer": TIMER_LISTING,
  "systemctl --user list-timers emdash-fleet-health.timer": HEALTH_TIMER_LISTING,
  "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus": SHOW_OK,
  "systemctl --user show emdash-fleet-health.service -p Result -p ExecMainStatus": SHOW_OK,
};

// A "MISSING" entry makes the faked exec throw, the same failure a real
// non-zero `which <tool>` produces on an absent binary.
const withoutTool = (tool: string): Record<string, string> => ({ ...happy, [`which ${tool}`]: "MISSING" });

describe("checkLinger (criterion 1)", () => {
  test("Linger=no halts with FLEET_LINGER_OFF naming the operator step", () => {
    let thrown: unknown;
    try {
      checkLinger("Linger=no\n");
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(FleetHalt);
    expect((thrown as FleetHalt).code).toBe("FLEET_LINGER_OFF");
    expect((thrown as FleetHalt).message).toContain("loginctl enable-linger <user>");
  });
  test("Linger=yes passes, with surrounding whitespace", () => {
    expect(() => checkLinger("  Linger=yes\n")).not.toThrow();
  });
  test("anything but exactly Linger=yes halts", () => {
    expect(() => checkLinger("")).toThrow(FleetHalt);
    expect(() => checkLinger("Linger=yes\nLinger=no")).toThrow(FleetHalt);
  });
});

describe("renderTimer (criterion 2)", () => {
  test("daily 03:00 UTC, persistent, installed under timers.target", () => {
    const timer = renderTimer();
    expect(timer).toContain("OnCalendar=*-*-* 03:00:00 UTC");
    expect(timer).toContain("Persistent=true");
    expect(timer).toMatch(/\[Install\]\s+WantedBy=timers\.target/);
  });
});

describe("renderService (criterion 3)", () => {
  test("oneshot running run-backup.ts from the consumer repo", () => {
    const service = renderService(ctx);
    expect(service).toContain(
      'ExecStart=:"/usr/bin/bun" "/repo/consumer/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts" --fleet "/home/op/emdash-fleet.yaml"',
    );
    expect(service).toContain("WorkingDirectory=/repo/consumer");
    expect(service).toContain('Environment="PATH=/unit/test-path"');
    expect(service).toContain("Type=oneshot");
  });
  test("quotes every ExecStart argument and doubles % in WorkingDirectory", () => {
    const hostile: UnitContext = {
      consumerRepo: '/tmp/probe/consumer repo %q',
      fleetPath: '/tmp/probe/fleet file #.yaml',
      bunPath: '/opt/b un/bin/bun',
      unitPath: '/opt/b un/bin:/p%%ath',
    };
    const service = renderService(hostile);
    expect(service).toContain(
      'ExecStart=:"/opt/b un/bin/bun" "/tmp/probe/consumer repo %q/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts" --fleet "/tmp/probe/fleet file #.yaml"',
    );
    expect(service).toContain("WorkingDirectory=/tmp/probe/consumer repo %%q");
    expect(service).toContain('Environment="PATH=/opt/b un/bin:/p%%ath"');
  });
  test("escapes backslashes and quotes inside quoted values", () => {
    const hostile: UnitContext = {
      consumerRepo: '/tmp/probe/back\\\\slash "q" repo',
      fleetPath: "/tmp/probe/fleet\\file.yaml",
      bunPath: "/usr/bin/bun",
      unitPath: '/unit/with\\\\sep "q"',
    };
    const service = renderService(hostile);
    expect(service).toContain(
      'ExecStart=:"/usr/bin/bun" "/tmp/probe/back\\\\\\\\slash \\"q\\" repo/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts" --fleet "/tmp/probe/fleet\\\\file.yaml"',
    );
    expect(service).toContain('Environment="PATH=/unit/with\\\\\\\\sep \\"q\\""');
  });
});

describe("health units (criterion 4)", () => {
  test("the health timer is hourly UTC and persistent", () => {
    const timer = renderHealthTimer();
    expect(timer).toContain("OnCalendar=hourly UTC");
    expect(timer).toContain("Persistent=true");
    expect(timer).toMatch(/\[Install\]\s+WantedBy=timers\.target/);
  });
  test("the health service runs run-health.ts hourly from the consumer repo", () => {
    const service = renderHealthService(ctx);
    expect(service).toContain(
      'ExecStart=:"/usr/bin/bun" "/repo/consumer/.claude/skills/admin-emdash-fleet/scripts/run-health.ts" --fleet "/home/op/emdash-fleet.yaml"',
    );
    expect(service).toContain("WorkingDirectory=/repo/consumer");
    expect(service).toContain('Environment="PATH=/unit/test-path"');
    expect(service).toContain("Type=oneshot");
  });
});

describe("FLEET_UNITS (criterion 4)", () => {
  test("holds a timer and service pair for backup and for health", () => {
    expect(FLEET_UNITS.map((unit) => unit.service)).toEqual(["emdash-fleet-backup.service", "emdash-fleet-health.service"]);
    expect(FLEET_UNITS.map((unit) => unit.timer)).toEqual(["emdash-fleet-backup.timer", "emdash-fleet-health.timer"]);
    expect(FLEET_UNITS[0].renderService(ctx)).toBe(renderService(ctx));
    expect(FLEET_UNITS[0].renderTimer()).toBe(renderTimer());
    expect(FLEET_UNITS[1].renderService(ctx)).toBe(renderHealthService(ctx));
    expect(FLEET_UNITS[1].renderTimer()).toBe(renderHealthTimer());
  });
});

describe("installSchedule (criterion 5)", () => {
  test("runs the full sequence in order", async () => {
    const { deps, calls } = fakes(happy);
    await installSchedule(ctx, deps);
    expect(calls).toEqual([
      "which bun",
      "which node",
      "which python3",
      "which git",
      "loginctl show-user op -p Linger",
      `write ${UNIT_DIR}/emdash-fleet-backup.service`,
      `write ${UNIT_DIR}/emdash-fleet-backup.timer`,
      `write ${UNIT_DIR}/emdash-fleet-health.service`,
      `write ${UNIT_DIR}/emdash-fleet-health.timer`,
      "systemctl --user daemon-reload",
      "systemctl --user start emdash-fleet-backup.service",
      "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus",
      "systemctl --user start emdash-fleet-health.service",
      "systemctl --user show emdash-fleet-health.service -p Result -p ExecMainStatus",
      "systemctl --user enable --now emdash-fleet-backup.timer",
      "systemctl --user list-timers emdash-fleet-backup.timer",
      "systemctl --user enable --now emdash-fleet-health.timer",
      "systemctl --user list-timers emdash-fleet-health.timer",
    ]);
  });
  test("Linger=no halts before any write or systemctl call", async () => {
    const { deps, calls, writes } = fakes({ ...happy, "loginctl show-user op -p Linger": "Linger=no\n" });
    await expect(installSchedule(ctx, deps)).rejects.toMatchObject({ code: "FLEET_LINGER_OFF" });
    expect(writes).toEqual([]);
    expect(calls).toEqual(["which bun", "which node", "which python3", "which git", "loginctl show-user op -p Linger"]);
  });
  test("a repo path containing a backslash is refused by name before any call", async () => {
    const bad: UnitContext = { ...ctx, consumerRepo: "/repo/consumer\\\\bad" };
    const { deps, calls, writes } = fakes(happy);
    await expect(installSchedule(bad, deps)).rejects.toThrow("/repo/consumer\\\\bad");
    expect(writes).toEqual([]);
    expect(calls).toEqual([]);
  });
  test("a fleet path containing a backslash is refused by name before any call", async () => {
    const bad: UnitContext = { ...ctx, fleetPath: "/home/op/emdash\\\\fleet.yaml" };
    const { deps, calls, writes } = fakes(happy);
    await expect(installSchedule(bad, deps)).rejects.toThrow("/home/op/emdash\\\\fleet.yaml");
    expect(writes).toEqual([]);
    expect(calls).toEqual([]);
  });
  test("a PATH missing node is refused by name before any write", async () => {
    const { deps, calls, writes } = fakes(withoutTool("node"));
    await expect(installSchedule(ctx, deps)).rejects.toThrow("node");
    expect(writes).toEqual([]);
    expect(calls.every((call) => !call.startsWith("systemctl"))).toBe(true);
  });
  test.each(["bun", "python3", "git"])("a PATH missing %s is refused by name before any write", async (tool) => {
    const { deps, calls, writes } = fakes(withoutTool(tool));
    await expect(installSchedule(ctx, deps)).rejects.toThrow(tool);
    expect(writes).toEqual([]);
    expect(calls.every((call) => !call.startsWith("systemctl"))).toBe(true);
  });
  test("Result=failed fails the install", async () => {
    const { deps } = fakes({
      ...happy,
      "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus": "Result=exit-code\nExecMainStatus=1\n",
    });
    await expect(installSchedule(ctx, deps)).rejects.toThrow("Result=exit-code");
  });
  test("a failed health service run fails the install", async () => {
    const { deps } = fakes({
      ...happy,
      "systemctl --user show emdash-fleet-health.service -p Result -p ExecMainStatus": "Result=exit-code\nExecMainStatus=1\n",
    });
    await expect(installSchedule(ctx, deps)).rejects.toThrow("emdash-fleet-health.service run failed");
  });
  test("a failed service check issues no timer-enable command", async () => {
    const { deps, calls } = fakes({
      ...happy,
      "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus": "Result=exit-code\nExecMainStatus=1\n",
    });
    await expect(installSchedule(ctx, deps)).rejects.toThrow();
    expect(calls.some((call) => call.includes("enable --now"))).toBe(false);
    expect(calls.some((call) => call.includes("disable"))).toBe(false);
  });
  test("a failed health service check still leaves backup's timer enabled but never enables health's", async () => {
    const { deps, calls } = fakes({
      ...happy,
      "systemctl --user show emdash-fleet-health.service -p Result -p ExecMainStatus": "Result=exit-code\nExecMainStatus=1\n",
    });
    await expect(installSchedule(ctx, deps)).rejects.toThrow();
    expect(calls).toContain("systemctl --user enable --now emdash-fleet-backup.timer");
    expect(calls.some((call) => call.includes("emdash-fleet-health.timer"))).toBe(false);
    expect(calls.some((call) => call.includes("disable"))).toBe(false);
  });
  test("a non-zero ExecMainStatus fails the install", async () => {
    const { deps } = fakes({
      ...happy,
      "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus": "Result=success\nExecMainStatus=2\n",
    });
    await expect(installSchedule(ctx, deps)).rejects.toThrow("ExecMainStatus=2");
  });
  test("a timer listing without the timer or a next run fails the install", async () => {
    const key = "systemctl --user list-timers emdash-fleet-backup.timer";
    await expect(installSchedule(ctx, fakes({ ...happy, [key]: "0 timers listed.\n" }).deps)).rejects.toThrow("list-timers");
    const noNext = "NEXT LEFT LAST PASSED UNIT ACTIVATES\n-    -    -    -      emdash-fleet-backup.timer emdash-fleet-backup.service\n";
    await expect(installSchedule(ctx, fakes({ ...happy, [key]: noNext }).deps)).rejects.toThrow("next run");
  });
  test("returns each timer's next run line", async () => {
    const { deps } = fakes(happy);
    const nextRuns = await installSchedule(ctx, deps);
    expect(nextRuns[0]).toContain("Sat 2026-10-03 03:00:00 UTC");
    expect(nextRuns[1]).toContain("Sat 2026-10-03 04:00:00 UTC");
  });
});

describe("enable-linger is never run (criterion 6)", () => {
  test("the sequence never executes it", async () => {
    const { deps, calls } = fakes(happy);
    await installSchedule(ctx, deps);
    expect(calls.some((call) => call.includes("enable-linger"))).toBe(false);
  });
});
