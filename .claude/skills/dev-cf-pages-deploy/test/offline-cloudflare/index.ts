// Offline Cloudflare seam (design "Offline Cloudflare seam", plan D5).
// installOfflineCloudflare writes three things under <root>:
//   node_modules/.bin/wrangler - executable stub answering the wrangler 4.54.0
//                       CLI surface deploy uses (--version, whoami --json,
//                       deploy, versions upload|deploy|view, deployments
//                       status, delete); production resolves it as
//                       <repoRoot()>/node_modules/.bin/wrangler
//   preload.ts        - Bun preload registering CloudflareTransport under
//                       Symbol.for('tamdoma.cloudflare.transport') and replacing
//                       globalThis.fetch so every non-local request is answered
//                       from the world/controls or recorded as unmatched
//   state.json        - world + persisted worker versions/deployments
//   controls.json     - liveness answers + kill_parent_after, reread per call
//   calls.jsonl       - every wrangler argv and fetch request
//
// bin_dir no longer carries wrangler: production spawns the absolute
// <root>/node_modules/.bin/wrangler, so the seam root (or the optional
// wranglerRoot) must be what the spawned process resolves as its repo root
// (CLAUDE_PROJECT_DIR binding for spawned runs). bin_dir still holds the
// replay driver's bun shim. Tests and probes spawn wrangler_path directly.
// There is no env flag in production code: with no preload, cloudflareTransport()
// is the real transport.

import { chmod, mkdir, readFile, rename, writeFile } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";
import type { OfflineAnswer } from "../_helpers/wrangler-replay";

export interface OfflineWorld {
  account_id: string;
  zones: { name: string; name_servers: string[] }[];
  workers: { name: string; deployed_version_id: string | null }[];
}

export interface OfflineControls {
  liveness: Record<string, { status: number; html: string }>;
  kill_parent_after: "deploy" | "versions upload" | "versions deploy" | null;
  // Per-host DoH answer overrides: "nxdomain" answers Status 3 for that name
  // on every resolver; absent entries resolve world hostnames positively.
  doh?: Record<string, "nxdomain">;
  // Per-URL answer overrides (deploy-edge-report): keyed by the exact request
  // href, consulted inside the world-hostname branch before the hostname-keyed
  // liveness fallback, so http and https probes can be told apart and a
  // redirect Location can be programmed per URL. The hostname-keyed liveness
  // answers keep working unchanged for consumers that never set this.
  answers?: Record<string, { status: number; location?: string; html?: string }>;
  // Test-side answer overrides derived from the resolved recorded answer
  // (pages-replay D3): argv prefix match -> replace literals -> set fields.
  wrangler_answers?: OfflineAnswer[];
}

export interface OfflineCloudflare {
  bin_dir: string;
  wrangler_path: string;
  wrangler_hidden_path: string;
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
  kind: "wrangler" | "fetch";
  detail: string;
  unmatched: boolean;
  // True when the request arrived through the registered pinnedFetch: the
  // network lane's proof that page GETs ride the pinned channel (B-F3).
  pinned?: boolean;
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
// Every production argv replays a wrangler-4.54.0 recording through
// test/_helpers/wrangler-replay.ts; the world (state.json) drives case
// selection and supplies the correlated ids, tags and timestamps; an argv
// with no production caller fails recording-missing.
import { readFileSync, appendFileSync } from "fs";
import { answerWrangler } from __HELPER_PATH__;

const STATE_PATH = __STATE_PATH__;
const CONTROLS_PATH = __CONTROLS_PATH__;
const CALLS_PATH = __CALLS_PATH__;

const args = process.argv.slice(2);
let answer = null;
let error = null;
try {
  answer = answerWrangler(args, { statePath: STATE_PATH, controlsPath: CONTROLS_PATH, env: process.env });
} catch (e) {
  error = e;
}
const unmatched = error !== null && String(error.message).includes("no production caller");
appendFileSync(CALLS_PATH, JSON.stringify({ kind: "wrangler", detail: args.join(" "), unmatched }) + "\n");

if (error !== null) {
  process.stderr.write(String(error.message) + "\n");
  process.exit(3);
}
process.stdout.write(answer.result.stdout);
process.stderr.write(answer.result.stderr);
const controls = () => JSON.parse(readFileSync(CONTROLS_PATH, "utf8"));
if (answer.command !== null && controls().kill_parent_after === answer.command && answer.result.exit_code === 0) {
  try { process.kill(process.ppid, "SIGKILL"); } catch {}
}
process.exit(answer.result.exit_code);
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
// Set by the registered pinnedFetch for the duration of the next world
// request it forwards; consumed by record().
let pendingPinned = false;
const record = (kind, detail, unmatched, pinned) => {
  const call = pinned === true ? { kind, detail, unmatched, pinned } : { kind, detail, unmatched };
  appendFileSync(CALLS_PATH, JSON.stringify(call) + "\n");
};
const consumePinned = () => {
  const pinned = pendingPinned;
  pendingPinned = false;
  return pinned;
};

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
  // Public DoH endpoints: a world hostname answers one fixed type-1 address,
  // an exact zone name answers type 2 with that zone's name_servers plus
  // trailing dots, anything else is NXDOMAIN, and controls.doh overrides per
  // name. Queries record as fetch calls.
  const state = loadState();
  const controls = loadControls();
  if (url.hostname === "cloudflare-dns.com" || url.hostname === "dns.google") {
    const name = url.searchParams.get("name") ?? "";
    const queryType = Number(url.searchParams.get("type") ?? "1");
    const zone = state.zones.find((entry) => entry.name === name);
    const positiveA = queryType === 1 && isWorldHostname(name, state, controls);
    const positiveNs = queryType === 2 && zone !== undefined;
    const positive = controls.doh?.[name] === undefined && (positiveA || positiveNs);
    const body = positive
      ? (positiveNs
        ? { Status: 0, Question: [{ name, type: 2 }], Answer: zone.name_servers.map((entry) => ({ name, type: 2, TTL: 60, data: entry + "." })) }
        : { Status: 0, Question: [{ name, type: 1 }], Answer: [{ name, type: 1, TTL: 60, data: "203.0.113.10" }] })
      : { Status: 3, Question: [{ name, type: queryType }], Authority: [{ name: "", type: 6, TTL: 60, data: "a.root-servers.net. nstld 1 1800 900 604800 86400" }] };
    record("fetch", detail, false);
    return json(body, 200);
  }
  if (isWorldHostname(url.hostname, state, controls)) {
    const pinned = consumePinned();
    // Per-URL answers win over the hostname-keyed liveness fallback so a test
    // can program http/https probes and redirect Locations per exact URL
    // (deploy-edge-report); content-type is served for html bodies.
    const perUrl = controls.answers?.[url.href];
    if (perUrl !== undefined) {
      const headers = {};
      if (perUrl.location !== undefined) headers.location = perUrl.location;
      if (perUrl.html !== undefined) headers["content-type"] = "text/html";
      record("fetch", detail, false, pinned);
      return new Response(perUrl.html ?? "", { status: perUrl.status, headers });
    }
    const canonicalPath = url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "");
    const answer = controls.liveness[url.hostname] ?? {
      status: 200,
      html: "<html><head><title>" + url.hostname + "</title>"
        + '<link rel="canonical" href="' + url.origin + canonicalPath + '">'
        + "</head><body></body></html>",
    };
    record("fetch", detail, false, pinned);
    return new Response(answer.html, { status: answer.status, headers: { "content-type": "text/html" } });
  }
  record("fetch", detail, true);
  throw new TypeError("offline-cloudflare: unmatched request " + detail);
};

globalThis[Symbol.for("tamdoma.cloudflare.transport")] = {
  fetch: offlineFetch,
  // The seam answers the real resolver endpoints, so the shared DoH
  // implementation runs verbatim against offlineFetch.
  queryDns: (input) => import(__TRANSPORT_PATH__).then((mod) => mod.queryDns({ fetcher: offlineFetch, ...input })),
  // Hostname URLs never become address URLs at the seam: pinned GETs are
  // answered like any other world request and stay hostname-keyed, flagged
  // so calls.jsonl can prove the request rode the pinned channel.
  pinnedFetch: (hostnameUrl, _address, init) => {
    pendingPinned = true;
    return offlineFetch(hostnameUrl, init);
  },
};
globalThis.fetch = offlineFetch;
`;

const renderSource = (source: string, paths: { state: string; controls: string; calls: string; helper: string; transport: string }): string =>
  source
    .replaceAll("__STATE_PATH__", JSON.stringify(paths.state))
    .replaceAll("__CONTROLS_PATH__", JSON.stringify(paths.controls))
    .replaceAll("__CALLS_PATH__", JSON.stringify(paths.calls))
    .replaceAll("__HELPER_PATH__", JSON.stringify(paths.helper))
    .replaceAll("__TRANSPORT_PATH__", JSON.stringify(paths.transport));

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await writeFile(filePath, JSON.stringify(value, null, 2) + "\n");
};

export const installOfflineCloudflare = async (root: string, world: OfflineWorld, controls: OfflineControls, wranglerRoot: string = root): Promise<OfflineCloudflare> => {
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

  const paths = {
    state: state_path,
    controls: controls_path,
    calls: calls_path,
    helper: join(import.meta.dir, "..", "_helpers", "wrangler-replay.ts"),
    transport: join(import.meta.dir, "..", "..", "..", "_shared", "libraries", "cf-transport", "transport.ts"),
  };
  const wranglerBinDir = join(wranglerRoot, "node_modules", ".bin");
  await mkdir(bin_dir, { recursive: true });
  await mkdir(wranglerBinDir, { recursive: true });
  await writeJson(state_path, state);
  await writeJson(controls_path, controls);
  await writeFile(calls_path, "");
  await writeFile(preload_path, renderSource(PRELOAD, paths));
  const wrangler_path = join(wranglerBinDir, "wrangler");
  // A pre-existing binary is the consumer's pinned real wrangler: rename it
  // aside so offline stages resolve the stub, and the live stage can swap
  // the real binary back into place.
  const wrangler_hidden_path = join(wranglerBinDir, "wrangler.seam-hidden");
  if (existsSync(wrangler_path)) {
    await rename(wrangler_path, wrangler_hidden_path);
  }
  await writeFile(wrangler_path, renderSource(WRANGLER_STUB, paths));
  await chmod(wrangler_path, 0o755);
  await writeFile(join(wranglerBinDir, "wrangler.cmd"), "@echo off\r\nbun " + JSON.stringify(wrangler_path) + " %*\r\n");
  return { bin_dir, wrangler_path, wrangler_hidden_path, preload_path, calls_path, state_path, controls_path };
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
