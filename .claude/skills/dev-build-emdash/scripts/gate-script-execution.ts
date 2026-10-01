#!/usr/bin/env bun
/**
 * script-execution gate for converted projects: runs
 * verify-script-execution.js against the running local EmDash site.
 *
 * The gate first probes the verifier without --base-url. A noop verdict
 * (no analytics config or no container) returns 0 with no server. Any
 * other pass, or a missing dist (write-profile moved it to dist-static/),
 * starts the project through kit startLocalEmDash, waits for the origin,
 * runs the verifier with --base-url, then stops the server. Probe
 * failures that a live origin cannot fix (unsupported provider,
 * unresolvable id, missing browser adapter) propagate without starting
 * a server. Run with bun: startLocalEmDash needs Bun globals.
 */

import { spawnSync } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";

const VERIFY_SCRIPT = fileURLToPath(
  new URL("../../dev-build-astro/scripts/verify-script-execution.js", import.meta.url),
);
const DEFAULT_LOCAL_ID = "emdash-src";
const STARTUP_DEADLINE_MS = 120000;
const POLL_INTERVAL_MS = 1500;

interface GateArgs {
  projectPath: string;
  analyticsConfigPath: string;
  browserCorePath: string;
  port: number | undefined;
  localId: string;
}

function usage(): string {
  return "usage: bun gate-script-execution.ts <project> [--analytics-config-path <path>] [--browser-core-path <path>] [--port <n>] [--local-id <id>]";
}

function parseArgs(argv: string[]): GateArgs | undefined {
  let projectPath: string | undefined;
  let analyticsConfigPath = "";
  let browserCorePath = "";
  let port: number | undefined;
  let localId = DEFAULT_LOCAL_ID;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--analytics-config-path") {
      analyticsConfigPath = argv[i + 1] ?? "";
      i++;
    } else if (arg === "--browser-core-path") {
      browserCorePath = argv[i + 1] ?? "";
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
  return { projectPath, analyticsConfigPath, browserCorePath, port, localId };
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

async function waitForOrigin(origin: string): Promise<void> {
  const deadline = Date.now() + STARTUP_DEADLINE_MS;
  for (;;) {
    try {
      await fetch(origin);
      return;
    } catch {
      // Not answering yet.
    }
    if (Date.now() > deadline) {
      throw new Error(`local server at ${origin} did not answer within ${STARTUP_DEADLINE_MS / 1000}s`);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

function verifyArgs(args: GateArgs, baseUrl: string | undefined): string[] {
  const out = [VERIFY_SCRIPT, args.projectPath];
  if (args.analyticsConfigPath !== "") out.push("--analytics-config-path", args.analyticsConfigPath);
  if (args.browserCorePath !== "") out.push("--browser-core-path", args.browserCorePath);
  if (baseUrl !== undefined) out.push("--base-url", baseUrl);
  return out;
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
    probeOut.includes("SCRIPT_EXECUTION_DIST_MISSING") ||
    probeOut.includes("SCRIPT_EXECUTION_NO_HTML");
  if (!needsLive) {
    process.stdout.write(probe.stdout?.toString() ?? "");
    process.stderr.write(probe.stderr?.toString() ?? "");
    return probe.status ?? 1;
  }

  const port = args.port ?? (await freePort());
  const server = await startLocalEmDash({ projectPath: args.projectPath, port, localId: args.localId });
  let exit = 1;
  let stopOk = true;
  try {
    let started = false;
    try {
      await waitForOrigin(server.origin);
      started = true;
    } catch (error) {
      console.error(`GATE_STARTUP_TIMEOUT: ${(error as Error).message}`);
    }
    if (started) {
      console.log(`[gate-script-execution] live origin ${server.origin}`);
      const live = spawnSync(process.execPath, verifyArgs(args, server.origin), { stdio: "inherit" });
      exit = live.status ?? 1;
    }
  } finally {
    try {
      await server.stop();
    } catch (error) {
      console.error(`GATE_STOP_FAILED: ${(error as Error).message}`);
      stopOk = false;
    }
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
