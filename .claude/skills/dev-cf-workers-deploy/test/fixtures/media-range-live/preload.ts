import { mock } from "bun:test";
import * as childProcess from "node:child_process";
import type { SpawnSyncOptionsWithStringEncoding, SpawnSyncReturns } from "node:child_process";

const realSpawnSync: typeof childProcess.spawnSync = childProcess.spawnSync;
let workerExists: boolean = false;

mock.module("node:child_process", () => ({
  ...childProcess,
  spawnSync(command: string, args: readonly string[], options: SpawnSyncOptionsWithStringEncoding): SpawnSyncReturns<string> {
    if (command === "git") return realSpawnSync(command, args, options);
    if (args[0] !== "x" || !args[1].startsWith("wrangler@")) throw new Error("unexpected subprocess in offline proof");
    const deleting: boolean = args[2] === "delete";
    if (!deleting && args[2] !== "deploy") throw new Error("unexpected Wrangler operation in offline proof");
    workerExists = !deleting;
    const stdout: string = deleting ? "deleted" : "created remotely, deploy failed locally";
    return { pid: 0, output: [null, stdout, ""], stdout, stderr: "", status: deleting ? 0 : 1, signal: null };
  },
}));

globalThis.fetch = Object.assign(async (input: RequestInfo | URL): Promise<Response> => {
  const url: URL = new URL(String(input));
  if (url.hostname !== "api.cloudflare.com" || !url.pathname.startsWith("/client/v4/accounts/offline-account/workers/scripts/probe-")) {
    throw new Error("unexpected HTTP request in offline proof");
  }
  return Response.json({ errors: workerExists ? [] : [{ code: 10007 }] }, { status: workerExists ? 200 : 404 });
}, { preconnect(): void {} });
