#!/usr/bin/env bun
/**
 * fill-local.ts -- fill a converted project through a local EmDash server.
 *
 * Usage:
 *   bun scripts/fill-local.ts --project <path> [--evidence-dir <path>]
 *     [--token-out <path>]
 *
 * Starts the project with startLocalEmDash (localId emdash-src), signs in
 * through GET /_emdash/api/setup/dev-bypass?token=1 (token stays in memory,
 * never printed or written — except under --token-out, a test-harness escape
 * that writes it to the named path inside the throwaway project so the
 * harness never boots a second dev server only to re-mint; the destination
 * must not exist, so the token file is always created private at mode 0600
 * and a pre-existing file is never overwritten), deletes
 * .emdash/seed.json, uploads every
 * .emdash/media-plan.json image through POST /_emdash/api/media (verifying
 * contentHash equals sha1 of the source bytes) plus PUT alt, then
 * round-trips every entry in every seed collection with PUT {data,_rev}
 * plus X-EmDash-Request and POST publish {_rev}. PUT data comes from the
 * regenerated .emdash/seed.json, not the live entry: dev-bypass reapplies
 * the seed with onConflict skip, so pre-import src/data edits only reach
 * the served page when fill writes seed data back. Requires every
 * seed/seed.json collection slug in GET /_emdash/api/manifest. Maps entries
 * by slug (site keeps id site:main) and writes src/emdash/entry-ids.json
 * plus page-entry-map.json at the project root (the live consumer path
 * for verify-sitemap --runtime emdash) and, when --evidence-dir is given,
 * a second copy at <evidence-dir>/page-entry-map.json for the declared
 * deliverable. The deployed wrangler.jsonc must be
 * byte-unchanged. Before dev-bypass the fill seed's image URL strings are
 * nulled in memory-patched .emdash/seed.json (block image fields reject
 * strings; the PUT phase restores real {id} values from the patch record).
 *
 * Failure codes: USAGE, FILL_SEED_MISSING, MANIFEST_COLLECTION_MISSING,
 * MEDIA_HASH_MISMATCH, MEDIA_UPLOAD_FAILED, ENTRY_UPDATE_FAILED,
 * ENTRY_PUBLISH_FAILED, DEPLOYED_CONFIG_CHANGED. Anything else is
 * FILL_LOCAL_FAILED.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import { recordStep } from "./lib/step-record";

const SITE_ENTRY_ID = "site:main";
const OFFER_GROUP = "Offers";

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

interface SeedCollection {
  slug: string;
  group?: string;
  urlPattern?: string;
  supports?: string[];
}

interface SeoPlanEntry {
  collection: string;
  slug: string;
  seo: Record<string, unknown>;
}

interface MediaPlanImage {
  source: string;
  sha1: string;
  alt: string;
}

interface PageMapEntry {
  route: string;
  data_file: string;
}

interface PatchRecord {
  collection: string;
  slug: string;
  path: Array<string | number>;
  url: string;
}

interface ContentItem {
  id: string;
  slug: string | null;
}

interface CliArgs {
  project: string;
  evidenceDir: string | null;
  tokenOut: string | null;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { project: "", evidenceDir: null, tokenOut: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    const hasValue = next !== undefined && !next.startsWith("--");
    if (flag === "--project" && hasValue) {
      args.project = next as string;
      i++;
    } else if (flag === "--evidence-dir" && hasValue) {
      args.evidenceDir = next as string;
      i++;
    } else if (flag === "--token-out" && hasValue) {
      args.tokenOut = next as string;
      i++;
    } else if (flag.startsWith("--token-out=")) {
      args.tokenOut = flag.slice("--token-out=".length);
    } else if (flag.startsWith("--project=")) {
      args.project = flag.slice("--project=".length);
    } else if (flag.startsWith("--evidence-dir=")) {
      args.evidenceDir = flag.slice("--evidence-dir=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.project === "") throw new CodedError("USAGE", "required: --project <path>");
  args.project = path.resolve(args.project);
  if (args.evidenceDir !== null) args.evidenceDir = path.resolve(args.evidenceDir);
  if (args.tokenOut !== null) {
    args.tokenOut = path.resolve(args.tokenOut);
    // The token authorizes every admin write against the hub. Writing into
    // an existing file keeps that file's mode, so a group- or world-readable
    // pre-existing file would publish the token; only a path the write
    // itself creates is ever a destination.
    if (existsSync(args.tokenOut)) throw new CodedError("TOKEN_OUT_EXISTS", "--token-out destination already exists: " + args.tokenOut);
  }
  return args;
}

function freePort(): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("freePort: listen(0) returned no port")));
        return;
      }
      const port: number = address.port;
      probe.close(() => resolve(port));
    });
  });
}

function sha1File(abs: string): string {
  return createHash("sha1").update(readFileSync(abs)).digest("hex");
}

function publicUrl(source: string): string {
  return "/" + source.replace(/^public\//, "");
}

function mimeFor(source: string): string {
  const lower = source.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

async function readJson(abs: string): Promise<unknown> {
  return JSON.parse(readFileSync(abs, "utf8")) as unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchJson(url: string, init: RequestInit, code: string, label: string): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError(code, label + " fetch failed: " + message);
  }
  const text = await res.text();
  if (!res.ok) throw new CodedError(code, label + " status " + String(res.status) + ": " + text.slice(0, 500));
  const parsed = JSON.parse(text) as unknown;
  if (!isRecord(parsed)) throw new CodedError(code, label + " returned non-object JSON");
  return parsed;
}

function dataOf(envelope: Record<string, unknown>, code: string, label: string): Record<string, unknown> {
  const data = envelope["data"];
  if (!isRecord(data)) throw new CodedError(code, label + " envelope has no data object");
  return data;
}

async function listCollection(origin: string, token: string, collection: string): Promise<ContentItem[]> {
  const items: ContentItem[] = [];
  let cursor: string | null = null;
  for (;;) {
    const url = origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "?limit=100" + (cursor === null ? "" : "&cursor=" + encodeURIComponent(cursor));
    const envelope = await fetchJson(url, { headers: { Authorization: "Bearer " + token } }, "FILL_LOCAL_FAILED", "list " + collection);
    const data = dataOf(envelope, "FILL_LOCAL_FAILED", "list " + collection);
    const raw = data["items"];
    if (!Array.isArray(raw)) throw new CodedError("FILL_LOCAL_FAILED", "list " + collection + " has no items array");
    for (const entry of raw) {
      if (!isRecord(entry) || typeof entry["id"] !== "string") continue;
      const slug = entry["slug"];
      items.push({ id: entry["id"] as string, slug: typeof slug === "string" ? slug : null });
    }
    const next = data["nextCursor"];
    if (typeof next === "string" && next !== "") {
      cursor = next;
    } else {
      break;
    }
  }
  return items;
}

function setPath(root: Record<string, unknown>, segments: Array<string | number>, value: unknown): void {
  let node: unknown = root;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i] as string | number;
    if (typeof seg === "number") {
      node = (node as unknown[])[seg];
    } else {
      node = (node as Record<string, unknown>)[seg];
    }
  }
  const last = segments[segments.length - 1] as string | number;
  if (typeof last === "number") {
    (node as unknown[])[last] = value;
  } else {
    (node as Record<string, unknown>)[last] = value;
  }
}

function collectSectionIds(dataFileAbs: string): string[] {
  const doc = JSON.parse(readFileSync(dataFileAbs, "utf8")) as unknown;
  if (!isRecord(doc)) return [];
  const sections = doc["sections"];
  if (isRecord(sections)) {
    const ids: string[] = [];
    for (const key of Object.keys(sections)) {
      if (key === "hero") continue;
      const section = (sections as Record<string, unknown>)[key];
      if (!isRecord(section)) continue;
      const sid = section["sectionId"];
      ids.push(typeof sid === "string" && sid !== "" ? sid : key);
    }
    return ids;
  }
  const ids: string[] = [];
  for (const key of Object.keys(doc)) {
    const value = (doc as Record<string, unknown>)[key];
    if (!isRecord(value)) continue;
    const sid = value["sectionId"];
    if (typeof sid !== "string" || sid === "" || sid === "hero") continue;
    ids.push(sid);
  }
  return ids;
}

async function main(): Promise<void> {
  const cliArgs = parseArgs(process.argv.slice(2));
  const projectPath = cliArgs.project;
  const evidenceDir = cliArgs.evidenceDir;
  const setupSeedPath = path.join(projectPath, "seed", "seed.json");
  const fillSeedPath = path.join(projectPath, ".emdash", "seed.json");
  const mediaPlanPath = path.join(projectPath, ".emdash", "media-plan.json");
  const pageMapPath = path.join(projectPath, ".page-map.json");
  const deployedConfigPath = path.join(projectPath, "wrangler.jsonc");
  if (!existsSync(setupSeedPath)) throw new CodedError("FILL_SEED_MISSING", "missing " + setupSeedPath);
  if (!existsSync(fillSeedPath)) throw new CodedError("FILL_SEED_MISSING", "missing " + fillSeedPath);
  if (!existsSync(mediaPlanPath)) throw new CodedError("FILL_SEED_MISSING", "missing " + mediaPlanPath);
  if (!existsSync(pageMapPath)) throw new CodedError("FILL_SEED_MISSING", "missing " + pageMapPath);

  const deployedBefore = existsSync(deployedConfigPath) ? sha1File(deployedConfigPath) : null;

  const setupSeed = (await readJson(setupSeedPath)) as { collections: SeedCollection[] };
  const collections: SeedCollection[] = Array.isArray(setupSeed.collections) ? setupSeed.collections : [];
  if (collections.length === 0) throw new CodedError("FILL_SEED_MISSING", "setup seed has no collections");
  const mediaPlan = (await readJson(mediaPlanPath)) as { images: MediaPlanImage[] };
  const images: MediaPlanImage[] = Array.isArray(mediaPlan.images) ? mediaPlan.images : [];

  const seoPlanPath = path.join(projectPath, ".emdash", "seo-plan.json");
  const seoPlan = existsSync(seoPlanPath)
    ? ((await readJson(seoPlanPath)) as { entries?: SeoPlanEntry[] })
    : {};
  const seoByEntry = new Map<string, Record<string, unknown>>();
  for (const entry of seoPlan.entries ?? []) {
    seoByEntry.set(entry.collection + "/" + entry.slug, entry.seo);
  }
  const pageMap = (await readJson(pageMapPath)) as PageMapEntry[];

  const urlBySource = new Map<string, string>();
  for (const image of images) urlBySource.set(publicUrl(image.source), image.source);
  const patchRecords: PatchRecord[] = [];

  const fillSeed = (await readJson(fillSeedPath)) as { content: Record<string, Array<{ id?: string; slug?: string; data: Record<string, unknown> }>> };
  const content = fillSeed.content;
  if (!isRecord(content)) throw new CodedError("FILL_SEED_MISSING", "fill seed has no content");
  for (const collection of Object.keys(content)) {
    if (collection === "site") continue;
    const entries = content[collection] as Array<{ id?: string; slug?: string; data: Record<string, unknown> }>;
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      const slug = typeof entry.slug === "string" ? entry.slug : "";
      const walk = (node: unknown, trail: Array<string | number>): void => {
        if (Array.isArray(node)) {
          for (let i = 0; i < node.length; i++) walk(node[i], [...trail, i]);
          return;
        }
        if (!isRecord(node)) return;
        for (const key of Object.keys(node)) {
          const value = (node as Record<string, unknown>)[key];
          if (typeof value === "string" && urlBySource.has(value)) {
            patchRecords.push({ collection, slug, path: [...trail, key], url: value });
            (node as Record<string, unknown>)[key] = null;
          } else {
            walk(value, [...trail, key]);
          }
        }
      };
      walk(entry.data, []);
    }
  }
  // Keyed collection/slug like recordsByEntry: applySeed gives slugged
  // entries fresh IDs, so seed entry.id does not match the live item id.
  const seedDataByKey = new Map<string, Record<string, unknown>>();
  for (const [collectionSlug, entries] of Object.entries(content)) {
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      if (isRecord(entry.data)) seedDataByKey.set(collectionSlug + "/" + (entry.slug ?? ""), entry.data);
    }
  }
  await writeFile(fillSeedPath, JSON.stringify(fillSeed, null, 2) + "\n");

  const port = await freePort();
  // The home and sitemap routes statically import src/emdash/entry-ids.json,
  // whose real content only exists after the PUT round-trips below. A boot
  // scan that reaches either route before the write crashes the dev server,
  // so the compile placeholder lands before the server starts; the real
  // write later overwrites it. Absence-only: a rerun that already holds real
  // ids keeps them until the overwrite.
  const entryIdsPath = path.join(projectPath, "src", "emdash", "entry-ids.json");
  if (!existsSync(entryIdsPath)) {
    await mkdir(path.dirname(entryIdsPath), { recursive: true });
    await writeFile(entryIdsPath, JSON.stringify({ home: "", site: SITE_ENTRY_ID, offers: {} }, null, 2) + "\n");
  }
  // startLocalEmDash's error names the project dev.log, but conversion
  // scratch is deleted with the project, so the tail is embedded here.
  let server: Awaited<ReturnType<typeof startLocalEmDash>>;
  try {
    server = await startLocalEmDash({ projectPath, port, localId: "emdash-src" });
  } catch (error: unknown) {
    const devLogPath = path.join(projectPath, ".astro", "dev.log");
    const tail = existsSync(devLogPath) ? readFileSync(devLogPath, "utf8").slice(-3000).trim() : "";
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("FILL_LOCAL_FAILED", tail === "" ? message : message + "\ndev.log tail:\n" + tail);
  }
  const origin = server.origin;
  try {
    const bypass = await fetchJson(origin + "/_emdash/api/setup/dev-bypass?token=1", {}, "FILL_LOCAL_FAILED", "dev-bypass");
    const bypassData = dataOf(bypass, "FILL_LOCAL_FAILED", "dev-bypass");
    const token = bypassData["token"];
    if (typeof token !== "string" || token === "") throw new CodedError("FILL_LOCAL_FAILED", "dev-bypass returned no token");
    if (cliArgs.tokenOut !== null) await writeFile(cliArgs.tokenOut, token, { mode: 0o600, flag: "wx" });

    rmSync(fillSeedPath, { force: true });

    const manifest = await fetchJson(origin + "/_emdash/api/manifest", { headers: { Authorization: "Bearer " + token } }, "FILL_LOCAL_FAILED", "manifest");
    const manifestData = dataOf(manifest, "FILL_LOCAL_FAILED", "manifest");
    const manifestCollections = manifestData["collections"];
    if (!isRecord(manifestCollections)) throw new CodedError("FILL_LOCAL_FAILED", "manifest has no collections");
    for (const collection of collections) {
      if (!Object.hasOwn(manifestCollections, collection.slug)) {
        throw new CodedError("MANIFEST_COLLECTION_MISSING", "manifest lacks collection " + JSON.stringify(collection.slug));
      }
    }

    const mediaIdByUrl = new Map<string, string>();
    for (const image of images) {
      const abs = path.join(projectPath, image.source);
      if (!existsSync(abs)) throw new CodedError("MEDIA_UPLOAD_FAILED", "missing image source " + image.source);
      const bytes = readFileSync(abs);
      const sha1 = createHash("sha1").update(bytes).digest("hex");
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(bytes)], { type: mimeFor(image.source) }), path.basename(image.source));
      const uploaded = await fetchJson(
        origin + "/_emdash/api/media",
        { method: "POST", headers: { Authorization: "Bearer " + token, "X-EmDash-Request": "1" }, body: form },
        "MEDIA_UPLOAD_FAILED",
        "upload " + image.source,
      );
      const uploadedData = dataOf(uploaded, "MEDIA_UPLOAD_FAILED", "upload " + image.source);
      const item = uploadedData["item"];
      if (!isRecord(item) || typeof item["id"] !== "string" || typeof item["contentHash"] !== "string") {
        throw new CodedError("MEDIA_UPLOAD_FAILED", "upload " + image.source + " returned no media item");
      }
      const contentHash = item["contentHash"] as string;
      if (contentHash !== "sha1:" + sha1) {
        throw new CodedError("MEDIA_HASH_MISMATCH", image.source + " contentHash " + JSON.stringify(contentHash) + " != " + JSON.stringify("sha1:" + sha1));
      }
      if (image.alt !== "") {
        await fetchJson(
          origin + "/_emdash/api/media/" + encodeURIComponent(item["id"] as string),
          { method: "PUT", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-EmDash-Request": "1" }, body: JSON.stringify({ alt: image.alt }) },
          "MEDIA_UPLOAD_FAILED",
          "alt " + image.source,
        );
      }
      mediaIdByUrl.set(publicUrl(image.source), item["id"] as string);
    }

    const recordsByEntry = new Map<string, PatchRecord[]>();
    for (const record of patchRecords) {
      const key = record.collection + "/" + record.slug;
      const list = recordsByEntry.get(key) ?? [];
      list.push(record);
      recordsByEntry.set(key, list);
    }

    const slugToId = new Map<string, Map<string, string>>();
    const entryDataById = new Map<string, Record<string, unknown>>();
    for (const collection of collections) {
      const items = await listCollection(origin, token, collection.slug);
      const bySlug = new Map<string, string>();
      slugToId.set(collection.slug, bySlug);
      for (const item of items) {
        if (item.slug !== null) bySlug.set(item.slug, item.id);
        const envelope = await fetchJson(
          origin + "/_emdash/api/content/" + encodeURIComponent(collection.slug) + "/" + item.id,
          { headers: { Authorization: "Bearer " + token } },
          "ENTRY_UPDATE_FAILED",
          "get " + collection.slug + "/" + item.id,
        );
        const envelopeData = dataOf(envelope, "ENTRY_UPDATE_FAILED", "get " + collection.slug + "/" + item.id);
        const full = envelopeData["item"];
        if (!isRecord(full) || !isRecord(full["data"]) || typeof envelopeData["_rev"] !== "string") {
          throw new CodedError("ENTRY_UPDATE_FAILED", "get " + collection.slug + "/" + item.id + " returned no data/_rev");
        }
        const liveData = full["data"] as Record<string, unknown>;
        const rev = envelopeData["_rev"] as string;
        const key = collection.slug + "/" + (item.slug ?? "");
        // Seed wins: rerun PUTs the regenerated seed entry so pre-import
        // src/data edits replace stale live content. Live data only for
        // entries the regenerated seed no longer contains.
        const data = seedDataByKey.get(key) ?? liveData;
        const records = recordsByEntry.get(key) ?? [];
        for (const record of records) {
          const mediaId = mediaIdByUrl.get(record.url);
          if (mediaId === undefined) throw new CodedError("ENTRY_UPDATE_FAILED", "no uploaded media for " + record.url);
          setPath(data, record.path, { id: mediaId });
        }
        const seo = (collection.supports ?? []).includes("seo")
          ? seoByEntry.get(collection.slug + "/" + (item.slug ?? ""))
          : undefined;
        const updated = await fetchJson(
          origin + "/_emdash/api/content/" + encodeURIComponent(collection.slug) + "/" + item.id,
          { method: "PUT", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-EmDash-Request": "1" }, body: JSON.stringify({ data, _rev: rev, ...(seo === undefined ? {} : { seo }) }) },
          "ENTRY_UPDATE_FAILED",
          "put " + collection.slug + "/" + item.id,
        );
        const updatedData = dataOf(updated, "ENTRY_UPDATE_FAILED", "put " + collection.slug + "/" + item.id);
        const nextRev = updatedData["_rev"];
        if (typeof nextRev !== "string" || nextRev === "") throw new CodedError("ENTRY_UPDATE_FAILED", "put " + collection.slug + "/" + item.id + " returned no _rev");
        const published = await fetchJson(
          origin + "/_emdash/api/content/" + encodeURIComponent(collection.slug) + "/" + item.id + "/publish",
          { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-EmDash-Request": "1" }, body: JSON.stringify({ _rev: nextRev }) },
          "ENTRY_PUBLISH_FAILED",
          "publish " + collection.slug + "/" + item.id,
        );
        const publishedData = dataOf(published, "ENTRY_PUBLISH_FAILED", "publish " + collection.slug + "/" + item.id);
        const publishedItem = publishedData["item"];
        if (isRecord(publishedItem) && isRecord(publishedItem["data"])) {
          entryDataById.set(item.id, publishedItem["data"] as Record<string, unknown>);
        } else {
          entryDataById.set(item.id, data);
        }
      }
    }

    const pagesBySlug = slugToId.get("pages") ?? new Map<string, string>();
    const homeId = pagesBySlug.get("home");
    if (homeId === undefined) throw new CodedError("FILL_LOCAL_FAILED", "no pages/home entry after fill");
    const offers: Record<string, string> = {};
    for (const collection of collections) {
      if (collection.group !== OFFER_GROUP) continue;
      const items = await listCollection(origin, token, collection.slug);
      if (items.length === 0) throw new CodedError("FILL_LOCAL_FAILED", "offer collection " + collection.slug + " has no entries");
      offers[collection.slug] = (items[0] as ContentItem).id;
    }
    const entryIds = { home: homeId, site: SITE_ENTRY_ID, offers };
    await mkdir(path.join(projectPath, "src", "emdash"), { recursive: true });
    await writeFile(path.join(projectPath, "src", "emdash", "entry-ids.json"), JSON.stringify(entryIds, null, 2) + "\n");

    const records: Array<{ route: string; data_file: string; collection: string; entry_id: string; blocks: Array<{ key: string; section_id: string }> }> = [];
    // Route resolution reads the same served-route record the handler and
    // sitemap use: parent path -> ordered collection candidates.
    const recordPath = path.join(projectPath, "src", "emdash", "route-collections.json");
    const routeCollections = existsSync(recordPath)
      ? (JSON.parse(readFileSync(recordPath, "utf8")) as { parents?: Record<string, Array<{ collection: string; pattern: string }>> })
      : { parents: {} };
    const recordParents = routeCollections.parents ?? {};
    const resolveRecord = (route: string): { collection: string; slug: string } | null => {
      const trimmed = route.replace(/^\/+/, "").replace(/\/+$/, "");
      if (trimmed === "") {
        return (recordParents[""] ?? []).some((c) => c.collection === "pages") ? { collection: "pages", slug: "home" } : null;
      }
      const idx = trimmed.lastIndexOf("/");
      const parent = idx < 0 ? "" : trimmed.slice(0, idx);
      const slug = idx < 0 ? trimmed : trimmed.slice(idx + 1);
      for (const candidate of recordParents[parent] ?? []) {
        if (seedDataByKey.has(candidate.collection + "/" + slug)) {
          return { collection: candidate.collection, slug };
        }
      }
      return null;
    };
    for (const entry of pageMap) {
      const dataFile = entry.data_file;
      if (typeof dataFile !== "string") continue;
      let collection = "";
      let slug = "";
      const viaRecord = resolveRecord(entry.route);
      if (viaRecord !== null) {
        collection = viaRecord.collection;
        slug = viaRecord.slug;
      } else if (dataFile.startsWith("src/data/pages/") && dataFile.endsWith(".json")) {
        collection = "pages";
        slug = path.basename(dataFile, ".json");
      } else if (dataFile.startsWith("src/data/") && dataFile.endsWith(".json")) {
        const parts = dataFile.slice("src/data/".length).split("/");
        const family = parts[0] as string;
        // The fill seed's collections are the classification result: a data
        // family without a collection (storefront, kept SSR) maps no entry.
        if (!slugToId.has(toSchemaSlug(family))) continue;
        collection = toSchemaSlug(family);
        slug = path.basename(dataFile, ".json");
      } else {
        continue;
      }
      const entryId = slugToId.get(collection)?.get(slug);
      if (entryId === undefined) throw new CodedError("FILL_LOCAL_FAILED", "no " + collection + "/" + slug + " entry for route " + entry.route);
      const sectionIds = collectSectionIds(path.join(projectPath, dataFile));
      const live = entryDataById.get(entryId);
      const liveBlocks = live !== undefined && Array.isArray(live["blocks"]) ? (live["blocks"] as unknown[]) : [];
      const blocks = liveBlocks.map((block: unknown, index: number) => {
        const key = isRecord(block) && typeof block["_key"] === "string" ? (block["_key"] as string) : "block-" + String(index + 1);
        const fallback = isRecord(block) && typeof block["_type"] === "string" ? (block["_type"] as string) : key;
        return { key, section_id: sectionIds[index] ?? fallback };
      });
      records.push({ route: entry.route, data_file: dataFile, collection, entry_id: entryId, blocks });
    }
    for (const collection of collections) {
      if (collection.group !== OFFER_GROUP) continue;
      const entryId = offers[collection.slug] as string;
      const live = entryDataById.get(entryId);
      const liveBlocks = live !== undefined && Array.isArray(live["blocks"]) ? (live["blocks"] as unknown[]) : [];
      const items = await listCollection(origin, token, collection.slug);
      const offerSlug = (items[0] as ContentItem).slug ?? collection.slug.replace(/_/g, "-");
      const route = "/" + offerSlug;
      if (records.some((record) => record.route === route)) continue;
      const dataFile = "src/offers/" + offerSlug + "/data/pages/" + offerSlug + ".json";
      const blocks = liveBlocks.map((block: unknown, index: number) => {
        const key = isRecord(block) && typeof block["_key"] === "string" ? (block["_key"] as string) : "block-" + String(index + 1);
        const fallback = isRecord(block) && typeof block["_type"] === "string" ? (block["_type"] as string) : key;
        return { key, section_id: fallback };
      });
      records.push({ route, data_file: dataFile, collection: collection.slug, entry_id: entryId, blocks });
    }
    records.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : 0));
    const pageMapJson = JSON.stringify(records, null, 2) + "\n";
    await writeFile(path.join(projectPath, "page-entry-map.json"), pageMapJson);
    if (evidenceDir !== null) {
      await mkdir(evidenceDir, { recursive: true });
      await writeFile(path.join(evidenceDir, "page-entry-map.json"), pageMapJson);
    }

    const deployedAfter = existsSync(deployedConfigPath) ? sha1File(deployedConfigPath) : null;
    if (deployedBefore !== deployedAfter) throw new CodedError("DEPLOYED_CONFIG_CHANGED", "wrangler.jsonc changed during fill");

    console.log("fill-local: ok entries=" + String(entryDataById.size) + " media=" + String(mediaIdByUrl.size));
  } finally {
    await server.stop();
  }
}

try {
  await recordStep("fill-local", main);
} catch (error: unknown) {
  if (error instanceof CodedError) {
    console.error(error.message);
    process.exit(error.code === "USAGE" || error.code === "TOKEN_OUT_EXISTS" ? 2 : 1);
  }
  console.error("FILL_LOCAL_FAILED: " + (error instanceof Error ? error.message : String(error)));
  process.exit(1);
}
