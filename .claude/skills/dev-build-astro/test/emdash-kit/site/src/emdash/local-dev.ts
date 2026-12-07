/**
 * Local EmDash dev runner (deploy-runtime S10).
 * Copied into consumer projects at src/emdash/local-dev.ts.
 * renderLocalWranglerConfig is pure: it describes a wrangler config whose
 * bindings keep the deployed names (DB, SESSION, MEDIA, IMAGES, EMAIL) but
 * point at local-only resources derived from localId, and whose
 * EMDASH_SITE_URL is the local origin — so sitemap, robots, admin redirect
 * and _image links name the chosen host (127.0.0.1 by default) while
 * wrangler.jsonc stays deployed.
 * startLocalEmDash is the effectful half: it writes that config under
 * <projectPath>/.emdash/ (gitignored) and runs astro dev against it.
 */

import { spawnSync } from "node:child_process";
import { closeSync, existsSync, openSync, readFileSync } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import { createConnection, createServer } from "node:net";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export interface LocalWranglerConfig {
  name: string;
  main: string;
  compatibility_date: string;
  compatibility_flags: string[];
  d1_databases: Array<{ binding: string; database_name: string; database_id: string }>;
  kv_namespaces: Array<{ binding: string; id: string }>;
  r2_buckets: Array<{ binding: string; bucket_name: string }>;
  images: { binding: string };
  send_email: Array<{ name: string }>;
  vars: { EMDASH_SITE_URL: string };
}

/**
 * emdash@1.0.1 requires nodejs_compat only: api/public-url.ts reads
 * process.env.EMDASH_SITE_URL, which the nodejs_compat flag populates from
 * vars on post-2025-04-01 compatibility dates (no
 * nodejs_compat_populate_process_env flag needed). Binding names match
 * dev-cf-workers-deploy's EMDASH_REQUIRED_BINDINGS and main is the kit
 * worker at ../src/worker.ts relative to .emdash/.
 */
export function renderLocalWranglerConfig(input: {
  localId: string;
  port: number;
  host?: string;
}): LocalWranglerConfig {
  const { localId, port, host = "127.0.0.1" } = input;
  return {
    name: localId,
    main: "../src/worker.ts",
    compatibility_date: "2026-09-01",
    compatibility_flags: ["nodejs_compat"],
    d1_databases: [{ binding: "DB", database_name: localId, database_id: localId }],
    kv_namespaces: [{ binding: "SESSION", id: localId }],
    r2_buckets: [{ binding: "MEDIA", bucket_name: `${localId}-media` }],
    images: { binding: "IMAGES" },
    send_email: [{ name: "EMAIL" }],
    vars: { EMDASH_SITE_URL: `http://${host}:${port}` },
  };
}

export interface LocalEmDash {
  origin: string;
  stop: () => Promise<void>;
}

/**
 * Default start deadline, sized from a measured cold start of the emdash-kit
 * fixture under CPUQuota=15% (see the emdash-start-deadline leaf report).
 */
export const LOCAL_EMDASH_START_DEADLINE_MS = 240_000;

interface DevLock {
  pid: number;
  port: number;
}

async function readDevLock(lockPath: string): Promise<DevLock | null> {
  try {
    const lock = JSON.parse(await readFile(lockPath, "utf8")) as DevLock;
    if (!Number.isSafeInteger(lock.pid) || lock.pid <= 0 || !Number.isSafeInteger(lock.port)) return null;
    return lock;
  } catch (error: unknown) {
    // Astro can remove the old lock or expose an incomplete write while starting.
    if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function sameProcessGroup(pid: number, processGroup: number, lockPath: string): boolean {
  const info = spawnSync("ps", ["-o", "pgid=", "-p", String(pid)], { encoding: "utf8" });
  const group: string = info.stdout.trim();
  const stderr: string = info.stderr;
  if (info.status === 1 && group === "" && stderr === "") return false;
  if (info.status !== 0) throw new Error(`ps exited ${info.status} checking Astro PID ${pid} from ${lockPath}: ${stderr}`);
  return group === String(processGroup);
}

async function ownsDevLock(lockPath: string, port: number, processGroup: number): Promise<boolean> {
  const lock = await readDevLock(lockPath);
  if (lock === null || lock.port !== port) return false;
  return sameProcessGroup(lock.pid, processGroup, lockPath);
}

/** An ephemeral loopback port, probed and released. Callers treat it as a preference, never a guarantee. */
function probeFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("listen(0) returned no port")));
        return;
      }
      const port: number = address.port;
      probe.close(() => resolve(port));
    });
  });
}

function hasLiveGroupMembers(processGroup: number): boolean {
  const info = spawnSync("ps", ["-A", "-o", "pgid=", "-o", "stat="], { encoding: "utf8" });
  if (info.error) throw info.error;
  if (info.status !== 0) {
    throw new Error(`ps exited ${info.status} checking process group ${processGroup}: ${info.stderr}`);
  }
  const group: string = String(processGroup);
  return info.stdout.trim().split("\n").some((line: string): boolean => {
    const [pgid, state]: string[] = line.trim().split(/\s+/);
    return pgid === group && !/^[ZX]/.test(state);
  });
}

function accepts(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function answersHttp(port: number): Promise<boolean> {
  try {
    await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(5000) });
    return true;
  } catch {
    return false;
  }
}

/**
 * Writes .emdash/wrangler.local.jsonc, then spawns "astro dev --force" bound to
 * 127.0.0.1:<port> in its own process group with ASTRO_DEV_BACKGROUND=1 (so
 * Astro neither re-enters its 30 s background launcher under an agent nor
 * loses its lock for "astro dev stop"/"status"), EMDASH_LOCAL_WRANGLER_CONFIG
 * pointing at that file, SITE and EMDASH_SITE_URL set to the local origin, and
 * its output in .astro/dev.log. --force makes Astro stop a server its lock
 * names before starting. Resolves once this child's lock names the requested
 * port and 127.0.0.1:<port> accepts a connection.
 * If the child exits first or deadlineMs passes, kills the process group,
 * removes the config file and throws naming the command, project path,
 * origin, exit code or deadline, and .astro/dev.log. stop() runs
 * "astro dev stop" and removes the config file.
 */
export async function startLocalEmDash(input: {
  projectPath: string;
  port: number;
  localId: string;
  host?: string;
  deadlineMs?: number;
}): Promise<LocalEmDash> {
  // K1 refusal: refuse before any file write or spawn when a test run is in
  // effect (verify-scoped-collapse). Checked first so no .emdash/ or .astro/
  // mutation happens under the flag.
  if (process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER === "1") {
    throw new Error("refused: startLocalEmDash under TAMDOMA_REFUSE_BUILD_BOOT_BROWSER");
  }
  const { projectPath, localId, host = "127.0.0.1", deadlineMs = LOCAL_EMDASH_START_DEADLINE_MS } = input;
  const emdashDir = join(projectPath, ".emdash");
  const configPath = join(emdashDir, "wrangler.local.jsonc");
  const astroDir: string = join(projectPath, ".astro");
  const logPath: string = join(astroDir, "dev.log");
  const lockPath: string = join(astroDir, "dev.json");
  await mkdir(emdashDir, { recursive: true });
  await mkdir(astroDir, { recursive: true });
  // Every probed port races its winner: astro dev answers an occupied port by
  // silently incrementing to the next free one (vite's httpServerStart), and
  // a lock naming the actual bound port then never matches the requested one,
  // so waiting on it hits the deadline no matter how long it is. One retry on
  // a freshly probed port removes the class: the port parameter is a
  // preference and the resolved origin carries the port that listened.
  let port: number = input.port;
  for (let attempt = 0; attempt < 2; attempt++) {
    const origin = `http://${host}:${port}`;
    await Bun.write(
      configPath,
      JSON.stringify(renderLocalWranglerConfig({ localId, port, host }), null, 2) + "\n",
    );
    const command = ["bunx", "astro", "dev", "--force", "--host", "127.0.0.1", "--port", String(port)];
    const logFd = openSync(logPath, attempt === 0 ? "w" : "a");
    let proc: Bun.Subprocess;
    try {
      proc = Bun.spawn(command, {
        cwd: projectPath,
        env: {
          ...process.env,
          ASTRO_DEV_BACKGROUND: "1",
          EMDASH_LOCAL_WRANGLER_CONFIG: configPath,
          SITE: origin,
          EMDASH_SITE_URL: origin,
        },
        stdin: "ignore",
        stdout: logFd,
        stderr: logFd,
        detached: true,
      });
    } finally {
      closeSync(logFd);
    }
    proc.unref();
    const stopChild = async (): Promise<void> => {
      try {
        process.kill(-proc.pid, "SIGKILL");
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
      }
      await proc.exited;
      // The launcher can exit before its descendants, and zombies still have a PGID.
      while (hasLiveGroupMembers(proc.pid)) await sleep(20);
      await rm(configPath, { force: true });
    };
    const deadline = Date.now() + deadlineMs;
    let collided = false;
    try {
      while (proc.exitCode === null && Date.now() < deadline) {
        if (await ownsDevLock(lockPath, port, proc.pid) && await accepts(port)) {
          return {
            origin,
            stop: async (): Promise<void> => {
              const stop = Bun.spawnSync(["bunx", "astro", "dev", "stop"], { cwd: projectPath });
              if (!stop.success) {
                throw new Error(`astro dev stop exited ${stop.exitCode}`);
              }
              await rm(configPath, { force: true });
            },
          };
        }
        const lock = await readDevLock(lockPath);
        if (lock !== null && lock.port !== port && sameProcessGroup(lock.pid, proc.pid, lockPath)) {
          collided = true;
          break;
        }
        await sleep(200);
      }
    } catch (error: unknown) {
      await stopChild();
      throw error;
    }
    const exitCode: number | null = proc.exitCode;
    await stopChild();
    if (collided && attempt === 0) {
      port = await probeFreePort();
      continue;
    }
    const reason: string =
      exitCode === null
        ? `reached its ${deadlineMs} ms deadline`
        : collided
          ? `lost port ${port} to a concurrent listener twice`
          : `exited ${exitCode}`;
    // The project's scratch dirs are usually deleted by the caller right after
    // this throw, so the log path alone is dead evidence; carry the tail in
    // the message itself.
    const tail: string = existsSync(logPath) ? readFileSync(logPath, "utf8").slice(-3000).trim() : "";
    throw new Error(`${command.join(" ")} ${reason} in ${projectPath} before ${origin} listened; see ${logPath}${tail === "" ? "" : `\ndev.log tail:\n${tail}`}`);
  }
  throw new Error("unreachable: startLocalEmDash attempts exhausted");
}

/**
 * Production-build twin of startLocalEmDash (production-compare D1). Writes
 * .emdash/wrangler.local.jsonc for the origin, runs "bunx astro build" with
 * cwd the project and SITE plus EMDASH_LOCAL_WRANGLER_CONFIG in the build
 * env so the kit emits a local-binding dist/server/wrangler.json, then
 * spawns "bunx wrangler dev -c dist/server/wrangler.json --local" in its own
 * process group bound to 127.0.0.1:<port> with build output plus wrangler
 * output in .emdash/wrangler-dev.log and state persisted under
 * <project>/.wrangler/state (the same d1/kv/r2 state fill-local seeds).
 * Resolves once 127.0.0.1:<port> accepts a connection and answers any HTTP
 * status. If the build exits non-zero or the deadline passes, kills the
 * process group, removes the config file and throws naming the command,
 * project path, origin, exit code or deadline, and the log path. stop()
 * kills the process group and removes the config file.
 */
export async function startProductionEmDash(input: {
  projectPath: string;
  port: number;
  localId: string;
  host?: string;
  deadlineMs?: number;
}): Promise<LocalEmDash> {
  if (process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER === "1") {
    throw new Error("refused: startProductionEmDash under TAMDOMA_REFUSE_BUILD_BOOT_BROWSER");
  }
  const { projectPath, port, localId, host = "127.0.0.1", deadlineMs = LOCAL_EMDASH_START_DEADLINE_MS } = input;
  const origin = `http://${host}:${port}`;
  const emdashDir = join(projectPath, ".emdash");
  const configPath = join(emdashDir, "wrangler.local.jsonc");
  const logPath: string = join(emdashDir, "wrangler-dev.log");
  await mkdir(emdashDir, { recursive: true });
  await Bun.write(
    configPath,
    JSON.stringify(renderLocalWranglerConfig({ localId, port, host }), null, 2) + "\n",
  );
  const buildCommand = ["bunx", "astro", "build"];
  const build = Bun.spawnSync(buildCommand, {
    cwd: projectPath,
    env: {
      ...process.env,
      // A production build must not inherit NODE_ENV=test (bun test sets it):
      // vite reads it as development mode and svelte compiles dev metadata
      // (filename vectors, locator tuples) into the island chunks, so the
      // same source emits different bytes than the static production build.
      NODE_ENV: "production",
      SITE: origin,
      EMDASH_LOCAL_WRANGLER_CONFIG: configPath,
    },
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  await Bun.write(logPath, Buffer.concat([build.stdout, build.stderr]));
  if (!build.success) {
    await rm(configPath, { force: true });
    // The fixture's scratch root is deleted right after this throw, so the
    // log path alone is a dead reference in the flake record — embed the
    // tail like startLocalEmDash does for .astro/dev.log.
    const tail: string = Buffer.concat([build.stdout, build.stderr]).toString("utf8").slice(-3000).trim();
    throw new Error(
      `${buildCommand.join(" ")} exited ${build.exitCode} in ${projectPath} for ${origin}; see ${logPath}${tail === "" ? "" : `
build log tail:
${tail}`}`,
    );
  }
  const command = [
    "bunx",
    "wrangler",
    "dev",
    "-c",
    "dist/server/wrangler.json",
    "--local",
    "--ip",
    "127.0.0.1",
    "--port",
    String(port),
    "--persist-to",
    join(projectPath, ".wrangler", "state"),
    "--inspector-port",
    "0",
  ];
  // The port cannot change on a collision: the production build above baked
  // this origin into canonicals and asset URLs, and wrangler dev answers an
  // occupied port with an immediate nonzero exit, never an increment. An
  // early exit is therefore either deterministic (a real listener owns the
  // port or the build broke) or transient (the port probe winner died, or a
  // restart's predecessor is still unwinding); one retry on the same port
  // resolves the transient half while the deterministic half still fails.
  let lastExit: number | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const logFd = openSync(logPath, "a");
    let proc: Bun.Subprocess;
    try {
      proc = Bun.spawn(command, {
        cwd: projectPath,
        stdin: "ignore",
        stdout: logFd,
        stderr: logFd,
        detached: true,
      });
    } finally {
      closeSync(logFd);
    }
    proc.unref();
    const stopChild = async (): Promise<void> => {
      try {
        process.kill(-proc.pid, "SIGKILL");
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
      }
      await proc.exited;
      // The launcher can exit before its descendants, and zombies still have a PGID.
      while (hasLiveGroupMembers(proc.pid)) await sleep(20);
    };
    const deadline = Date.now() + deadlineMs;
    try {
      while (proc.exitCode === null && Date.now() < deadline) {
        if (await accepts(port) && await answersHttp(port)) {
          return {
            origin,
            stop: async (): Promise<void> => {
              await stopChild();
              await rm(configPath, { force: true });
            },
          };
        }
        await sleep(200);
      }
    } catch (error: unknown) {
      await stopChild();
      await rm(configPath, { force: true });
      throw error;
    }
    lastExit = proc.exitCode;
    await stopChild();
    if (lastExit !== null && attempt === 0) {
      await sleep(1000);
      continue;
    }
    const reason: string = lastExit === null ? `reached its ${deadlineMs} ms deadline` : `exited ${lastExit}`;
    // The project's scratch dirs are usually deleted by the caller right after
    // this throw, so the log path alone is dead evidence; carry the tail in
    // the message itself.
    const tail: string = existsSync(logPath) ? readFileSync(logPath, "utf8").slice(-3000).trim() : "";
    await rm(configPath, { force: true });
    throw new Error(`${command.join(" ")} ${reason} in ${projectPath} before ${origin} listened; see ${logPath}${tail === "" ? "" : `\nwrangler-dev.log tail:\n${tail}`}`);
  }
  throw new Error("unreachable: startProductionEmDash attempts exhausted");
}
