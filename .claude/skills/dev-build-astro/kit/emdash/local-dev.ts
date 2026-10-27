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

import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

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
 * Writes .emdash/wrangler.local.jsonc, then spawns "astro dev --background --force"
 * bound to 127.0.0.1:<port> with EMDASH_LOCAL_WRANGLER_CONFIG pointing at
 * that file (the astro config reads it through the cloudflare adapter's
 * configPath) and SITE and EMDASH_SITE_URL set to the local origin. The
 * background launcher replaces any existing project server and exits 0 once it has
 * written its ready lock, so resolving means the server is listening. A
 * non-zero exit removes the config file and throws naming the command,
 * project path, origin, exit code and .astro/dev.log. stop() runs
 * "astro dev stop" to kill the daemonized dev server and removes the
 * config file.
 */
export async function startLocalEmDash(input: {
  projectPath: string;
  port: number;
  localId: string;
  host?: string;
}): Promise<LocalEmDash> {
  const { projectPath, port, localId, host = "127.0.0.1" } = input;
  const origin = `http://${host}:${port}`;
  const emdashDir = join(projectPath, ".emdash");
  const configPath = join(emdashDir, "wrangler.local.jsonc");
  await mkdir(emdashDir, { recursive: true });
  await Bun.write(
    configPath,
    JSON.stringify(renderLocalWranglerConfig({ localId, port, host }), null, 2) + "\n",
  );
  const command = ["bunx", "astro", "dev", "--background", "--force", "--host", "127.0.0.1", "--port", String(port)];
  const proc = Bun.spawn(command, {
    cwd: projectPath,
    env: {
      ...process.env,
      EMDASH_LOCAL_WRANGLER_CONFIG: configPath,
      SITE: origin,
      EMDASH_SITE_URL: origin,
    },
    stdout: "inherit",
    stderr: "inherit",
  });
  const exitCode = await proc.exited;
  if (exitCode !== 0) {
    await rm(configPath, { force: true });
    throw new Error(
      `${command.join(" ")} exited ${exitCode} in ${projectPath} before ${origin} listened; see ${join(projectPath, ".astro", "dev.log")}`,
    );
  }
  return {
    origin,
    stop: async () => {
      const stop = Bun.spawnSync(["bunx", "astro", "dev", "stop"], { cwd: projectPath });
      if (!stop.success) {
        throw new Error(`astro dev stop exited ${stop.exitCode}`);
      }
      await rm(configPath, { force: true });
    },
  };
}
