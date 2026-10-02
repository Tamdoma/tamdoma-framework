#!/usr/bin/env bun

import { mkdir, writeFile } from "fs/promises";
import { homedir, userInfo } from "os";
import path from "path";
import { parseArgs } from "util";
import { FleetHalt } from "./libraries/halt";

export type UnitContext = { consumerRepo: string; fleetPath: string; bunPath: string };

export type ScheduleDeps = {
  user: string;
  unitDir: string;
  exec: (cmd: string[]) => Promise<string>;
  writeFile: (filePath: string, content: string) => Promise<void>;
};

export class ScheduleInstallError extends Error {
  readonly context: Record<string, string>;

  constructor(message: string, context: Record<string, string>) {
    super(message);
    this.name = "ScheduleInstallError";
    this.context = context;
  }
}

const SERVICE = "emdash-fleet-backup.service";
const TIMER = "emdash-fleet-backup.timer";

export const checkLinger = (loginctlOutput: string): void => {
  if (loginctlOutput.trim() !== "Linger=yes") {
    throw new FleetHalt(
      "FLEET_LINGER_OFF",
      "systemd user timers stop at logout without Linger. Operator step, run once as the operator: loginctl enable-linger <user>",
      { loginctl_output: loginctlOutput.trim() },
    );
  }
};

export const renderTimer = (): string =>
  `[Unit]
Description=Daily EmDash fleet backup

[Timer]
OnCalendar=*-*-* 03:00:00 UTC
Persistent=true

[Install]
WantedBy=timers.target
`;

export const renderService = (ctx: UnitContext): string =>
  `[Unit]
Description=EmDash fleet backup

[Service]
Type=oneshot
WorkingDirectory=${ctx.consumerRepo}
ExecStart=${ctx.bunPath} ${ctx.consumerRepo}/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet ${ctx.fleetPath}
`;

export const FLEET_UNITS: ReadonlyArray<{ filename: string; render: (ctx: UnitContext) => string }> = [
  { filename: SERVICE, render: renderService },
  { filename: TIMER, render: renderTimer },
];

const parseProperties = (output: string): Record<string, string> =>
  Object.fromEntries(
    output
      .split("\n")
      .filter((line) => line.includes("="))
      .map((line): [string, string] => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
  );

const requireNextRun = (listing: string): string => {
  const line = listing.split("\n").find((candidate) => candidate.includes(TIMER));
  if (line === undefined) {
    throw new ScheduleInstallError(`list-timers does not show ${TIMER}`, { listing });
  }
  if (/^\s*(-|n\/a)(\s|$)/.test(line)) {
    throw new ScheduleInstallError(`${TIMER} has no next run`, { listing });
  }
  return line.trim();
};

export const installSchedule = async (ctx: UnitContext, deps: ScheduleDeps): Promise<string> => {
  checkLinger(await deps.exec(["loginctl", "show-user", deps.user, "-p", "Linger"]));
  for (const unit of FLEET_UNITS) {
    await deps.writeFile(path.join(deps.unitDir, unit.filename), unit.render(ctx));
  }
  await deps.exec(["systemctl", "--user", "daemon-reload"]);
  await deps.exec(["systemctl", "--user", "enable", "--now", TIMER]);
  const nextRun = requireNextRun(await deps.exec(["systemctl", "--user", "list-timers", TIMER]));
  await deps.exec(["systemctl", "--user", "start", SERVICE]);
  const shown = await deps.exec(["systemctl", "--user", "show", SERVICE, "-p", "Result", "-p", "ExecMainStatus"]);
  const { Result, ExecMainStatus } = parseProperties(shown);
  if (Result !== "success" || ExecMainStatus !== "0") {
    throw new ScheduleInstallError(
      `${SERVICE} run failed: Result=${Result} ExecMainStatus=${ExecMainStatus}`,
      { show_output: shown },
    );
  }
  return nextRun;
};

const spawnExec = async (cmd: string[], cwd?: string): Promise<string> => {
  const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe", cwd });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) {
    throw new ScheduleInstallError(`command failed: ${cmd.join(" ")}`, { exit_code: String(exitCode), stdout, stderr });
  }
  return stdout;
};

if (import.meta.main) {
  const { values } = parseArgs({ options: { fleet: { type: "string" } } });
  if (values.fleet === undefined || !path.isAbsolute(values.fleet)) {
    throw new ScheduleInstallError("--fleet <absolute path> is required", { fleet: String(values.fleet) });
  }
  const consumerRepo = (await spawnExec(["git", "rev-parse", "--show-toplevel"], import.meta.dir)).trim();
  const nextRun = await installSchedule(
    { consumerRepo, fleetPath: values.fleet, bunPath: process.execPath },
    {
      user: userInfo().username,
      unitDir: path.join(homedir(), ".config", "systemd", "user"),
      exec: spawnExec,
      writeFile: async (filePath, content) => {
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, content);
      },
    },
  );
  console.log(`emdash-fleet-backup timer installed and verified, ${nextRun}`);
}
