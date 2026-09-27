// Offline Cloudflare seam (design "Offline Cloudflare seam", plan D5).
// installOfflineCloudflare writes three things under <root>:
//   bin/wrangler      - executable stub answering the wrangler 4.54.0 CLI
//                       surface deploy uses (--version, whoami --json, deploy,
//                       versions upload|deploy|view, deployments status, delete)
//   preload.ts        - Bun preload registering CloudflareTransport under
//                       Symbol.for('tamdoma.cloudflare.transport') and replacing
//                       globalThis.fetch so every non-local request is answered
//                       from the world/controls or recorded as unmatched
//   state.json        - world + persisted worker versions/deployments
//   controls.json     - liveness answers + kill_parent_after, reread per call
//   calls.jsonl       - every wrangler argv, fetch request and dns call
//
// Consumers put bin_dir first on PATH (wrangler-runner spawns bare "wrangler")
// and pass BUN_OPTIONS=--preload <preload_path> to spawned bun processes.
// There is no env flag in production code: with no preload, cloudflareTransport()
// is the real transport.

import { chmod, mkdir, readFile, writeFile } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";

export interface OfflineWorld {
  account_id: string;
  zones: { name: string; name_servers: string[] }[];
  workers: { name: string; deployed_version_id: string | null }[];
}

export interface OfflineControls {
  liveness: Record<string, { status: number; html: string }>;
  kill_parent_after: "deploy" | "versions upload" | "versions deploy" | null;
}

export interface OfflineCloudflare {
  bin_dir: string;
  preload_path: string;
  calls_path: string;
  state_path: string;
  controls_path: string;
}

export interface OfflineWorkerRead {
  name: string;
  versions: { id: string; tag: string | null; created_on: string }[];
  deployments: { id: string; version_id: string; created_on: string }[];
}

export interface OfflineCall {
  kind: "wrangler" | "fetch" | "dns";
  detail: string;
  unmatched: boolean;
}

interface StateWorker {
  name: string;
  versions: { id: string; number: number; annotations: Record<string, string | null>; metadata: { created_on: string } }[];
  deployments: { id: string; number: number; versions: { version_id: string; percentage: number }[]; created_on: string; annotations: Record<string, string | null> }[];
}

interface OfflineState {
  account_id: string;
  zones: OfflineWorld["zones"];
  workers: StateWorker[];
}

const SEED_TIME = "2026-01-01T00:00:00.000Z";

const WRANGLER_STUB = String.raw`#!/usr/bin/env bun
// Generated offline wrangler stub (see test/offline-cloudflare/index.ts).
import { readFileSync, appendFileSync, writeFileSync } from "fs";

const STATE_PATH = __STATE_PATH__;
const CONTROLS_PATH = __CONTROLS_PATH__;
const CALLS_PATH = __CALLS_PATH__;
const WRANGLER_VERSION = "4.54.0";

const args = process.argv.slice(2);
const argvLine = args.join(" ");

const recognized = (a) =>
  argvLine === "--version" ||
  a[0] === "whoami" || a[0] === "deploy" || a[0] === "delete" ||
  (a[0] === "versions" && (a[1] === "upload" || a[1] === "deploy" || a[1] === "view")) ||
  (a[0] === "deployments" && a[1] === "status");

appendFileSync(CALLS_PATH, JSON.stringify({ kind: "wrangler", detail: argvLine, unmatched: !recognized(args) }) + "\n");

const loadState = () => JSON.parse(readFileSync(STATE_PATH, "utf8"));
const saveState = (state) => writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
const controls = () => JSON.parse(readFileSync(CONTROLS_PATH, "utf8"));

const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : args[i + 1] ?? null;
};

const nameFromConfig = () => {
  const configPath = flag("--config");
  if (configPath === null) return null;
  let text;
  try { text = readFileSync(configPath, "utf8"); } catch { return null; }
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed.name === "string") return parsed.name;
  } catch {}
  const match = text.match(/^\s*name\s*=\s*["']([^"']+)["']/m);
  return match ? match[1] : null;
};

const workerName = () => flag("--name") ?? nameFromConfig();

const killIf = (key) => {
  if (controls().kill_parent_after === key) {
    try { process.kill(process.ppid, "SIGKILL"); } catch {}
  }
};

const findWorker = (state, name) => state.workers.find((w) => w.name === name);
const ensureWorker = (state, name) => {
  let worker = findWorker(state, name);
  if (!worker) {
    worker = { name, versions: [], deployments: [] };
    state.workers.push(worker);
  }
  return worker;
};

const newVersion = (worker, tag, message) => {
  const version = {
    id: crypto.randomUUID(),
    number: worker.versions.length + 1,
    annotations: { "workers/tag": tag, "workers/message": message },
    metadata: { created_on: new Date().toISOString() },
  };
  worker.versions.push(version);
  return version;
};

const newDeployment = (worker, versionId, percentage, message) => {
  const deployment = {
    id: crypto.randomUUID(),
    number: worker.deployments.length + 1,
    versions: [{ version_id: versionId, percentage }],
    created_on: new Date().toISOString(),
    annotations: { "workers/message": message },
  };
  worker.deployments.push(deployment);
  return deployment;
};

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (argvLine === "--version") {
  console.log("wrangler " + WRANGLER_VERSION);
} else if (args[0] === "whoami") {
  const state = loadState();
  console.log(JSON.stringify({ account_id: process.env.CLOUDFLARE_ACCOUNT_ID ?? state.account_id }));
} else if (args[0] === "deploy") {
  const state = loadState();
  const name = workerName();
  if (name === null) fail("wrangler deploy requires --name or name in --config");
  const worker = ensureWorker(state, name);
  const version = newVersion(worker, null, flag("--message"));
  newDeployment(worker, version.id, 100, flag("--message"));
  saveState(state);
  console.log("Uploaded " + name + " (x secs)");
  console.log("Deployed " + name + " triggers (x secs)");
  console.log("Current Version ID: " + version.id);
  killIf("deploy");
} else if (args[0] === "versions" && args[1] === "upload") {
  const state = loadState();
  const name = workerName();
  if (name === null) fail("wrangler versions upload requires --name or name in --config");
  const worker = findWorker(state, name);
  if (!worker) fail("The Worker " + name + " does not exist. [code: 10007]");
  const version = newVersion(worker, flag("--tag"), flag("--message"));
  saveState(state);
  console.log("Worker Version ID: " + version.id);
  killIf("versions upload");
} else if (args[0] === "versions" && args[1] === "deploy") {
  const spec = args[2] ?? "";
  const versionId = spec.split("@")[0];
  const percentage = Number((spec.split("@")[1] ?? "100").replace("%", ""));
  const state = loadState();
  const name = workerName();
  const worker = name === null ? undefined : findWorker(state, name);
  if (!worker) fail("The Worker " + String(name) + " does not exist. [code: 10007]");
  if (!worker.versions.some((v) => v.id === versionId)) fail("Version " + versionId + " not found for " + name);
  newDeployment(worker, versionId, Number.isFinite(percentage) ? percentage : 100, flag("--message"));
  saveState(state);
  console.log("Deployed " + name + " to version " + versionId);
  killIf("versions deploy");
} else if (args[0] === "versions" && args[1] === "view") {
  const versionId = args[2];
  const state = loadState();
  const name = workerName();
  const worker = name === null ? undefined : findWorker(state, name);
  const version = worker ? worker.versions.find((v) => v.id === versionId) : undefined;
  if (!version) fail("Version " + String(versionId) + " not found for " + String(name));
  if (args.includes("--json")) {
    console.log(JSON.stringify(version, null, 2));
  } else {
    console.log("Version ID: " + version.id);
  }
} else if (args[0] === "deployments" && args[1] === "status") {
  const state = loadState();
  const name = workerName();
  const worker = name === null ? undefined : findWorker(state, name);
  const latest = worker && worker.deployments.length > 0 ? worker.deployments[worker.deployments.length - 1] : null;
  if (latest === null) fail("The Worker " + String(name) + " has no deployments.");
  if (args.includes("--json")) {
    console.log(JSON.stringify(latest, null, 2));
  } else {
    console.log("Current deployment: " + latest.id);
  }
} else if (args[0] === "delete") {
  const state = loadState();
  const name = flag("--name") ?? args[1] ?? null;
  const index = name === null ? -1 : state.workers.findIndex((w) => w.name === name);
  if (index === -1) fail("The Worker " + String(name) + " does not exist. [code: 10007]");
  state.workers.splice(index, 1);
  saveState(state);
  console.log("Successfully deleted " + name);
} else {
  console.error("unexpected wrangler args: " + argvLine);
  process.exit(2);
}
`;

const PRELOAD = String.raw`// Generated offline Cloudflare preload (see test/offline-cloudflare/index.ts).
// Registers the transport and replaces globalThis.fetch; every request is
// logged to calls.jsonl; controls.json is reread on every call.
import { readFileSync, appendFileSync, writeFileSync } from "fs";

const STATE_PATH = __STATE_PATH__;
const CONTROLS_PATH = __CONTROLS_PATH__;
const CALLS_PATH = __CALLS_PATH__;

const loadState = () => JSON.parse(readFileSync(STATE_PATH, "utf8"));
const loadControls = () => JSON.parse(readFileSync(CONTROLS_PATH, "utf8"));
const record = (kind, detail, unmatched) =>
  appendFileSync(CALLS_PATH, JSON.stringify({ kind, detail, unmatched }) + "\n");

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);
const realFetch = globalThis.fetch;

const urlOf = (input) => {
  if (typeof input === "string" || input instanceof URL) return new URL(String(input));
  return new URL(input.url);
};

const json = (payload, status) =>
  new Response(JSON.stringify(payload), { status, headers: { "content-type": "application/json" } });
const envelope = (result) => json({ success: true, result, errors: [], messages: [] }, 200);
const apiFailure = (status, code, message) =>
  json({ success: false, result: null, errors: [{ code, message }], messages: [] }, status);

const isWorldHostname = (hostname, state, controls) =>
  controls.liveness[hostname] !== undefined ||
  state.zones.some((zone) => hostname === zone.name || hostname.endsWith("." + zone.name));

const scriptsPath = /^\/client\/v4\/accounts\/[^/]+\/workers\/scripts$/;
const scriptPath = /^\/client\/v4\/accounts\/[^/]+\/workers\/scripts\/([^/]+)$/;

const handleApi = (method, url, state) => {
  if (method === "GET" && url.pathname === "/client/v4/zones") {
    const name = url.searchParams.get("name");
    const accountId = url.searchParams.get("account.id");
    const zones = state.zones.filter(
      (zone) => (name === null || zone.name === name) && (accountId === null || accountId === state.account_id)
    );
    return envelope(zones.map((zone) => ({
      id: "zone-" + zone.name,
      name: zone.name,
      status: "active",
      account: { id: state.account_id, name: state.account_id },
      name_servers: zone.name_servers,
    })));
  }
  if (method === "GET" && scriptsPath.test(url.pathname)) {
    return envelope(state.workers.map((worker) => ({ id: worker.name })));
  }
  const script = scriptPath.exec(url.pathname);
  if (method === "DELETE" && script) {
    const name = decodeURIComponent(script[1]);
    const index = state.workers.findIndex((worker) => worker.name === name);
    if (index === -1) return apiFailure(404, 10007, "workers.api.error.not_found");
    state.workers.splice(index, 1);
    writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
    return envelope({ id: name });
  }
  return null;
};

const offlineFetch = async (input, init) => {
  const url = urlOf(input);
  if (LOCAL_HOSTS.has(url.hostname)) return realFetch(input, init);
  const method = (init && init.method) || (typeof input === "object" && input.method) || "GET";
  const detail = method + " " + url.href;
  if (url.hostname === "api.cloudflare.com") {
    const state = loadState();
    const response = handleApi(method, url, state);
    if (response !== null) {
      record("fetch", detail, false);
      return response;
    }
    record("fetch", detail, true);
    throw new TypeError("offline-cloudflare: unmatched request " + detail);
  }
  const state = loadState();
  const controls = loadControls();
  if (isWorldHostname(url.hostname, state, controls)) {
    const answer = controls.liveness[url.hostname] ?? {
      status: 200,
      html: "<html><head><title>" + url.hostname + "</title></head><body></body></html>",
    };
    record("fetch", detail, false);
    return new Response(answer.html, { status: answer.status, headers: { "content-type": "text/html" } });
  }
  record("fetch", detail, true);
  throw new TypeError("offline-cloudflare: unmatched request " + detail);
};

const dnsError = (hostname) => {
  const error = new Error("getaddrinfo ENOTFOUND " + hostname);
  error.code = "ENOTFOUND";
  return error;
};

const offlineLookup = async (hostname) => {
  if (isWorldHostname(hostname, loadState(), loadControls())) {
    record("dns", "lookup " + hostname, false);
    return [{ address: "203.0.113.10", family: 4 }];
  }
  record("dns", "lookup " + hostname, true);
  throw dnsError(hostname);
};

const offlineResolveNs = async (domain) => {
  const zone = loadState().zones.find((entry) => entry.name === domain);
  if (zone) {
    record("dns", "resolveNs " + domain, false);
    return [...zone.name_servers];
  }
  record("dns", "resolveNs " + domain, true);
  throw dnsError(domain);
};

globalThis[Symbol.for("tamdoma.cloudflare.transport")] = {
  fetch: offlineFetch,
  lookup: offlineLookup,
  resolveNs: offlineResolveNs,
};
globalThis.fetch = offlineFetch;
`;

const renderSource = (source: string, paths: { state: string; controls: string; calls: string }): string =>
  source
    .replaceAll("__STATE_PATH__", JSON.stringify(paths.state))
    .replaceAll("__CONTROLS_PATH__", JSON.stringify(paths.controls))
    .replaceAll("__CALLS_PATH__", JSON.stringify(paths.calls));

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await writeFile(filePath, JSON.stringify(value, null, 2) + "\n");
};

export const installOfflineCloudflare = async (root: string, world: OfflineWorld, controls: OfflineControls): Promise<OfflineCloudflare> => {
  const bin_dir = join(root, "bin");
  const preload_path = join(root, "preload.ts");
  const calls_path = join(root, "calls.jsonl");
  const state_path = join(root, "state.json");
  const controls_path = join(root, "controls.json");
  if (existsSync(state_path)) throw new Error("offline cloudflare already installed: " + state_path);

  const state: OfflineState = {
    account_id: world.account_id,
    zones: world.zones,
    workers: world.workers.map((worker): StateWorker => ({
      name: worker.name,
      versions: worker.deployed_version_id === null ? [] : [{
        id: worker.deployed_version_id,
        number: 1,
        annotations: { "workers/tag": null, "workers/message": null },
        metadata: { created_on: SEED_TIME },
      }],
      deployments: worker.deployed_version_id === null ? [] : [{
        id: "deployment-" + worker.name + "-seed",
        number: 1,
        versions: [{ version_id: worker.deployed_version_id, percentage: 100 }],
        created_on: SEED_TIME,
        annotations: { "workers/message": null },
      }],
    })),
  };

  const paths = { state: state_path, controls: controls_path, calls: calls_path };
  await mkdir(bin_dir, { recursive: true });
  await writeJson(state_path, state);
  await writeJson(controls_path, controls);
  await writeFile(calls_path, "");
  await writeFile(preload_path, renderSource(PRELOAD, paths));
  const wranglerPath = join(bin_dir, "wrangler");
  await writeFile(wranglerPath, renderSource(WRANGLER_STUB, paths));
  await chmod(wranglerPath, 0o755);
  await writeFile(join(bin_dir, "wrangler.cmd"), "@echo off\r\nbun " + JSON.stringify(wranglerPath) + " %*\r\n");
  return { bin_dir, preload_path, calls_path, state_path, controls_path };
};

export const setOfflineControls = async (install: OfflineCloudflare, controls: OfflineControls): Promise<void> => {
  await writeJson(install.controls_path, controls);
};

export const readOfflineWorkers = async (install: OfflineCloudflare): Promise<OfflineWorkerRead[]> => {
  const state = JSON.parse(await readFile(install.state_path, "utf8")) as OfflineState;
  return state.workers.map((worker): OfflineWorkerRead => ({
    name: worker.name,
    versions: worker.versions.map((version) => ({
      id: version.id,
      tag: version.annotations["workers/tag"] ?? null,
      created_on: version.metadata.created_on,
    })),
    deployments: worker.deployments.map((deployment) => ({
      id: deployment.id,
      version_id: deployment.versions[0]?.version_id ?? "",
      created_on: deployment.created_on,
    })),
  }));
};

export const readOfflineCalls = async (install: OfflineCloudflare): Promise<OfflineCall[]> => {
  const text = await readFile(install.calls_path, "utf8");
  return text.split("\n").filter((line) => line.length > 0).map((line) => JSON.parse(line) as OfflineCall);
};
