#!/usr/bin/env bun
/**
 * verify-first-boot.ts -- six first-boot checks on the deployed site.
 *
 * Usage:
 *   bun scripts/verify-first-boot.ts --site-url <url> --project <path> --evidence-dir <dir> --client-env <path> [--tail-file <path>]
 *
 * Checks: (1) entry-ids resolve + manifest + receipt; (2) crawl-compare CLI exit 0;
 * (3) cache headers + lens absent + empty site url + image headers;
 * (4) warm/publish/sitemap via L9; (5) field fixtures; (6) sign-in + cron tail.
 * Exports verifyFirstBoot for in-process use. CLI writes first-boot.json.
 * Token reads go only through secret-env; check 4 sets process.env.EMDASH_TOKEN
 * only when the caller did not, from the client env file, restoring afterwards.
 *
 * Failure codes: FIRST_BOOT_CACHE_HEADERS, FIRST_BOOT_LENS_WIDGET,
 * FIRST_BOOT_SITE_URL_SET, FIRST_BOOT_IMAGE_HEADERS, FIRST_BOOT_MEDIA_EMPTY,
 * FIRST_BOOT_COLLECTION_DRIFT,
 * FIRST_BOOT_SIGNED_IN_LEAK, FIRST_BOOT_DRAFT_VISIBLE, FIRST_BOOT_PUBLISH_SLOW,
 * SITEMAP_STALE, FIRST_BOOT_FIELD_ROUNDTRIP, FIRST_BOOT_CRON_MISSING, USAGE.
 */
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { probeReviewWidget } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { applyContentFix, publishRevision, proveServedPage, type PlannedEmdashFix, type ServedPagePoll } from "./content-update";
import { PENDING_DRAFT_DETAIL, parseHasChanges } from "./lib/pending-draft";
import { openAdminSession } from "./admin-session";
import { readSecret, redact, registerSecret } from "../../_shared/libraries/secret-env";
class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export type OpenSessionFn = (siteUrl: string, opts?: { clientEnvPath?: string }) => Promise<import("@playwright/test").BrowserContext>;
export interface VerifyFirstBootInput {
  siteUrl: string;
  projectRoot: string;
  tailText: string;
  fetchImpl?: typeof fetch;
  spawnImpl?: (argv: string[]) => { exitCode: number; out: string };
  clientEnvPath?: string;
  openSession?: OpenSessionFn;
}
export interface FirstBootFinding {
  check: string;
  code: string;
  detail: string;
}
export interface VerifyFirstBootResult {
  ok: boolean;
  findings: FirstBootFinding[];
}
function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}
function readEnvValue(envPath: string, key: string): string | null {
  if (!existsSync(envPath)) return null;
  const content: string = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    const found: string = rest.slice(0, eq).trim();
    if (found !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (value.length >= 2 && ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
}
function readJson(pathAbs: string): unknown {
  return JSON.parse(readFileSync(pathAbs, "utf8")) as unknown;
}
interface EntryMapRecord {
  route: string;
  data_file: string;
  collection: string;
  entry_id: string;
}
function readEntryMap(projectRoot: string): EntryMapRecord[] | null {
  const p: string = path.join(projectRoot, "page-entry-map.json");
  if (!existsSync(p)) return null;
  const parsed: unknown = readJson(p);
  if (!Array.isArray(parsed)) return null;
  const out: EntryMapRecord[] = [];
  for (const row of parsed) {
    if (!isRecord(row)) continue;
    if (typeof row["route"] !== "string" || typeof row["collection"] !== "string" || typeof row["entry_id"] !== "string") continue;
    const df: unknown = row["data_file"];
    out.push({ route: row["route"] as string, data_file: typeof df === "string" ? df : "", collection: row["collection"] as string, entry_id: row["entry_id"] as string });
  }
  return out;
}
function defaultSpawn(argv: string[]): { exitCode: number; out: string } {
  const proc = Bun.spawnSync(argv, { stdout: "pipe", stderr: "pipe" });
  const out: string = proc.stdout.toString() + "\n" + proc.stderr.toString();
  return { exitCode: proc.exitCode ?? 1, out };
}
async function withPatchedFetch<T>(fetchImpl: typeof fetch | undefined, fn: () => Promise<T>): Promise<T> {
  if (fetchImpl === undefined || fetchImpl === fetch) return await fn();
  const orig: typeof fetch = globalThis.fetch;
  (globalThis as { fetch: typeof fetch }).fetch = fetchImpl;
  try {
    return await fn();
  } finally {
    (globalThis as { fetch: typeof fetch }).fetch = orig;
  }
}
function authHeaders(token: string | null): Record<string, string> {
  if (token === null || token === "") return {};
  return { Authorization: "Bearer " + token };
}
async function fetchText(fetchFn: typeof fetch, url: string, init?: RequestInit): Promise<{ status: number; text: string; headers: Headers; res: Response }> {
  const res: Response = await fetchFn(url, init);
  const text: string = await res.text();
  return { status: res.status, text, headers: res.headers, res };
}
export async function verifyFirstBoot(input: VerifyFirstBootInput): Promise<VerifyFirstBootResult> {
  const findings: FirstBootFinding[] = [];
  const fetchFn: typeof fetch = input.fetchImpl ?? fetch;
  const spawnFn: (argv: string[]) => { exitCode: number; out: string } = input.spawnImpl ?? defaultSpawn;
  const base: string = siteBase(input.siteUrl);
  const projectRoot: string = path.resolve(input.projectRoot);
  const fail = (check: string, code: string, detail: string): void => {
    findings.push({ check, code, detail: redact(detail).slice(0, 800) });
  };
  const tokenRead = readSecret("EMDASH_TOKEN", ".env");
  let token: string | null = tokenRead.ok ? tokenRead.value : null;
  let tokenSetHere = false;
  if (token === null && input.clientEnvPath !== undefined) {
    const fromFile: string | null = readEnvValue(path.resolve(input.clientEnvPath), "EMDASH_TOKEN");
    if (fromFile !== null && fromFile !== "") {
      process.env["EMDASH_TOKEN"] = fromFile;
      registerSecret(fromFile);
      token = fromFile;
      tokenSetHere = true;
    }
  }
  try {
    await checkOne(base, projectRoot, fetchFn, token, fail);
    await checkTwo(base, projectRoot, spawnFn, fail);
    await checkThreeCache(base, projectRoot, fetchFn, input.fetchImpl, token, fail);
    await checkThreeLens(base, input.fetchImpl, fail);
    await checkThreeSiteUrl(base, fetchFn, token, fail);
    await checkThreeImage(base, fetchFn, token, fail);
    await checkFour(base, projectRoot, fetchFn, input.fetchImpl, token, fail);
    await checkFive(base, projectRoot, fetchFn, input.fetchImpl, token, fail);
    await checkSix(base, input, fail);
  } finally {
    if (tokenSetHere) delete process.env["EMDASH_TOKEN"];
  }
  return { ok: findings.length === 0, findings };
}
interface SeedRead {
  seed: Record<string, unknown> | null;
  invalidRel: string | null;
}
function readSeed(projectRoot: string): SeedRead {
  for (const rel of [".emdash/seed.json", "seed/seed.json"]) {
    const abs: string = path.join(projectRoot, rel);
    if (!existsSync(abs)) continue;
    try {
      const parsed: unknown = readJson(abs);
      return { seed: isRecord(parsed) ? parsed : null, invalidRel: null };
    } catch {
      return { seed: null, invalidRel: rel };
    }
  }
  return { seed: null, invalidRel: null };
}
interface SeedTextField {
  blockKey: string;
  field: string;
}
function seedTextFieldFor(seed: Record<string, unknown>, liveData: Record<string, unknown>): SeedTextField | null {
  const blocks: unknown = liveData["blocks"];
  if (!Array.isArray(blocks)) return null;
  const blockTypes: unknown = seed["blockTypes"];
  if (!Array.isArray(blockTypes)) return null;
  for (const b of blocks) {
    if (!isRecord(b)) continue;
    const key: unknown = b["_key"];
    const type: unknown = b["_type"];
    if (typeof key !== "string" || key === "" || typeof type !== "string" || type === "") continue;
    for (const bt of blockTypes) {
      if (!isRecord(bt) || bt["slug"] !== type) continue;
      const versions: unknown = bt["versions"];
      if (!Array.isArray(versions) || versions.length === 0) break;
      const current: unknown = bt["currentVersion"];
      let version: unknown = versions[0];
      for (const v of versions) {
        if (isRecord(v) && v["version"] === current) version = v;
      }
      if (!isRecord(version)) break;
      const fields: unknown = version["fields"];
      if (!Array.isArray(fields)) break;
      for (const f of fields) {
        if (isRecord(f) && f["type"] === "text" && typeof f["slug"] === "string" && f["slug"] !== "") {
          return { blockKey: key, field: f["slug"] as string };
        }
      }
      break;
    }
  }
  return null;
}
function seedCollectionRow(seed: Record<string, unknown>, slug: string): Record<string, unknown> | null {
  const collections: unknown = seed["collections"];
  if (!Array.isArray(collections)) return null;
  for (const c of collections) {
    if (isRecord(c) && c["slug"] === slug) return c;
  }
  return null;
}
function urlForPattern(pattern: string, slug: string): string {
  const joined: string = pattern.split("{slug}").join(slug);
  const stripped: string = joined.replace(/\/+$/, "");
  return stripped === "" ? "/" : stripped;
}
async function checkOne(base: string, projectRoot: string, fetchFn: typeof fetch, token: string | null, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  const entryIdsPath: string = path.join(projectRoot, "src", "emdash", "entry-ids.json");
  if (!existsSync(entryIdsPath)) {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "missing src/emdash/entry-ids.json");
    return;
  }
  let entryIds: unknown;
  try {
    entryIds = readJson(entryIdsPath);
  } catch {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "entry-ids.json is not JSON");
    return;
  }
  if (!isRecord(entryIds)) {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "entry-ids.json is not an object");
    return;
  }
  const targets: Array<{ collection: string; id: string }> = [];
  if (typeof entryIds["home"] === "string" && entryIds["home"] !== "") targets.push({ collection: "pages", id: entryIds["home"] as string });
  if (typeof entryIds["site"] === "string" && entryIds["site"] !== "") targets.push({ collection: "site", id: entryIds["site"] as string });
  const offers: unknown = entryIds["offers"];
  if (isRecord(offers)) {
    for (const slug of Object.keys(offers)) {
      const id: unknown = offers[slug];
      if (typeof id === "string" && id !== "") targets.push({ collection: slug, id });
    }
  }
  if (targets.length === 0) {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "entry-ids.json holds no usable ids");
    return;
  }
  let seedSlugs: string[] = [];
  const seedRead: SeedRead = readSeed(projectRoot);
  if (seedRead.invalidRel !== null) {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", seedRead.invalidRel + " is not JSON");
    return;
  }
  if (seedRead.seed !== null && Array.isArray(seedRead.seed["collections"])) {
    for (const c of seedRead.seed["collections"] as unknown[]) {
      if (isRecord(c) && typeof c["slug"] === "string") seedSlugs.push(c["slug"] as string);
    }
  }
  if (seedSlugs.length > 0) {
    try {
      const res: Response = await fetchFn(base + "/_emdash/api/manifest", { headers: authHeaders(token) });
      const text: string = await res.text();
      if (!res.ok) {
        fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "manifest status " + String(res.status));
      } else {
        let parsed: unknown = null;
        try {
          parsed = JSON.parse(text) as unknown;
        } catch {
          parsed = null;
        }
        if (!isRecord(parsed) || !isRecord(parsed["data"]) || !isRecord(parsed["data"]["collections"])) {
          fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "manifest has no collections");
        } else {
          const cols = parsed["data"]["collections"] as Record<string, unknown>;
          for (const slug of seedSlugs) {
            if (!(slug in cols)) {
              fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "manifest lacks collection " + JSON.stringify(slug));
              break;
            }
          }
        }
      }
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "manifest fetch failed: " + msg);
    }
  }
  for (const t of targets) {
    try {
      const res: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(t.collection) + "/" + t.id, { headers: authHeaders(token) });
      if (!res.ok) {
        fail("1", "FIRST_BOOT_COLLECTION_DRIFT", t.collection + "/" + t.id + " status " + String(res.status));
        continue;
      }
      const text: string = await res.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = null;
      }
      const item: unknown = isRecord(parsed) && isRecord(parsed["data"]) && isRecord(parsed["data"]["item"]) ? parsed["data"]["item"] : null;
      if (!isRecord(item) || item["id"] !== t.id) {
        fail("1", "FIRST_BOOT_COLLECTION_DRIFT", t.collection + "/" + t.id + " did not resolve");
      }
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("1", "FIRST_BOOT_COLLECTION_DRIFT", t.collection + "/" + t.id + " fetch failed: " + msg);
    }
  }
  const receiptPath: string = path.join(projectRoot, ".emdash", "import-receipt.json");
  if (!existsSync(receiptPath)) {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "missing .emdash/import-receipt.json");
    return;
  }
  try {
    const receipt: unknown = readJson(receiptPath);
    if (!isRecord(receipt)) {
      fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "import receipt is not an object");
      return;
    }
    const rec: unknown = receipt["receipt"];
    const okReceipt: boolean = receipt["state"] === "complete" && isRecord(rec) && rec["verification"] === "verified" && receipt["receiptDigestValid"] === true;
    if (!okReceipt) {
      fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "import receipt not verified");
    }
  } catch {
    fail("1", "FIRST_BOOT_COLLECTION_DRIFT", "import receipt is not JSON");
  }
}
async function checkTwo(base: string, projectRoot: string, spawnFn: (argv: string[]) => { exitCode: number; out: string }, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  const crawlPath: string = path.join(import.meta.dir, "crawl-compare.ts");
  const argv: string[] = [process.execPath, crawlPath, "--project", projectRoot, "--base-url", base];
  let result: { exitCode: number; out: string };
  try {
    result = spawnFn(argv);
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("2", "FIRST_BOOT_COLLECTION_DRIFT", "crawl spawn failed: " + msg);
    return;
  }
  if (result.exitCode !== 0) {
    fail("2", "FIRST_BOOT_COLLECTION_DRIFT", "crawl exit " + String(result.exitCode) + ": " + result.out.slice(-500));
  }
}
async function checkThreeCache(base: string, projectRoot: string, fetchFn: typeof fetch, fetchImpl: typeof fetch | undefined, token: string | null, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  const map: EntryMapRecord[] | null = readEntryMap(projectRoot);
  const home: EntryMapRecord | undefined = map?.find((r): boolean => r.route === "/");
  if (home === undefined) {
    fail("3", "FIRST_BOOT_PUBLISH_SLOW", "no home entry for cache purge");
    return;
  }
  if (token === null) {
    fail("3", "FIRST_BOOT_PUBLISH_SLOW", "missing EMDASH_TOKEN for cache purge");
    return;
  }
  try {
    const entryRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { headers: authHeaders(token) });
    const entryText: string = await entryRes.text();
    if (!entryRes.ok) {
      fail("3", "FIRST_BOOT_PUBLISH_SLOW", "cache purge entry status " + String(entryRes.status));
      return;
    }
    const entryParsed: unknown = JSON.parse(entryText) as unknown;
    if (!isRecord(entryParsed) || !isRecord(entryParsed["data"]) || typeof entryParsed["data"]["_rev"] !== "string") {
      fail("3", "FIRST_BOOT_PUBLISH_SLOW", "cache purge entry has no _rev");
      return;
    }
    const purgeRev: string = entryParsed["data"]["_rev"] as string;
    const compareApiPath: string = "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id + "/compare";
    const compareRes: Response = await fetchFn(base + compareApiPath, { headers: authHeaders(token) });
    const compareText: string = await compareRes.text();
    if (!compareRes.ok) {
      fail("3", "FIRST_BOOT_PUBLISH_SLOW", "cache purge compare status " + String(compareRes.status));
      return;
    }
    if (parseHasChanges(compareText, compareApiPath)) {
      fail("3", "FIRST_BOOT_PUBLISH_SLOW", PENDING_DRAFT_DETAIL);
      return;
    }
    try {
      await withPatchedFetch(fetchImpl, async () => await publishRevision(home.collection, home.entry_id, purgeRev, base));
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("3", "FIRST_BOOT_PUBLISH_SLOW", "cache purge publish failed: " + msg.slice(0, 300));
      return;
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("3", "FIRST_BOOT_PUBLISH_SLOW", "cache purge failed: " + msg);
    return;
  }
  try {
    let miss: { status: number; text: string; headers: Headers; res: Response } | null = null;
    let lastCf: string | null = null;
    const deadline: number = Date.now() + 30000;
    for (;;) {
      const cur = await fetchText(fetchFn, base + "/");
      lastCf = cur.headers.get("cf-cache-status");
      if (lastCf === "MISS") {
        miss = cur;
        break;
      }
      if (Date.now() >= deadline) break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    if (miss === null) {
      fail("3", "FIRST_BOOT_CACHE_HEADERS", "purge did not settle to MISS in 30s lastCf=" + String(lastCf));
      return;
    }
    const second = await fetchText(fetchFn, base + "/");
    const cc1: string | null = miss.headers.get("cache-control");
    const cc2: string | null = second.headers.get("cache-control");
    const tag1: string | null = miss.headers.get("cache-tag");
    const tag2: string | null = second.headers.get("cache-tag");
    const cf2: string | null = second.headers.get("cf-cache-status");
    const ccOk: boolean = cc1 !== null && cc1.toLowerCase().includes("no-cache") && cc2 !== null && cc2.toLowerCase().includes("no-cache");
    const tagOk: boolean = tag1 === null && tag2 === null;
    const cfOk: boolean = cf2 === "HIT";
    if (miss.status !== 200 || second.status !== 200 || !ccOk || !tagOk || !cfOk) {
      fail("3", "FIRST_BOOT_CACHE_HEADERS", "cache check failed status=" + String(miss.status) + "/" + String(second.status) + " cc=" + String(cc1) + "/" + String(cc2) + " tag=" + String(tag1) + "/" + String(tag2) + " cf=MISS/" + String(cf2));
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("3", "FIRST_BOOT_CACHE_HEADERS", "cache fetch failed: " + msg);
  }
}
async function checkThreeLens(base: string, fetchImpl: typeof fetch | undefined, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  try {
    await withPatchedFetch(fetchImpl, async (): Promise<void> => {
      await probeReviewWidget(base + "/", "absent");
    });
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("3", "FIRST_BOOT_LENS_WIDGET", "lens probe failed: " + msg.slice(0, 300));
  }
}
async function checkThreeSiteUrl(base: string, fetchFn: typeof fetch, token: string | null, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  try {
    const res: Response = await fetchFn(base + "/_emdash/api/settings", { headers: authHeaders(token) });
    const text: string = await res.text();
    if (!res.ok) {
      fail("3", "FIRST_BOOT_SITE_URL_SET", "settings status " + String(res.status));
      return;
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = null;
    }
    if (!isRecord(parsed) || !isRecord(parsed["data"])) {
      fail("3", "FIRST_BOOT_SITE_URL_SET", "settings has no data");
      return;
    }
    const data = parsed["data"] as Record<string, unknown>;
    const url: unknown = data["url"];
    if (typeof url === "string" && url !== "") {
      fail("3", "FIRST_BOOT_SITE_URL_SET", "settings url is set");
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("3", "FIRST_BOOT_SITE_URL_SET", "settings fetch failed: " + msg);
  }
}
async function checkThreeImage(base: string, fetchFn: typeof fetch, token: string | null, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  if (token === null) {
    fail("3", "FIRST_BOOT_IMAGE_HEADERS", "missing EMDASH_TOKEN for media upload");
    return;
  }
  const stamp: string = String(Date.now() % 1000000);
  // PNG: image/svg+xml is excluded from the API's global upload allowlist.
  const png: Uint8Array<ArrayBuffer> = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0xda, 0x63, 0x64, 0xf8, 0xcf, 0x50, 0x0f, 0x00, 0x03, 0x86, 0x01, 0x80, 0x5a, 0x34, 0x7d, 0x6b, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  const form = new FormData();
  form.append("file", new Blob([png], { type: "image/png" }), "first-boot-" + stamp + ".png");
  let mediaId: string | null = null;
  try {
    let upRes: Response;
    try {
      upRes = await fetchFn(base + "/_emdash/api/media", { method: "POST", headers: { Authorization: "Bearer " + token, "X-EmDash-Request": "1" }, body: form });
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media upload failed: " + msg);
      return;
    }
    const upText: string = await upRes.text();
    if (!upRes.ok) {
      fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media upload status " + String(upRes.status));
      return;
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(upText) as unknown;
    } catch {
      parsed = null;
    }
    const item: unknown = isRecord(parsed) && isRecord(parsed["data"]) ? (parsed["data"] as Record<string, unknown>)["item"] : null;
    if (isRecord(item) && typeof item["id"] === "string" && (item["id"] as string) !== "") {
      mediaId = item["id"] as string;
    }
    const filePath: string | null = isRecord(item) && typeof item["url"] === "string"
      ? (item["url"] as string)
      : isRecord(item) && typeof item["storageKey"] === "string"
        ? "/_emdash/api/media/file/" + (item["storageKey"] as string)
        : null;
    if (filePath === null || filePath === "") {
      fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media upload has no file URL");
      return;
    }
    const fileUrl: string = filePath.startsWith("http://") || filePath.startsWith("https://") ? filePath : base + filePath;
    let res: Response;
    try {
      res = await fetchFn(fileUrl);
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media file fetch failed: " + msg);
      return;
    }
    if (!res.ok) {
      fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media file status " + String(res.status));
      return;
    }
    const cc: string | null = res.headers.get("cache-control");
    if (cc === null || !cc.toLowerCase().includes("public") || !cc.includes("max-age=3600") || cc.toLowerCase().includes("stale-while-revalidate")) {
      fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media cache-control=" + String(cc));
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("3", "FIRST_BOOT_IMAGE_HEADERS", "media check failed: " + msg);
  } finally {
    if (mediaId !== null) {
      try {
        await fetchFn(base + "/_emdash/api/media/" + mediaId, { method: "DELETE", headers: authHeaders(token) }).catch(() => null);
      } catch {
      }
    }
  }
}
interface EditableField {
  blockKey: string;
  field: string;
  oldValue: string;
}
function findEditable(data: Record<string, unknown>): EditableField | null {
  const blocks: unknown = data["blocks"];
  if (Array.isArray(blocks)) {
    for (const b of blocks) {
      if (!isRecord(b)) continue;
      const key: unknown = b["_key"];
      if (typeof key !== "string" || key === "") continue;
      for (const k of Object.keys(b)) {
        if (k === "_key" || k === "_type") continue;
        const v: unknown = b[k];
        if (typeof v === "string" && v !== "" && v.length < 500) {
          return { blockKey: key, field: k, oldValue: v };
        }
      }
    }
  }
  return null;
}
async function checkFour(base: string, projectRoot: string, fetchFn: typeof fetch, fetchImpl: typeof fetch | undefined, token: string | null, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  const map: EntryMapRecord[] | null = readEntryMap(projectRoot);
  if (map === null || map.length === 0) {
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "missing page-entry-map.json");
    return;
  }
  const home = map.find((r): boolean => r.route === "/") ?? map[0] as EntryMapRecord;
  const entryUrl: string = base + home.route;
  try {
    const warm = await fetchText(fetchFn, entryUrl);
    if (warm.status !== 200) {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "warm entry status " + String(warm.status));
      return;
    }
    const warmSite = await fetchText(fetchFn, base + "/sitemap.xml");
    if (warmSite.status !== 200) {
      fail("4", "SITEMAP_STALE", "warm sitemap status " + String(warmSite.status));
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "warm fetch failed: " + msg);
    return;
  }
  if (token === null) {
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "missing EMDASH_TOKEN for publish check");
    return;
  }
  const headers: Record<string, string> = { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-EmDash-Request": "1" };
  const readHeaders: Record<string, string> = { Authorization: "Bearer " + token };
  let liveData: Record<string, unknown> | null = null;
  let liveRev = "";
  let originalNoIndex = false;
  try {
    const res: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { headers: readHeaders });
    const text: string = await res.text();
    if (!res.ok) {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "entry get status " + String(res.status));
      return;
    }
    const parsed: unknown = JSON.parse(text) as unknown;
    if (!isRecord(parsed) || !isRecord(parsed["data"]) || !isRecord(parsed["data"]["item"]) || typeof parsed["data"]["_rev"] !== "string") {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "entry get has no item/_rev");
      return;
    }
    const item = parsed["data"]["item"] as Record<string, unknown>;
    liveRev = parsed["data"]["_rev"] as string;
    const seoVal: unknown = item["seo"];
    originalNoIndex = isRecord(seoVal) && seoVal["noIndex"] === true;
    const data: unknown = item["data"];
    if (!isRecord(data)) {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "entry has no data");
      return;
    }
    liveData = data;
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "entry get failed: " + msg);
    return;
  }
  const editable: EditableField | null = findEditable(liveData as Record<string, unknown>);
  if (editable === null) {
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "no editable block field");
    return;
  }
  const marker: string = "FIRSTBOOT-" + String(Date.now() % 1000000);
  const cloned: Record<string, unknown> = JSON.parse(JSON.stringify(liveData)) as Record<string, unknown>;
  const blocks = cloned["blocks"] as unknown[];
  let target: Record<string, unknown> | null = null;
  for (const b of blocks) {
    if (isRecord(b) && b["_key"] === editable.blockKey) target = b;
  }
  if (target === null) {
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "block key missing");
    return;
  }
  target[editable.field] = marker;
  let revAfterPut = "";
  try {
    const putRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { method: "PUT", headers, body: JSON.stringify({ data: cloned, _rev: liveRev }) });
    const putText: string = await putRes.text();
    if (!putRes.ok) {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "draft put status " + String(putRes.status));
      return;
    }
    const putParsed: unknown = JSON.parse(putText) as unknown;
    if (!isRecord(putParsed) || !isRecord(putParsed["data"]) || typeof putParsed["data"]["_rev"] !== "string") {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "draft put has no _rev");
      return;
    }
    revAfterPut = putParsed["data"]["_rev"] as string;
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "draft put failed: " + msg);
    return;
  }
  let currentRev: string = revAfterPut;
  let markerPublished = false;
  try {
    const published = await withPatchedFetch(fetchImpl, async () => await publishRevision(home.collection, home.entry_id, revAfterPut, base));
    currentRev = published.rev;
    markerPublished = true;
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "publish failed: " + msg.slice(0, 300));
  }
  if (markerPublished) {
    try {
      const proof = await withPatchedFetch(fetchImpl, async () => await proveServedPage(entryUrl, { present: [marker], absent: [] }, 10000));
      if (!proof.ok) {
        fail("4", "FIRST_BOOT_PUBLISH_SLOW", "served page did not refresh in 10s");
      }
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "prove failed: " + msg.slice(0, 300));
    }
  }
  try {
    const after = await fetchText(fetchFn, base + "/sitemap.xml");
    if (after.status !== 200) {
      fail("4", "SITEMAP_STALE", "sitemap after publish status " + String(after.status));
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("4", "SITEMAP_STALE", "sitemap after publish failed: " + msg);
  }
  let noindexReverted = false;
  let noindexSet = false;
  try {
    const noRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { method: "PUT", headers, body: JSON.stringify({ seo: { noIndex: true }, _rev: currentRev }) });
    const noText: string = await noRes.text();
    if (!noRes.ok) {
      fail("4", "SITEMAP_STALE", "noindex put status " + String(noRes.status));
    } else {
      const noParsed: unknown = JSON.parse(noText) as unknown;
      const noPutRev: string = isRecord(noParsed) && isRecord(noParsed["data"]) && typeof noParsed["data"]["_rev"] === "string" ? (noParsed["data"]["_rev"] as string) : "";
      if (noPutRev === "") {
        fail("4", "SITEMAP_STALE", "noindex put has no _rev");
      } else {
        currentRev = noPutRev;
        let noPubRev = "";
        try {
          const noPub = await withPatchedFetch(fetchImpl, async () => await publishRevision(home.collection, home.entry_id, noPutRev, base));
          noPubRev = noPub.rev;
          currentRev = noPubRev;
          noindexSet = true;
        } catch {
          fail("4", "SITEMAP_STALE", "noindex publish failed");
        }
        if (noPubRev !== "") {
          try {
            const sm = await fetchText(fetchFn, base + "/sitemap.xml");
            if (sm.status !== 200) {
              fail("4", "SITEMAP_STALE", "sitemap after noindex status " + String(sm.status));
            } else {
              let listed = false;
              if (home.route === "/") {
                listed = sm.text.includes("<loc>" + base + "/" + "</loc>");
              } else {
                listed = sm.text.includes(base + home.route);
              }
              if (listed) {
                fail("4", "SITEMAP_STALE", "sitemap still lists noindex route");
              }
            }
          } catch (error: unknown) {
            const msg: string = error instanceof Error ? error.message : String(error);
            fail("4", "SITEMAP_STALE", "sitemap after noindex failed: " + msg);
          }
          try {
            const offRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { method: "PUT", headers, body: JSON.stringify({ seo: { noIndex: originalNoIndex }, _rev: currentRev }) });
            const offText: string = await offRes.text();
            if (!offRes.ok) {
              fail("4", "SITEMAP_STALE", "noindex revert put status " + String(offRes.status));
            } else {
              const offParsed: unknown = JSON.parse(offText) as unknown;
              const offPutRev: string = isRecord(offParsed) && isRecord(offParsed["data"]) && typeof offParsed["data"]["_rev"] === "string" ? (offParsed["data"]["_rev"] as string) : "";
              if (offPutRev === "") {
                fail("4", "SITEMAP_STALE", "noindex revert put has no _rev");
              } else {
                currentRev = offPutRev;
                try {
                  const rep = await withPatchedFetch(fetchImpl, async () => await publishRevision(home.collection, home.entry_id, offPutRev, base));
                  currentRev = rep.rev;
                  noindexReverted = true;
                } catch {
                  fail("4", "SITEMAP_STALE", "noindex revert publish failed");
                }
              }
            }
          } catch {
            fail("4", "SITEMAP_STALE", "noindex revert failed");
          }
        }
      }
    }
  } catch {
    fail("4", "SITEMAP_STALE", "noindex write failed");
  }
  let tempIdForCleanup: string | null = null;
  try {
    const slug: string = "first-boot-draft-" + String(Date.now() % 1000000);
    const draftMarker: string = "FIRSTBOOT-DRAFT-" + String(Date.now() % 1000000);
    const draftData: Record<string, unknown> = JSON.parse(JSON.stringify(liveData)) as Record<string, unknown>;
    const draftBlocks = draftData["blocks"] as unknown[];
    for (const b of draftBlocks) {
      if (isRecord(b) && b["_key"] === editable.blockKey) (b as Record<string, unknown>)[editable.field] = draftMarker;
    }
    const createRes: Response = await fetchFn(base + "/_emdash/api/content/pages", { method: "POST", headers, body: JSON.stringify({ data: draftData, slug }) });
    const createText: string = await createRes.text();
    if (createRes.status !== 201) {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "temp create status " + String(createRes.status));
    } else {
      const createParsed: unknown = JSON.parse(createText) as unknown;
      const newId: string = isRecord(createParsed) && isRecord(createParsed["data"]) && isRecord(createParsed["data"]["item"]) && typeof createParsed["data"]["item"]["id"] === "string" ? (createParsed["data"]["item"]["id"] as string) : "";
      const newRev: string = isRecord(createParsed) && isRecord(createParsed["data"]) && typeof createParsed["data"]["_rev"] === "string" ? (createParsed["data"]["_rev"] as string) : "";
      if (newId === "" || newRev === "") {
        fail("4", "FIRST_BOOT_PUBLISH_SLOW", "temp create has no id/_rev");
      } else {
        tempIdForCleanup = newId;
        const tempUrl: string = base + "/" + slug;
        try {
          const pre = await fetchText(fetchFn, tempUrl);
          if (pre.text.includes(draftMarker)) {
            fail("4", "FIRST_BOOT_DRAFT_VISIBLE", "temp draft visible anonymously");
          }
        } catch (error: unknown) {
          const msg: string = error instanceof Error ? error.message : String(error);
          fail("4", "FIRST_BOOT_DRAFT_VISIBLE", "temp anon fetch failed: " + msg);
        }
        let tempPublished = false;
        try {
          await withPatchedFetch(fetchImpl, async () => await publishRevision("pages", newId, newRev, base));
          tempPublished = true;
        } catch {
          fail("4", "SITEMAP_STALE", "temp publish failed");
        }
        if (tempPublished) {
          try {
            const proof = await withPatchedFetch(fetchImpl, async () => await proveServedPage(tempUrl, { present: [draftMarker], absent: [] }, 30000));
            if (!proof.ok) {
              fail("4", "FIRST_BOOT_PUBLISH_SLOW", "temp not visible after publish");
            }
          } catch (error: unknown) {
            const msg: string = error instanceof Error ? error.message : String(error);
            fail("4", "FIRST_BOOT_PUBLISH_SLOW", "temp post-publish prove failed: " + msg.slice(0, 300));
          }
          try {
            const warmSm = await fetchText(fetchFn, base + "/sitemap.xml");
            if (warmSm.status !== 200) {
              fail("4", "SITEMAP_STALE", "warm sitemap after temp publish status " + String(warmSm.status));
            } else if (!warmSm.text.includes(slug)) {
              fail("4", "SITEMAP_STALE", "warm sitemap missing temp slug");
            }
          } catch (error: unknown) {
            const msg: string = error instanceof Error ? error.message : String(error);
            fail("4", "SITEMAP_STALE", "warm sitemap after temp publish failed: " + msg);
          }
        }
        try {
          await fetchFn(base + "/_emdash/api/content/pages/" + newId, { method: "DELETE", headers: readHeaders }).catch(() => null);
        } catch {
        } finally {
          tempIdForCleanup = null;
        }
        try {
          // Delete does not purge the sitemap, so the cached copy is served for a few seconds.
          const gone = await withPatchedFetch(fetchImpl, async () => await proveServedPage(base + "/sitemap.xml", { present: [], absent: [slug] }, 15000));
          const lastStatus: number = (gone.polls[gone.polls.length - 1] as ServedPagePoll).status;
          if (lastStatus !== 200) {
            fail("4", "SITEMAP_STALE", "sitemap after delete status " + String(lastStatus));
          } else if (!gone.ok) {
            fail("4", "SITEMAP_STALE", "sitemap still lists deleted slug");
          }
        } catch (error: unknown) {
          const msg: string = error instanceof Error ? error.message : String(error);
          fail("4", "SITEMAP_STALE", "sitemap after delete failed: " + msg);
        }
      }
    }
  } catch {
    fail("4", "SITEMAP_STALE", "delete probe failed");
  } finally {
    if (tempIdForCleanup !== null) {
      try {
        await fetchFn(base + "/_emdash/api/content/pages/" + tempIdForCleanup, { method: "DELETE", headers: readHeaders }).catch(() => null);
      } catch {
      }
    }
  }
  try {
    const revertItem: PlannedEmdashFix = {
      owner: "emdash",
      collection: home.collection,
      entryId: home.entry_id,
      rev: currentRev,
      fieldPath: "blocks." + editable.blockKey + "." + editable.field,
      oldValue: marker,
      newValue: editable.oldValue,
      dataPath: home.data_file !== "" ? home.data_file : "src/data/pages/home.json",
      field: editable.field,
      sectionId: undefined,
      blockKey: editable.blockKey,
      kind: "data",
      route: home.route,
      hasPendingDraft: false,
    };
    const revertResult = await withPatchedFetch(fetchImpl, async () => await applyContentFix(revertItem, base));
    if (revertResult.status !== "applied") {
      fail("4", "FIRST_BOOT_PUBLISH_SLOW", "revert not applied: " + revertResult.reason);
    } else {
      currentRev = revertResult.revAfterPublish;
      try {
        const restored = await withPatchedFetch(fetchImpl, async () => await proveServedPage(entryUrl, { present: [editable.oldValue], absent: [marker] }, 10000));
        if (!restored.ok) {
          fail("4", "FIRST_BOOT_PUBLISH_SLOW", "restored page not served");
        }
      } catch (error: unknown) {
        const msg: string = error instanceof Error ? error.message : String(error);
        fail("4", "FIRST_BOOT_PUBLISH_SLOW", "restored prove failed: " + msg.slice(0, 300));
      }
    }
    if (noindexSet && !noindexReverted) {
      try {
        const seoRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { method: "PUT", headers, body: JSON.stringify({ seo: { noIndex: originalNoIndex }, _rev: currentRev }) });
        const seoText: string = await seoRes.text();
        if (seoRes.ok) {
          const seoParsed: unknown = JSON.parse(seoText) as unknown;
          const seoPutRev: string = isRecord(seoParsed) && isRecord(seoParsed["data"]) && typeof seoParsed["data"]["_rev"] === "string" ? (seoParsed["data"]["_rev"] as string) : "";
          if (seoPutRev !== "") {
            currentRev = seoPutRev;
            try {
              const seoPub = await withPatchedFetch(fetchImpl, async () => await publishRevision(home.collection, home.entry_id, seoPutRev, base));
              currentRev = seoPub.rev;
            } catch {
              fail("4", "SITEMAP_STALE", "final seo revert publish failed");
            }
          }
        }
      } catch {
      }
    }
  } catch {
    fail("4", "FIRST_BOOT_PUBLISH_SLOW", "revert failed");
  }
}
async function checkFive(base: string, projectRoot: string, fetchFn: typeof fetch, fetchImpl: typeof fetch | undefined, token: string | null, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  if (token === null) {
    fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "missing EMDASH_TOKEN for field fixtures");
    return;
  }
  const headers: Record<string, string> = { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-EmDash-Request": "1" };
  const readHeaders: Record<string, string> = { Authorization: "Bearer " + token };
  const map: EntryMapRecord[] | null = readEntryMap(projectRoot);
  if (map === null || map.length === 0) {
    fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "missing page-entry-map.json");
    return;
  }
  const home: EntryMapRecord = map.find((r): boolean => r.route === "/") ?? (map[0] as EntryMapRecord);
  let liveData: Record<string, unknown> | null = null;
  try {
    const homeRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + home.entry_id, { headers: readHeaders });
    const homeText: string = await homeRes.text();
    if (!homeRes.ok) {
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "home get status " + String(homeRes.status));
      return;
    }
    const homeParsed: unknown = JSON.parse(homeText) as unknown;
    const homeItem: unknown = isRecord(homeParsed) && isRecord(homeParsed["data"]) ? (homeParsed["data"] as Record<string, unknown>)["item"] : null;
    const homeData: unknown = isRecord(homeItem) ? (homeItem as Record<string, unknown>)["data"] : null;
    if (!isRecord(homeData)) {
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "home has no data");
      return;
    }
    liveData = homeData;
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "home get failed: " + msg);
    return;
  }
  const seedRead: SeedRead = readSeed(projectRoot);
  if (seedRead.seed === null) {
    fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "missing seed.json at .emdash/seed.json or seed/seed.json");
    return;
  }
  const seed: Record<string, unknown> = seedRead.seed;
  const collectionRow: Record<string, unknown> | null = seedCollectionRow(seed, home.collection);
  const urlPattern: unknown = collectionRow === null ? null : collectionRow["urlPattern"];
  if (typeof urlPattern !== "string" || urlPattern === "") {
    fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "home collection " + JSON.stringify(home.collection) + " has no urlPattern in the seed");
    return;
  }
  const textTarget: SeedTextField | null = seedTextFieldFor(seed, liveData as Record<string, unknown>);
  if (textTarget === null) {
    fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "no home block holds a text field in the seed blockTypes");
    return;
  }
  const stamp: string = String(Date.now() % 1000000);
  const slug: string = "first-boot-fields-" + stamp;
  const unicodeVal = "\u010d\u0107\u017e-" + stamp;
  const multiFirst = "Field line one " + stamp;
  const multiSecond = "Field line two " + stamp;
  const tableVal = "Col1";
  const nestedVal = "Nested 1a";
  const linkVal = "/about";
  const fixtureData: Record<string, unknown> = JSON.parse(JSON.stringify(liveData)) as Record<string, unknown>;
  const combined: string = unicodeVal + "\n\n" + multiFirst + "\n" + multiSecond + "\n\n| " + tableVal + " | Col2 |\n| --- | --- |\n| A | B |\n\n- Item 1\n  - " + nestedVal + "\n\nSee [about](" + linkVal + ")";
  if (Array.isArray(fixtureData["blocks"])) {
    for (const b of fixtureData["blocks"] as unknown[]) {
      if (isRecord(b) && b["_key"] === textTarget.blockKey) b[textTarget.field] = combined;
    }
  }
  let tempId: string | null = null;
  let currentRev = "";
  try {
    let createRes: Response;
    try {
      createRes = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection), { method: "POST", headers, body: JSON.stringify({ data: fixtureData, slug, seo: { noIndex: true } }) });
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture create failed: " + msg);
      return;
    }
    const createText: string = await createRes.text();
    if (createRes.status !== 201) {
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture create status " + String(createRes.status) + ": " + redact(createText).slice(0, 400));
      return;
    }
    let createParsed: unknown = null;
    try {
      createParsed = JSON.parse(createText) as unknown;
    } catch {
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture create is not JSON");
      return;
    }
    const newId: string = isRecord(createParsed) && isRecord(createParsed["data"]) && isRecord(createParsed["data"]["item"]) && typeof createParsed["data"]["item"]["id"] === "string" ? (createParsed["data"]["item"]["id"] as string) : "";
    const newRev: string = isRecord(createParsed) && isRecord(createParsed["data"]) && typeof createParsed["data"]["_rev"] === "string" ? (createParsed["data"]["_rev"] as string) : "";
    if (newId === "" || newRev === "") {
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture create has no id/_rev");
      return;
    }
    tempId = newId;
    currentRev = newRev;
    try {
      const getRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + newId, { headers: readHeaders });
      const getText: string = await getRes.text();
      if (!getRes.ok) {
        fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture get status " + String(getRes.status));
      } else {
        const getParsed: unknown = JSON.parse(getText) as unknown;
        const item: unknown = isRecord(getParsed) && isRecord(getParsed["data"]) ? (getParsed["data"] as Record<string, unknown>)["item"] : null;
        const data: unknown = isRecord(item) ? (item as Record<string, unknown>)["data"] : null;
        if (!isRecord(data)) {
          fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture get has no data");
        } else {
          if ("eventDate" in data) {
            fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "omitted date appeared after write");
          }
          const flat: string = JSON.stringify(data);
          for (const need of [unicodeVal, multiFirst, multiSecond, tableVal, nestedVal, linkVal]) {
            if (!flat.includes(need)) {
              fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "write round-trip missing " + JSON.stringify(need));
              break;
            }
          }
          const seo: unknown = isRecord(item) ? (item as Record<string, unknown>)["seo"] : null;
          if (!isRecord(seo) || seo["noIndex"] !== true) {
            fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "noIndex did not round-trip as true");
          }
        }
      }
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture get failed: " + msg);
    }
    try {
      const offRes: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + newId, { method: "PUT", headers, body: JSON.stringify({ seo: { noIndex: false }, _rev: currentRev }) });
      const offText: string = await offRes.text();
      if (!offRes.ok) {
        fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "noIndex off put status " + String(offRes.status));
      } else {
        const offParsed: unknown = JSON.parse(offText) as unknown;
        const offRev: string = isRecord(offParsed) && isRecord(offParsed["data"]) && typeof offParsed["data"]["_rev"] === "string" ? (offParsed["data"]["_rev"] as string) : "";
        if (offRev === "") {
          fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "noIndex off put has no _rev");
        } else {
          currentRev = offRev;
          try {
            const get2: Response = await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + newId, { headers: readHeaders });
            const get2Text: string = await get2.text();
            if (!get2.ok) {
              fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture get2 status " + String(get2.status));
            } else {
              const get2Parsed: unknown = JSON.parse(get2Text) as unknown;
              const item2: unknown = isRecord(get2Parsed) && isRecord(get2Parsed["data"]) ? (get2Parsed["data"] as Record<string, unknown>)["item"] : null;
              const seo2: unknown = isRecord(item2) ? (item2 as Record<string, unknown>)["seo"] : null;
              if (!isRecord(seo2) || seo2["noIndex"] !== false) {
                fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "noIndex did not round-trip as false");
              }
            }
          } catch (error: unknown) {
            const msg: string = error instanceof Error ? error.message : String(error);
            fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture get2 failed: " + msg);
          }
        }
      }
    } catch (error: unknown) {
      const msg: string = error instanceof Error ? error.message : String(error);
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "noIndex off failed: " + msg);
    }
    let published = false;
    try {
      await withPatchedFetch(fetchImpl, async () => await publishRevision(home.collection, newId, currentRev, base));
      published = true;
    } catch {
      fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture publish failed");
    }
    if (published) {
      try {
        const served = await fetchText(fetchFn, base + urlForPattern(urlPattern, slug));
        if (served.status !== 200) {
          fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture served status " + String(served.status));
        } else {
          for (const need of [unicodeVal, multiFirst, multiSecond, tableVal, nestedVal, linkVal]) {
            if (!served.text.includes(need)) {
              fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "served round-trip missing " + JSON.stringify(need));
              break;
            }
          }
        }
      } catch (error: unknown) {
        const msg: string = error instanceof Error ? error.message : String(error);
        fail("5", "FIRST_BOOT_FIELD_ROUNDTRIP", "fixture served fetch failed: " + msg);
      }
    }
  } finally {
    if (tempId !== null) {
      try {
        await fetchFn(base + "/_emdash/api/content/" + encodeURIComponent(home.collection) + "/" + tempId, { method: "DELETE", headers: readHeaders }).catch(() => null);
      } catch {
      }
    }
  }
}
async function checkSix(base: string, input: VerifyFirstBootInput, fail: (check: string, code: string, detail: string) => void): Promise<void> {
  if (!input.tailText.toLowerCase().includes("scheduled")) {
    fail("6", "FIRST_BOOT_CRON_MISSING", "tail has no scheduled event");
  }
  if (input.clientEnvPath === undefined) {
    fail("6", "FIRST_BOOT_SIGNED_IN_LEAK", "client env required for admin proof");
    return;
  }
  const envPath: string = path.resolve(input.clientEnvPath);
  const open = input.openSession ?? openAdminSession;
  let ctx: import("@playwright/test").BrowserContext | null = null;
  try {
    ctx = await open(base, { clientEnvPath: envPath });
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("6", "FIRST_BOOT_SIGNED_IN_LEAK", "sign-in failed: " + msg.slice(0, 300));
    return;
  }
  try {
    const fetchFn: typeof fetch = input.fetchImpl ?? fetch;
    const before = await fetchText(fetchFn, base + "/");
    const page = await ctx.newPage();
    try {
      await page.goto(base + "/", { waitUntil: "load", timeout: 30000 });
      await page.content();
    } finally {
      await page.close().catch(() => {});
    }
    const after = await fetchText(fetchFn, base + "/");
    if (before.text !== after.text) {
      fail("6", "FIRST_BOOT_SIGNED_IN_LEAK", "anonymous copy changed after signed-in fetch");
    }
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    fail("6", "FIRST_BOOT_SIGNED_IN_LEAK", "signed-in fetch failed: " + msg.slice(0, 300));
  } finally {
    try {
      await ctx.browser()?.close();
    } catch {
      // ignore close errors
    }
  }
}
interface CliArgs {
  siteUrl: string;
  project: string;
  evidenceDir: string;
  tailFile: string | null;
  clientEnv: string | null;
}
function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { siteUrl: "", project: "", evidenceDir: "", tailFile: null, clientEnv: null };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    if (flag === "--site-url") args.siteUrl = take();
    else if (flag === "--project") args.project = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag === "--tail-file") args.tailFile = take();
    else if (flag === "--client-env") args.clientEnv = take();
    else if (flag.startsWith("--site-url=")) args.siteUrl = flag.slice("--site-url=".length);
    else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else if (flag.startsWith("--tail-file=")) args.tailFile = flag.slice("--tail-file=".length);
    else if (flag.startsWith("--client-env=")) args.clientEnv = flag.slice("--client-env=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.siteUrl === "" || args.project === "" || args.evidenceDir === "" || args.clientEnv === null || args.clientEnv === "") {
    throw new CodedError("USAGE", "required: --site-url <url> --project <path> --evidence-dir <dir> --client-env <path>");
  }
  return args;
}
async function cliMain(): Promise<void> {
  const args: CliArgs = parseArgs(process.argv.slice(2));
  let tailText = "";
  if (args.tailFile !== null) {
    tailText = existsSync(path.resolve(args.tailFile)) ? readFileSync(path.resolve(args.tailFile), "utf8") : "";
  } else {
    const defTail: string = path.join(path.resolve(args.evidenceDir), "tail.log");
    tailText = existsSync(defTail) ? readFileSync(defTail, "utf8") : "";
  }
  const result = await verifyFirstBoot({
    siteUrl: args.siteUrl,
    projectRoot: path.resolve(args.project),
    tailText,
    ...(args.clientEnv === null ? {} : { clientEnvPath: path.resolve(args.clientEnv) }),
  });
  const dir: string = path.resolve(args.evidenceDir);
  await mkdir(dir, { recursive: true });
  const outPath: string = path.join(dir, "first-boot.json");
  await writeFile(outPath, JSON.stringify({ at: new Date().toISOString(), siteUrl: args.siteUrl, ok: result.ok, findings: result.findings }, null, 2) + "\n");
  if (!result.ok) {
    const first = result.findings[0] as FirstBootFinding;
    throw new CodedError(first.code, first.detail);
  }
  console.log("first-boot: ok findings=0");
}
if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("FIRST_BOOT_COLLECTION_DRIFT: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
