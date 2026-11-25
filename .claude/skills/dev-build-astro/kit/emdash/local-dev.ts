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
import { closeSync, openSync } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import { createConnection } from "node:net";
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

async function ownsDevLock(lockPath: string, port: number, processGroup: number): Promise<boolean> {
  let lock: { pid: number; port: number } | null;
  try {
    lock = JSON.parse(await readFile(lockPath, "utf8"));
  } catch (error: unknown) {
    // Astro can remove the old lock or expose an incomplete write while starting.
    if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
  if (lock?.port !== port || !Number.isSafeInteger(lock.pid) || lock.pid <= 0) return false;

  const info = spawnSync("ps", ["-o", "pgid=", "-p", String(lock.pid)], { encoding: "utf8" });
  const group: string = info.stdout.trim();
  const stderr: string = info.stderr;
  if (info.status === 1 && group === "" && stderr === "") return false;
  if (info.status !== 0) throw new Error(`ps exited ${info.status} checking Astro PID ${lock.pid} from ${lockPath}: ${stderr}`);
  return group === String(processGroup);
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
  const { projectPath, port, localId, host = "127.0.0.1", deadlineMs = LOCAL_EMDASH_START_DEADLINE_MS } = input;
  const origin = `http://${host}:${port}`;
  const emdashDir = join(projectPath, ".emdash");
  const configPath = join(emdashDir, "wrangler.local.jsonc");
  const astroDir: string = join(projectPath, ".astro");
  const logPath: string = join(astroDir, "dev.log");
  const lockPath: string = join(astroDir, "dev.json");
  await mkdir(emdashDir, { recursive: true });
  await mkdir(astroDir, { recursive: true });
  await Bun.write(
    configPath,
    JSON.stringify(renderLocalWranglerConfig({ localId, port, host }), null, 2) + "\n",
  );
  const command = ["bunx", "astro", "dev", "--force", "--host", "127.0.0.1", "--port", String(port)];
  const logFd = openSync(logPath, "w");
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
      await sleep(200);
    }
  } catch (error: unknown) {
    await stopChild();
    throw error;
  }
  const exitCode: number | null = proc.exitCode;
  await stopChild();
  const reason: string = exitCode === null ? `reached its ${deadlineMs} ms deadline` : `exited ${exitCode}`;
  throw new Error(`${command.join(" ")} ${reason} in ${projectPath} before ${origin} listened; see ${logPath}`);
}
