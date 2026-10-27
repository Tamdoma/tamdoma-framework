import { readFileSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "./index";
import { startLocalEmDash } from "../../../dev-build-astro/kit/emdash/local-dev";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U1 Content Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u1-content.invalid";

const HERE: string = import.meta.dir;
const WRITE_PROFILE: string = path.join(HERE, "..", "..", "scripts", "write-profile.ts");
const BUILD_SEED: string = path.join(HERE, "..", "..", "scripts", "build-seed.ts");
const FILL_LOCAL: string = path.join(HERE, "..", "..", "scripts", "fill-local.ts");

const POLL_TIMEOUT_MS: number = 180000;
const POLL_INTERVAL_MS: number = 2000;

export interface ContentFixture {
  origin: string;
  token: string;
  entryMapPath: string;
  stop: () => Promise<void>;
}

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

async function pollOrigin(origin: string): Promise<void> {
  const deadline: number = Date.now() + POLL_TIMEOUT_MS;
  for (;;) {
    try {
      await fetch(origin + "/");
      return;
    } catch {
      // not up yet
    }
    if (Date.now() > deadline) throw new Error("test server never answered at " + origin);
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function setupContentFixture(opts?: { seedPatch?: (seed: Record<string, unknown>) => void }): Promise<ContentFixture> {
  process.env["TEST_EMDASH_FOOTER_LABEL"] = "U1 Content Footer";
  process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u1-content.invalid";
  const projectDir: string = await copyFixture("fixture", os.tmpdir());
  const scratchRoot: string = path.dirname(projectDir);
  const cleanupOnFail = async (): Promise<void> => {
    await rm(scratchRoot, { recursive: true, force: true });
  };
  const profile: RunResult = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
  ]);
  if (profile.exitCode !== 0) {
    await cleanupOnFail();
    throw new Error("write-profile failed: " + profile.out.slice(-2000));
  }
  const seed: RunResult = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  if (seed.exitCode !== 0) {
    await cleanupOnFail();
    throw new Error("build-seed failed: " + seed.out.slice(-2000));
  }
  if (opts?.seedPatch !== undefined) {
    for (const rel of ["seed/seed.json", ".emdash/seed.json"]) {
      const abs: string = path.join(projectDir, rel);
      const parsed: Record<string, unknown> = JSON.parse(readFileSync(abs, "utf8")) as Record<string, unknown>;
      opts.seedPatch(parsed);
      writeFileSync(abs, JSON.stringify(parsed, null, 2) + "\n");
    }
  }
  const fill: RunResult = run(FILL_LOCAL, ["--project", projectDir]);
  if (fill.exitCode !== 0) {
    await cleanupOnFail();
    throw new Error("fill-local failed: " + fill.out.slice(-2000));
  }
  const port: number = await freePort();
  const server = await startLocalEmDash({ projectPath: projectDir, port, localId: "emdash-src" });
  try {
    await pollOrigin(server.origin);
    const bypassRes: Response = await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1");
    const bypassText: string = await bypassRes.text();
    if (!bypassRes.ok) throw new Error("dev-bypass status " + String(bypassRes.status) + ": " + bypassText.slice(0, 500));
    const bypassParsed: unknown = JSON.parse(bypassText) as unknown;
    if (!isRecord(bypassParsed) || !isRecord(bypassParsed["data"]) || typeof bypassParsed["data"]["token"] !== "string") {
      throw new Error("dev-bypass returned no token");
    }
    const token: string = bypassParsed["data"]["token"] as string;
    if (token === "") throw new Error("dev-bypass returned empty token");
    const entryMapPath: string = path.join(projectDir, "page-entry-map.json");
    const stop = async (): Promise<void> => {
      await server.stop();
      await rm(scratchRoot, { recursive: true, force: true });
    };
    return { origin: server.origin, token, entryMapPath, stop };
  } catch (error: unknown) {
    await server.stop().catch(() => {});
    await cleanupOnFail();
    throw error;
  }
}
