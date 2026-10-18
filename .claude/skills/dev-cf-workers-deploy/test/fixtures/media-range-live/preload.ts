import { mock } from "bun:test";
import * as childProcess from "node:child_process";
import type { SpawnSyncOptionsWithStringEncoding, SpawnSyncReturns } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const realSpawnSync: typeof childProcess.spawnSync = childProcess.spawnSync;
const scenario: "cleanup" | "readiness" = z.enum(["cleanup", "readiness"]).parse(process.env.OFFLINE_PROBE_SCENARIO);
let workerExists: boolean = false;
let siteDir: string = "";
let sentinels: Record<string, string> = {};
let deployCount: number = 0;

const snapshotSentinels = (directory: string): Record<string, string> => Object.fromEntries(
  readdirSync(directory).filter((file: string): boolean => file.startsWith("sentinel")).map((file: string): [string, string] => [file, readFileSync(path.join(directory, file), "utf8")]),
);

mock.module("node:child_process", () => ({
  ...childProcess,
  spawnSync(command: string, args: readonly string[], options: SpawnSyncOptionsWithStringEncoding): SpawnSyncReturns<string> {
    if (command === "git") return realSpawnSync(command, args, options);
    if (args[0] !== "x" || !args[1].startsWith("wrangler@")) throw new Error("unexpected subprocess in offline proof");
    const deleting: boolean = args[2] === "delete";
    if (!deleting && args[2] !== "deploy") throw new Error("unexpected Wrangler operation in offline proof");
    workerExists = !deleting;
    if (!deleting && scenario === "readiness") {
      const config: { assets: { directory: string } } = JSON.parse(readFileSync(args[args.indexOf("--config") + 1], "utf8"));
      siteDir = config.assets.directory;
      deployCount += 1;
      if (deployCount === 2) {
        writeFileSync(z.string().parse(process.env.OFFLINE_PROBE_SNAPSHOTS), JSON.stringify({ previous: sentinels, next: snapshotSentinels(siteDir) }));
        return { pid: 0, output: [null, "stop after sentinel comparison", ""], stdout: "stop after sentinel comparison", stderr: "", status: 1, signal: null };
      }
      sentinels = snapshotSentinels(siteDir);
      const stdout: string = "https://probe-offline.example.workers.dev\nCurrent Version ID: offline-version";
      return { pid: 0, output: [null, stdout, ""], stdout, stderr: "", status: 0, signal: null };
    }
    const stdout: string = deleting ? "deleted" : "created remotely, deploy failed locally";
    return { pid: 0, output: [null, stdout, ""], stdout, stderr: "", status: deleting ? 0 : 1, signal: null };
  },
}));

globalThis.fetch = Object.assign(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url: URL = new URL(String(input));
  if (scenario === "readiness" && url.hostname === "probe-offline.example.workers.dev") {
    const assetPath: string = url.pathname.endsWith("/") ? `${url.pathname}index.html` : url.pathname;
    const body: Buffer = readFileSync(path.join(siteDir, assetPath));
    return new Response(init?.method === "HEAD" ? null : new Uint8Array(body));
  }
  if (url.hostname !== "api.cloudflare.com" || !url.pathname.startsWith("/client/v4/accounts/offline-account/workers/scripts/probe-")) {
    throw new Error("unexpected HTTP request in offline proof");
  }
  return Response.json({ errors: workerExists ? [] : [{ code: 10007 }] }, { status: workerExists ? 200 : 404 });
}, { preconnect(): void {} });

if (scenario === "readiness") Bun.sleep = (async (): Promise<void> => {}) as typeof Bun.sleep;
