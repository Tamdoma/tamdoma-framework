import { describe, expect, test } from "bun:test";
import { readFile } from "fs/promises";
import { FleetHalt } from "../scripts/libraries/halt";
import {
  FLEET_UNITS,
  checkLinger,
  installSchedule,
  renderService,
  renderTimer,
  type ScheduleDeps,
  type UnitContext,
} from "../scripts/run-schedule-install";

const ctx: UnitContext = { consumerRepo: "/repo/consumer", fleetPath: "/home/op/emdash-fleet.yaml", bunPath: "/usr/bin/bun" };
const UNIT_DIR = "/fake-home/.config/systemd/user";
const TIMER_LISTING = [
  "NEXT                        LEFT     LAST PASSED UNIT                      ACTIVATES",
  "Sat 2026-10-03 03:00:00 UTC 5h 2min  -    -      emdash-fleet-backup.timer emdash-fleet-backup.service",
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
  "loginctl show-user op -p Linger": "Linger=yes\n",
  "systemctl --user list-timers emdash-fleet-backup.timer": TIMER_LISTING,
  "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus": SHOW_OK,
};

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
      "ExecStart=/usr/bin/bun /repo/consumer/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet /home/op/emdash-fleet.yaml",
    );
    expect(service).toContain("WorkingDirectory=/repo/consumer");
    expect(service).toContain("Type=oneshot");
  });
});

describe("FLEET_UNITS (criterion 4)", () => {
  test("holds the service and the timer", () => {
    expect(FLEET_UNITS.map((unit) => unit.filename)).toEqual(["emdash-fleet-backup.service", "emdash-fleet-backup.timer"]);
    expect(FLEET_UNITS[0].render(ctx)).toBe(renderService(ctx));
    expect(FLEET_UNITS[1].render(ctx)).toBe(renderTimer());
  });
  test("the installer writes every entry of the list", async () => {
    const { deps, writes } = fakes(happy);
    await installSchedule(ctx, deps);
    expect(writes.map((write) => write.path)).toEqual(FLEET_UNITS.map((unit) => `${UNIT_DIR}/${unit.filename}`));
  });
});

describe("installSchedule (criterion 5)", () => {
  test("runs the full sequence in order", async () => {
    const { deps, calls } = fakes(happy);
    await installSchedule(ctx, deps);
    expect(calls).toEqual([
      "loginctl show-user op -p Linger",
      `write ${UNIT_DIR}/emdash-fleet-backup.service`,
      `write ${UNIT_DIR}/emdash-fleet-backup.timer`,
      "systemctl --user daemon-reload",
      "systemctl --user enable --now emdash-fleet-backup.timer",
      "systemctl --user list-timers emdash-fleet-backup.timer",
      "systemctl --user start emdash-fleet-backup.service",
      "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus",
    ]);
  });
  test("Linger=no halts before any write or systemctl call", async () => {
    const { deps, calls, writes } = fakes({ ...happy, "loginctl show-user op -p Linger": "Linger=no\n" });
    await expect(installSchedule(ctx, deps)).rejects.toMatchObject({ code: "FLEET_LINGER_OFF" });
    expect(writes).toEqual([]);
    expect(calls).toEqual(["loginctl show-user op -p Linger"]);
  });
  test("Result=failed fails the install", async () => {
    const { deps } = fakes({
      ...happy,
      "systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus": "Result=exit-code\nExecMainStatus=1\n",
    });
    await expect(installSchedule(ctx, deps)).rejects.toThrow("Result=exit-code");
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
  test("returns the timer's next run line", async () => {
    const { deps } = fakes(happy);
    expect(await installSchedule(ctx, deps)).toContain("Sat 2026-10-03 03:00:00 UTC");
  });
});

describe("enable-linger is never run (criterion 6)", () => {
  test("the sequence never executes it", async () => {
    const { deps, calls } = fakes(happy);
    await installSchedule(ctx, deps);
    expect(calls.some((call) => call.includes("enable-linger"))).toBe(false);
  });
  test("the script source never builds an enable-linger command", async () => {
    const source = await readFile(new URL("../scripts/run-schedule-install.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/\[\s*"loginctl"\s*,\s*"enable-linger"/);
    expect(source.match(/enable-linger/g)?.length).toBe(1);
  });
});
