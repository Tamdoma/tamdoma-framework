#!/usr/bin/env bun
/**
 * script-execution gate for converted projects: runs
 * verify-script-execution.js against the running local EmDash site.
 *
 * The gate first probes the verifier without --base-url. A noop verdict
 * (no analytics config or no container) returns 0 with no server. Any
 * other pass, a snapshot script-execution failure, or a build with no HTML,
 * copies the project into a scratch directory beside it and starts the
 * copy through kit startProductionEmDash, waits for the origin,
 * runs the verifier with --base-url, then stops the server. Probe
 * failures that a live origin cannot fix (unsupported provider,
 * unresolvable id, missing browser adapter) propagate without starting
 * a server. Run with bun: startProductionEmDash needs Bun globals
 * (Bun.spawn, Bun.spawnSync, Bun.write).
 *
 * The copy is load-bearing isolation, not an optimization: the helper
 * always rebuilds inside the project, and that rebuild rewrites
 * .build-published.json to the SSR dist/client build (which carries no
 * HTML — the crawled dist-emdash snapshot is what conversion publishes to
 * gates) and clears the client's static asset tree. Run in place it would
 * corrupt the consumer's dist-binding invariants and every later
 * conversion-chain step. Everything except node_modules is copied with
 * real bytes because astro/wrangler rewrite some of those files in place
 * (.build-published.json, .emdash/wrangler.local.jsonc, .wrangler state);
 * node_modules is hardlink-copied because package contents are inputs the
 * build only reads. The scratch must sit beside the project: hardlinks
 * need one filesystem and os.tmpdir() can live elsewhere.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startProductionEmDash } from "../../dev-build-astro/kit/emdash/local-dev";

const VERIFY_SCRIPT = fileURLToPath(
  new URL("../../dev-build-astro/scripts/verify-script-execution.js", import.meta.url),
);
const DEFAULT_LOCAL_ID = "emdash-src";

interface GateArgs {
  projectPath: string;
  analyticsConfigPath: string;
  distRoot: string;
  port: number | undefined;
  localId: string;
}

function usage(): string {
  return "usage: bun gate-script-execution.ts <project> [--analytics-config-path <path>] [--dist-root <path>] [--port <n>] [--local-id <id>]";
}

function parseArgs(argv: string[]): GateArgs | undefined {
  let projectPath: string | undefined;
  let analyticsConfigPath = "";
  let distRoot = "";
  let port: number | undefined;
  let localId = DEFAULT_LOCAL_ID;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--analytics-config-path") {
      analyticsConfigPath = argv[i + 1] ?? "";
      i++;
    } else if (arg === "--dist-root") {
      distRoot = argv[i + 1] ?? "";
      i++;
    } else if (arg === "--port") {
      const raw = argv[i + 1] ?? "";
      port = Number(raw);
      if (!Number.isInteger(port) || port <= 0) return undefined;
      i++;
    } else if (arg === "--local-id") {
      localId = argv[i + 1] ?? DEFAULT_LOCAL_ID;
      i++;
    } else if (!arg.startsWith("--") && projectPath === undefined) {
      projectPath = arg;
    }
  }
  if (projectPath === undefined) return undefined;
  return { projectPath, analyticsConfigPath, distRoot, port, localId };
}

/** Free ephemeral port: bind :0, read the assignment, release it. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("listen(0) returned no port")));
        return;
      }
      const port = address.port;
      probe.close(() => resolve(port));
    });
  });
}

function verifyArgs(args: GateArgs, baseUrl: string | undefined): string[] {
  const out = [VERIFY_SCRIPT, args.projectPath];
  if (args.analyticsConfigPath !== "") out.push("--analytics-config-path", args.analyticsConfigPath);
  if (args.distRoot !== "") out.push("--dist-root", args.distRoot);
  if (baseUrl !== undefined) out.push("--base-url", baseUrl);
  return out;
}

/**
 * Copy the project into <parent>/.gate-script-execution-<pid> for the
 * mutation-heavy production build. Real bytes for everything except
 * node_modules (in-place rewrites must not reach the consumer's files);
 * node_modules is hardlinked (cp -al) so the multi-GB tree costs nothing
 * and any cache rewrites inside it still replace rather than mutate
 * package inputs. Same parent directory keeps the copy on one filesystem.
 */
function copyProjectForBuild(projectPath: string): { root: string; copy: string } {
  const parent = path.dirname(path.resolve(projectPath));
  const root = path.join(parent, `.gate-script-execution-${process.pid}-${Date.now()}`);
  const copy = path.join(root, "project");
  mkdirSync(copy, { recursive: true });
  for (const entry of readdirSync(projectPath)) {
    if (entry === "node_modules") continue;
    const copied = spawnSync("cp", ["-a", path.join(projectPath, entry), path.join(copy, entry)], { encoding: "utf8" });
    if (copied.status !== 0) {
      rmSync(root, { recursive: true, force: true });
      throw new Error(`cp -a ${entry} failed: ${(copied.stderr ?? "").toString().trim()}`);
    }
  }
  const modulesSource = path.join(projectPath, "node_modules");
  if (existsSync(modulesSource)) {
    const linked = spawnSync("cp", ["-al", modulesSource, path.join(copy, "node_modules")], { encoding: "utf8" });
    if (linked.status !== 0) {
      rmSync(root, { recursive: true, force: true });
      throw new Error(`cp -al node_modules failed: ${(linked.stderr ?? "").toString().trim()}`);
    }
  }
  return { root, copy };
}

async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  if (args === undefined) {
    console.error(usage());
    return 2;
  }

  const probe = spawnSync(process.execPath, verifyArgs(args, undefined), {
    encoding: "utf8",
    stdio: "pipe",
  });
  const probeOut = (probe.stdout?.toString() ?? "") + (probe.stderr?.toString() ?? "");
  if (probe.status === 0 && probeOut.includes("noop")) {
    process.stdout.write(probe.stdout?.toString() ?? "");
    return 0;
  }
  const needsLive =
    probe.status === 0 ||
    probeOut.includes("SCRIPT_EXECUTION_FAILED") ||
    probeOut.includes("SCRIPT_EXECUTION_NO_HTML");
  if (!needsLive) {
    process.stdout.write(probe.stdout?.toString() ?? "");
    process.stderr.write(probe.stderr?.toString() ?? "");
    return probe.status ?? 1;
  }

  const port = args.port ?? (await freePort());
  const scratch = copyProjectForBuild(args.projectPath);
  let exit = 1;
  let stopOk = true;
  try {
    const server = await startProductionEmDash({ projectPath: scratch.copy, port, localId: args.localId });
    try {
      console.log(`[gate-script-execution] live origin ${server.origin}`);
      const live = spawnSync(process.execPath, verifyArgs(args, server.origin), { stdio: "inherit" });
      exit = live.status ?? 1;
    } finally {
      try {
        await server.stop();
      } catch (error) {
        console.error(`GATE_STOP_FAILED: ${(error as Error).message}`);
        stopOk = false;
      }
    }
  } finally {
    rmSync(scratch.root, { recursive: true, force: true });
  }
  return stopOk ? exit : 1;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    });
}
