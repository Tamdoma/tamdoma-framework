#!/usr/bin/env bun

import { mkdir, writeFile } from "fs/promises";
import { homedir, userInfo } from "os";
import path from "path";
import { parseArgs } from "util";
import { FleetHalt } from "./libraries/halt";

export type UnitContext = { consumerRepo: string; fleetPath: string; bunPath: string; unitPath: string };

export type ScheduleDeps = {
  user: string;
  unitDir: string;
  exec: (cmd: string[], env?: Record<string, string>) => Promise<string>;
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

// systemd quoting: a quoted ExecStart argument escapes \\ as \\\\, " as \\" and
// % as %%; the : prefix keeps $ literal. WorkingDirectory takes the raw path
// with %% only. Environment assignments are one quoted string with the same
// escapes.
const quoteExecArg = (arg: string): string => `"${arg.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("%", "%%")}"`;
const pathDirective = (value: string): string => value.replaceAll("%", "%%");
const envAssignment = (value: string): string => value.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("%", "%%");

const renderFleetService = (ctx: UnitContext, description: string, script: string): string =>
  `[Unit]
Description=${description}

[Service]
Type=oneshot
WorkingDirectory=${pathDirective(ctx.consumerRepo)}
Environment="PATH=${envAssignment(ctx.unitPath)}"
ExecStart=:${[ctx.bunPath, `${ctx.consumerRepo}/.claude/skills/admin-emdash-fleet/scripts/${script}`, "--fleet", ctx.fleetPath].map(quoteExecArg).join(" ")}
`;

export const renderService = (ctx: UnitContext): string => renderFleetService(ctx, "EmDash fleet backup", "run-backup.ts");

export const renderHealthTimer = (): string =>
  `[Unit]
Description=Hourly EmDash fleet health checks

[Timer]
OnCalendar=hourly UTC
Persistent=true

[Install]
WantedBy=timers.target
`;

export const renderHealthService = (ctx: UnitContext): string => renderFleetService(ctx, "EmDash fleet health checks", "run-health.ts");

export type FleetUnit = {
  timer: string;
  service: string;
  renderService: (ctx: UnitContext) => string;
  renderTimer: () => string;
};

export const FLEET_UNITS: ReadonlyArray<FleetUnit> = [
  { timer: "emdash-fleet-backup.timer", service: "emdash-fleet-backup.service", renderService, renderTimer },
  { timer: "emdash-fleet-health.timer", service: "emdash-fleet-health.service", renderService: renderHealthService, renderTimer: renderHealthTimer },
];

const parseProperties = (output: string): Record<string, string> =>
  Object.fromEntries(
    output
      .split("\n")
      .filter((line) => line.includes("="))
      .map((line): [string, string] => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
  );

const requireNextRun = (listing: string, timer: string): string => {
  const line = listing.split("\n").find((candidate) => candidate.includes(timer));
  if (line === undefined) {
    throw new ScheduleInstallError(`list-timers does not show ${timer}`, { listing });
  }
  if (/^\s*(-|n\/a)(\s|$)/.test(line)) {
    throw new ScheduleInstallError(`${timer} has no next run`, { listing });
  }
  return line.trim();
};

// Bun cannot load a script under a path holding a backslash, so both fleet
// paths are refused before any install step. The unit's tools must resolve
// from the captured PATH the service will run under, checked before writes.
const REQUIRED_TOOLS = ["bun", "node", "python3", "git"] as const;

const checkUnitPaths = (ctx: UnitContext): void => {
  for (const [name, value] of Object.entries({ consumerRepo: ctx.consumerRepo, fleetPath: ctx.fleetPath })) {
    if (value.includes("\\")) {
      throw new ScheduleInstallError(`${name} contains a backslash and cannot host a runnable unit: ${value}`, { [name]: value });
    }
  }
};

const checkUnitTools = async (ctx: UnitContext, deps: ScheduleDeps): Promise<void> => {
  for (const tool of REQUIRED_TOOLS) {
    try {
      await deps.exec(["which", tool], { PATH: ctx.unitPath });
    } catch (error) {
      throw new ScheduleInstallError(`${tool} does not resolve on the captured PATH`, {
        tool,
        unit_path: ctx.unitPath,
        cause: error instanceof Error ? error.message : String(error),
      });
    }
  }
};

export const installSchedule = async (ctx: UnitContext, deps: ScheduleDeps): Promise<string[]> => {
  checkUnitPaths(ctx);
  await checkUnitTools(ctx, deps);
  checkLinger(await deps.exec(["loginctl", "show-user", deps.user, "-p", "Linger"]));
  for (const unit of FLEET_UNITS) {
    await deps.writeFile(path.join(deps.unitDir, unit.service), unit.renderService(ctx));
    await deps.writeFile(path.join(deps.unitDir, unit.timer), unit.renderTimer());
  }
  await deps.exec(["systemctl", "--user", "daemon-reload"]);
  for (const unit of FLEET_UNITS) {
    await deps.exec(["systemctl", "--user", "start", unit.service]);
    const shown = await deps.exec(["systemctl", "--user", "show", unit.service, "-p", "Result", "-p", "ExecMainStatus"]);
    const { Result, ExecMainStatus } = parseProperties(shown);
    if (Result !== "success" || ExecMainStatus !== "0") {
      throw new ScheduleInstallError(
        `${unit.service} run failed: Result=${Result} ExecMainStatus=${ExecMainStatus}`,
        { show_output: shown },
      );
    }
  }
  const nextRuns: string[] = [];
  for (const unit of FLEET_UNITS) {
    await deps.exec(["systemctl", "--user", "enable", "--now", unit.timer]);
    nextRuns.push(requireNextRun(await deps.exec(["systemctl", "--user", "list-timers", unit.timer]), unit.timer));
  }
  return nextRuns;
};

const spawnExec = async (cmd: string[], env?: Record<string, string>): Promise<string> => {
  const proc = Bun.spawn({ cmd, env, stdout: "pipe", stderr: "pipe" });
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
  const consumerProc = Bun.spawn({ cmd: ["git", "rev-parse", "--show-toplevel"], cwd: import.meta.dir, stdout: "pipe", stderr: "pipe" });
  const [consumerOut, consumerErr, consumerCode] = await Promise.all([
    new Response(consumerProc.stdout).text(),
    new Response(consumerProc.stderr).text(),
    consumerProc.exited,
  ]);
  if (consumerCode !== 0) {
    throw new ScheduleInstallError("command failed: git rev-parse --show-toplevel", { exit_code: String(consumerCode), stdout: consumerOut, stderr: consumerErr });
  }
  const consumerRepo = consumerOut.trim();
  const bunDir = path.dirname(process.execPath);
  const unitPath = [bunDir, ...(process.env.PATH ?? "").split(":").filter((dir) => dir !== "" && dir !== bunDir)].join(":");
  const nextRuns = await installSchedule(
    { consumerRepo, fleetPath: values.fleet, bunPath: process.execPath, unitPath },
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
  console.log(`fleet timers installed and verified: ${nextRuns.join("; ")}`);
}
