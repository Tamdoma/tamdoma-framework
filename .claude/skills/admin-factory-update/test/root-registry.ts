#!/usr/bin/env bun
// Hermetic npm registry for the package/lock fixtures (D5-D6, A6-A11).
// spawnSync blocks Bun's event loop, so an in-thread Bun.serve would
// deadlock the first runRunner call: the listener runs on a Worker and
// package data arrives via postMessage. Everything else (packing via
// bun pm pack, pair generation via real bun install) happens on the
// fixture thread between runner calls.

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";

const NL: string = String.fromCharCode(10);

// Worker source stays a string so the helper remains one file. Serves
// GET /<name> packuments and GET /tarballs/<file> bytes; items arrive by
// message because tarball URLs need the bound port.
const WORKER_SRC: string =
  "const metas = new Map();" +
  "const tarballs = new Map();" +
  "const server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch(req) {" +
  "  const u = new URL(req.url);" +
  "  if (u.pathname.startsWith('/tarballs/')) {" +
  "    const b = tarballs.get(decodeURIComponent(u.pathname.slice('/tarballs/'.length)));" +
  "    return b === undefined ? new Response('not found', { status: 404 }) : new Response(b);" +
  "  }" +
  "  const m = metas.get(decodeURIComponent(u.pathname.slice(1)));" +
  "  return m === undefined ? new Response('not found', { status: 404 }) : Response.json(m);" +
  "}});" +
  "self.onmessage = (e) => {" +
  "  for (const it of e.data.items) {" +
  "    if (it.kind === 'meta') { metas.set(it.name, it.meta); }" +
  "    if (it.kind === 'tarball') { tarballs.set(it.file, it.bytes); }" +
  "    if (it.kind === 'untar') { tarballs.delete(it.file); }" +
  "  }" +
  "  self.postMessage({ ready: true });" +
  "};" +
  "self.postMessage({ port: server.port });";

type MetaVersion = { name: string; version: string; dist: { tarball: string; shasum: string; integrity: string } };
type Packument = { name: string; "dist-tags": { latest: string }; versions: Record<string, MetaVersion> };
type RegistryItem = { kind: "meta"; name: string; meta: Packument } | { kind: "tarball"; file: string; bytes: Uint8Array } | { kind: "untar"; file: string };

export type Registry = {
  url: string; // trailing slash, e.g. "http://127.0.0.1:PORT/"
  port: number;
  add: (versions: Record<string, readonly string[]>) => Promise<void>;
  // Removes the served tarballs for name's versions (packuments stay, so
  // locked tarball URLs answer 404); add() re-serves the identical bytes.
  drop: (name: string) => Promise<void>;
  stop: () => void;
};

const packVersion = (scratch: string, name: string, version: string, pkgExtra?: Record<string, unknown>): { file: string; bytes: Uint8Array } => {
  const dir: string = path.join(scratch, name + "-" + version);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name, version, main: "index.js", ...(pkgExtra ?? {}) }) + NL);
  writeFileSync(path.join(dir, "index.js"), "module.exports = {};" + NL);
  const bin: Record<string, unknown> | undefined = pkgExtra === undefined ? undefined : (pkgExtra["bin"] as Record<string, unknown> | undefined);
  for (const rel of Object.values(bin ?? {})) {
    if (typeof rel === "string") {
      writeFileSync(path.join(dir, rel), "#!/usr/bin/env bun\n" + NL);
    }
  }
  const packed = spawnSync("bun", ["pm", "pack", "--quiet"], { cwd: dir, encoding: "utf8" });
  if (packed.status !== 0) {
    throw new Error("bun pm pack failed for " + name + "@" + version + ": " + (packed.stderr ?? "").slice(0, 2000));
  }
  const file: string | undefined = readdirSync(dir).find((f: string): boolean => f.endsWith(".tgz"));
  if (file === undefined) {
    throw new Error("bun pm pack produced no tarball for " + name + "@" + version);
  }
  return { file, bytes: new Uint8Array(readFileSync(path.join(dir, file))) };
};

// startRegistry({"left-pad": ["1.0.0"]}) serves that version's packument
// and tarball; add() merges extra versions into the packument later, so a
// lock can pin a version that fresh resolution no longer picks. pkgExtras
// merges manifest fields (scripts, bin) into every packed version of a
// name; a bin entry's target file is packed with a bun shebang.
export const startRegistry = async (packages: Record<string, readonly string[]>, pkgExtras?: Record<string, Record<string, unknown>>): Promise<Registry> => {
  const worker: Worker = new Worker("data:text/javascript," + encodeURIComponent(WORKER_SRC));
  const port: number = await new Promise<number>((resolve: (v: number) => void, reject: (e: Error) => void): void => {
    worker.onmessage = (e: MessageEvent): void => {
      const d = e.data as { port?: number };
      if (typeof d.port === "number") {
        resolve(d.port);
      }
    };
    worker.onerror = (): void => reject(new Error("registry worker failed to start"));
  });
  const url: string = "http://127.0.0.1:" + String(port) + "/";
  let readyWaiter: (() => void) | null = null;
  worker.onmessage = (): void => {
    const f = readyWaiter;
    readyWaiter = null;
    if (f !== null) {
      f();
    }
  };
  const push = (items: readonly RegistryItem[]): Promise<void> =>
    new Promise<void>((resolve: () => void): void => {
      readyWaiter = resolve;
      worker.postMessage({ items });
    });
  const scratch: string = mkdtempSync(path.join(tmpdir(), "registry-pack-"));
  const metas: Map<string, Packument> = new Map<string, Packument>();
  const tarfileByVersion: Map<string, string> = new Map<string, string>();
  // Packed bytes are kept per name@version: bun pm pack output differs by
  // mtime, so a re-add must re-serve identical bytes or lock integrity
  // checks fail.
  const packedCache: Map<string, Uint8Array> = new Map<string, Uint8Array>();
  const add = async (versions: Record<string, readonly string[]>): Promise<void> => {
    const items: RegistryItem[] = [];
    for (const name of Object.keys(versions)) {
      const meta: Packument = metas.get(name) ?? { name, "dist-tags": { latest: "" }, versions: {} };
      for (const v of versions[name] ?? []) {
        const key: string = name + "@" + v;
        const extra: Record<string, unknown> | undefined = pkgExtras === undefined ? undefined : pkgExtras[name];
        let packed: { file: string; bytes: Uint8Array } | undefined = packedCache.get(key) === undefined ? undefined : { file: tarfileByVersion.get(key) as string, bytes: packedCache.get(key) as Uint8Array };
        if (packed === undefined) {
          packed = packVersion(scratch, name, v, extra);
          packedCache.set(key, packed.bytes);
          tarfileByVersion.set(key, packed.file);
        }
        meta.versions[v] = {
          ...(extra ?? {}),
          name,
          version: v,
          dist: {
            tarball: url + "tarballs/" + encodeURIComponent(packed.file),
            shasum: createHash("sha1").update(packed.bytes).digest("hex"),
            integrity: "sha512-" + createHash("sha512").update(packed.bytes).digest("base64"),
          },
        };
        items.push({ kind: "tarball", file: packed.file, bytes: packed.bytes });
      }
      const all: string[] = Object.keys(meta.versions);
      meta["dist-tags"].latest = all[all.length - 1] ?? "";
      metas.set(name, meta);
      items.push({ kind: "meta", name, meta });
    }
    await push(items);
  };
  const drop = async (name: string): Promise<void> => {
    const meta: Packument | undefined = metas.get(name);
    const items: RegistryItem[] = [];
    for (const v of Object.keys(meta === undefined ? {} : meta.versions)) {
      const file: string | undefined = tarfileByVersion.get(name + "@" + v);
      if (file !== undefined) {
        items.push({ kind: "untar", file });
      }
    }
    await push(items);
  };
  await add(packages);
  return {
    url,
    port,
    add,
    drop,
    stop: (): void => {
      worker.terminate();
      rmSync(scratch, { recursive: true, force: true });
    },
  };
};

// Runs a real bun install against the registry and returns the resulting
// package.json + bun.lock bytes.
export const genRegistryManifest = (manifest: Record<string, unknown>, registryUrl: string): { pkg: string; lock: string } => {
  const dir: string = mkdtempSync(path.join(tmpdir(), "reg-pair-"));
  // A fresh cache dir per call: packuments are cached by URL, and fixtures
  // grow a registry's versions between pair generations.
  const cache: string = mkdtempSync(path.join(tmpdir(), "reg-cache-"));
  try {
    writeFileSync(path.join(dir, ".npmrc"), "registry=" + registryUrl + NL);
    const pkg: string = JSON.stringify(manifest, null, 2) + NL;
    writeFileSync(path.join(dir, "package.json"), pkg);
    const inst = spawnSync("bun", ["install", "--ignore-scripts"], { cwd: dir, encoding: "utf8", timeout: 120000, env: { ...process.env, BUN_INSTALL_CACHE_DIR: cache } });
    if (inst.status !== 0) {
      throw new Error("registry pair install failed: " + (inst.stderr ?? "").slice(0, 2000));
    }
    return { pkg, lock: readFileSync(path.join(dir, "bun.lock"), "utf8") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(cache, { recursive: true, force: true });
  }
};

// Single-dep shorthand: a framework-shaped manifest pinned on one
// registry dep.
export const genRegistryPair = (dep: string, version: string, registryUrl: string): { pkg: string; lock: string } =>
  genRegistryManifest(
    { name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, dependencies: { [dep]: version } },
    registryUrl,
  );
