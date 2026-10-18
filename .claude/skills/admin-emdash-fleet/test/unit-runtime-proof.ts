// Live disposable-unit proof for the unit-runtime leaf, criteria 1 and 2.
// Renders the real renderService/renderHealthService on the checked-out head,
// links them as uniquely named runtime units into the operator's systemd user
// manager, starts them against harmless receiver scripts, and asserts the
// observed argv, cwd and Environment PATH. Then runs cleaned children
// (env -i) carrying the PATH read back from the rendered unit through
// childEnv, and shows the pinned wrangler shebang launch failing by name when
// node is unreachable. Needs a systemd user manager and a network fetch for
// wrangler@4.143.1; exits 1 with a named cause when either is absent.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { childEnv } from "../scripts/run-backup";
import { renderHealthService, renderService, type UnitContext } from "../scripts/run-schedule-install";

const REQUIRED_TOOLS = ["bun", "node", "python3", "git"] as const;

class ProofFailure extends Error {}

const run = async (
  cmd: string[],
  opts: { env?: Record<string, string>; cwd?: string; allowFail?: boolean } = {},
): Promise<{ code: number; stdout: string; stderr: string }> => {
  const proc = Bun.spawn({ cmd, env: opts.env, cwd: opts.cwd, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (code !== 0 && opts.allowFail !== true) throw new ProofFailure(`command failed (${code}): ${cmd.join(" ")}\n${stderr.trim()}`);
  return { code, stdout: stdout.trimEnd(), stderr: stderr.trimEnd() };
};

const which = async (tool: string): Promise<string | null> => {
  const { code, stdout } = await run(["/usr/bin/env", "-i", `PATH=${process.env.PATH ?? ""}`, "which", tool], { allowFail: true });
  return code === 0 ? stdout.trim() : null;
};

const managerUp = async (): Promise<boolean> => (await run(["systemctl", "--user", "list-timers"], { allowFail: true })).code === 0;

const waitFor = async (file: string, name: string): Promise<string> => {
  for (let i = 0; i < 50; i += 1) {
    if (await Bun.file(file).exists()) return readFileSync(file, "utf8");
    if (i === 49) throw new ProofFailure(`${name} produced no output at ${file}`);
    await Bun.sleep(100);
  }
  throw new ProofFailure("unreachable");
};

const property = (output: string, name: string): string => {
  const line = output.split("\n").find((candidate) => candidate.startsWith(`${name}=`));
  if (line === undefined) throw new ProofFailure(`systemctl show lacks ${name}: ${output}`);
  return line.slice(name.length + 1);
};

const scratch = mkdtempSync(path.join(tmpdir(), "unit-runtime-proof-"));
const UNIT_NAMES = [`unit-runtime-${process.pid}-backup.service`, `unit-runtime-${process.pid}-health.service`];
const unitFiles = UNIT_NAMES.map((name) => path.join(scratch, name));

// systemd 262 has no `systemctl unlink`; the runtime link is a plain symlink
// under $XDG_RUNTIME_DIR/systemd/user and is removed directly.
const runtimeLink = (name: string): string =>
  path.join(process.env.XDG_RUNTIME_DIR ?? `/run/user/${process.getuid?.() ?? 1000}`, "systemd", "user", name);

const cleanup = async (): Promise<void> => {
  for (const name of UNIT_NAMES) await run(["systemctl", "--user", "stop", name], { allowFail: true });
  rmSync(scratch, { recursive: true, force: true });
  for (const name of UNIT_NAMES) rmSync(runtimeLink(name), { force: true });
  await run(["systemctl", "--user", "daemon-reload"], { allowFail: true });
};

const main = async (): Promise<void> => {
  if (!(await managerUp())) throw new ProofFailure("no systemd user manager on this host; run this proof where `systemctl --user list-timers` works");

  // Criterion 1 needs space, %, ", $, # and + on repo and fleet paths. Bun can
  // load a script under all six; only a backslash (criterion 3's refusal) is
  // left out.
  const repoPath = path.join(scratch, 'repo space %q "quote" ${FLEET_PROBE} #+/');
  const fleetPath = path.join(scratch, 'fleet space %q "quote" ${FLEET_PROBE} #+/fleet.yaml');
  const scriptRel = ".claude/skills/admin-emdash-fleet/scripts";
  mkdirSync(path.join(repoPath, scriptRel), { recursive: true });
  mkdirSync(path.dirname(fleetPath), { recursive: true });
  writeFileSync(fleetPath, "# harmless receiver fleet file\n");

  const receiver = (outFile: string): string => `await Bun.write(${JSON.stringify(outFile)}, JSON.stringify({ argv: process.argv, cwd: process.cwd(), path: process.env.PATH }));\n`;
  const outFiles = { backup: path.join(scratch, "backup-out.json"), health: path.join(scratch, "health-out.json") };
  const receivers = {
    backup: path.join(repoPath, scriptRel, "run-backup.ts"),
    health: path.join(repoPath, scriptRel, "run-health.ts"),
  };
  writeFileSync(receivers.backup, receiver(outFiles.backup));
  writeFileSync(receivers.health, receiver(outFiles.health));

  const bunDir = path.dirname(process.execPath);
  const unitPath = [bunDir, ...(process.env.PATH ?? "").split(":").filter((dir) => dir !== "" && dir !== bunDir)].join(":");
  const ctx: UnitContext = { consumerRepo: repoPath, fleetPath, bunPath: process.execPath, unitPath };

  writeFileSync(unitFiles[0], renderService(ctx));
  writeFileSync(unitFiles[1], renderHealthService(ctx));

  for (const file of unitFiles) await run(["systemctl", "--user", "link", "--runtime", file]);
  await run(["systemctl", "--user", "daemon-reload"]);

  const expectedArgv = (script: string): string[] => [process.execPath, script, "--fleet", fleetPath];
  for (const [index, name] of UNIT_NAMES.entries()) {
    const kind = index === 0 ? "backup" : "health";
    await run(["systemctl", "--user", "start", name]);
    const observed = JSON.parse(await waitFor(outFiles[kind], name)) as { argv: string[]; cwd: string; path: string };
    const expected = expectedArgv(receivers[kind]);
    if (JSON.stringify(observed.argv) !== JSON.stringify(expected)) {
      throw new ProofFailure(`${name} argv mismatch\nobserved: ${JSON.stringify(observed.argv)}\nexpected: ${JSON.stringify(expected)}`);
    }
    const normalizedRepo = repoPath.replace(/\/+$/, "");
    if (observed.cwd !== normalizedRepo) throw new ProofFailure(`${name} cwd ${observed.cwd} != ${normalizedRepo}`);
    if (observed.path !== unitPath) throw new ProofFailure(`${name} PATH ${observed.path} != ${unitPath}`);

    const shown = await run(["systemctl", "--user", "show", name, "-p", "Environment", "-p", "Result", "-p", "ExecMainStatus"]);
    if (property(shown.stdout, "Result") !== "success" || property(shown.stdout, "ExecMainStatus") !== "0") {
      throw new ProofFailure(`${name} did not finish cleanly: ${shown.stdout}`);
    }
    const environment = property(shown.stdout, "Environment");
    if (environment !== `PATH=${unitPath}`) throw new ProofFailure(`${name} Environment ${environment} != PATH=${unitPath}`);
  }

  // Criterion 2: the PATH on the rendered unit line is read back from the
  // written unit file, then handed to cleaned children through childEnv.
  const renderedPath = readFileSync(unitFiles[0], "utf8").split("\n").find((line) => line.startsWith('Environment="PATH='));
  if (renderedPath === undefined) throw new ProofFailure("rendered backup unit carries no Environment PATH line");
  const capturedPath = renderedPath.slice('Environment="PATH='.length, -1);
  const clean = (extra: Record<string, string> = {}): Record<string, string> => childEnv({ ...process.env, PATH: capturedPath, ...extra });

  // akrogon run-check stubs DBUS_SESSION_BUS_ADDRESS to /nonexistent, which
  // systemd-run --user tries before XDG_RUNTIME_DIR; drop it for these spawns.
  const busEnv = { ...process.env };
  delete busEnv.DBUS_SESSION_BUS_ADDRESS;
  const transient = (args: string[], allowFail = false) =>
    run(
      ["systemd-run", "--user", "--wait", "--pipe", "--collect", "--expand-environment=no", "/usr/bin/env", "-i", ...args],
      { env: busEnv, allowFail },
    );
  for (const tool of REQUIRED_TOOLS) {
    const found = await transient([`PATH=${capturedPath}`, "which", tool], true);
    if (found.code !== 0 || found.stdout.trim() === "") throw new ProofFailure(`env -i child cannot resolve ${tool} on the captured PATH: ${found.stderr}`);
  }

  // Pinned wrangler launch under a PATH that omits node entirely: the shim's
  // /usr/bin/env node shebang fails by name with 127.
  const nodeBin = await which("node");
  if (nodeBin === null) throw new ProofFailure("node is not on the install PATH; cannot prove the omission");
  // A PATH omitting node entirely: an empty scratch dir, so no manager or
  // system directory can reach it. env/which run by absolute path.
  const restricted = path.join(scratch, "nodeless-bin");
  mkdirSync(restricted, { recursive: true });
  if ((await run(["/usr/bin/env", "-i", `PATH=${restricted}`, "/usr/bin/which", "node"], { allowFail: true })).code === 0) {
    throw new ProofFailure(`restricted PATH still resolves node: ${restricted}`);
  }

  const pinFile = readFileSync(new URL("../../dev-cf-workers-deploy/data/wrangler-emdash-version.txt", import.meta.url), "utf8").trim();
  const wranglerRoot = path.join(scratch, "wrangler-pin");
  mkdirSync(wranglerRoot, { recursive: true });
  writeFileSync(path.join(wranglerRoot, "package.json"), JSON.stringify({ name: "wrangler-pin", private: true }));
  const add = await run(["bun", "add", `wrangler@${pinFile}`, "--exact", "--backend=copyfile"], { cwd: wranglerRoot, allowFail: true });
  if (add.code !== 0) throw new ProofFailure(`cannot fetch pinned wrangler ${pinFile}: ${add.stderr}`);
  const wranglerBin = path.join(wranglerRoot, "node_modules", ".bin", "wrangler");
  const version = await run(["/usr/bin/env", "-i", `PATH=${capturedPath}`, wranglerBin, "--version"], { allowFail: true });
  if (version.code !== 0 || !version.stdout.includes(pinFile)) throw new ProofFailure(`wrangler --version on captured PATH: code ${version.code} ${version.stdout}`);
  const denied = await run(["/usr/bin/env", "-i", `PATH=${restricted}`, wranglerBin, "--version"], { allowFail: true });
  if (denied.code !== 127) throw new ProofFailure(`wrangler under node-less PATH exited ${denied.code}, expected 127 by name: ${denied.stderr}`);

  // Cleaned children through the real childEnv, the same environment
  // run-backup and run-health hand to their spawned children: each tool
  // launches --version under env -i carrying only the child's ordinary
  // variables with the unit's PATH, proving a runtime can start without the
  // login environment.
  const launches: ReadonlyArray<readonly [string, string[]]> = [
    ["bun", ["--version"]],
    ["node", ["--version"]],
    ["python3", ["--version"]],
    ["git", ["--version"]],
  ];
  for (const [tool, args] of launches) {
    const launched = await transient([...Object.entries(clean()).map(([key, value]) => `${key}=${value}`), tool, ...args]);
    if (launched.stdout.trim() === "" && launched.stderr.trim() === "") {
      throw new ProofFailure(`childEnv child launched ${tool} but printed nothing`);
    }
  }

  console.log(
    [
      `unit-runtime proof OK`,
      `date: ${new Date().toISOString()}`,
      `repo path: ${repoPath}`,
      `fleet path: ${fleetPath}`,
      `captured PATH: ${capturedPath}`,
      `wrangler pin: ${pinFile} (node-less PATH exit 127)`,
      `units: ${UNIT_NAMES.join(", ")} (stopped and unlinked)`,
    ].join("\n"),
  );
};

process.on("beforeExit", () => rmSync(scratch, { recursive: true, force: true }));

try {
  await main();
  await cleanup();
} catch (error) {
  await cleanup();
  throw error;
}
