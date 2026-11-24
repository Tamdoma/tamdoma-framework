// Single producer of the per-site build record (satellite-build design.md, "Build record").
// Readers (audit, deploy preflight, satellite-review) pick this or the legacy anonymizer
// summary by ledgerBuildContract; there is no fallback between contracts.

import { createHash } from "crypto";
import { existsSync, readFileSync } from "fs";
import { readFile } from "fs/promises";
import path from "path";
import type { LedgerSchemaVersion } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { writeJsonAtomic } from "./atomic-write";
import buildRecordSchema from "./build-record.schema.json";
import { homepageDesignHash, homepageDesignHashSync } from "./homepage-design";
import { hasSitePackage, sitePackageHash, sitePackageHashSync } from "./site-design";
import { treeHash, treeHashSync } from "./tree-hash";

export const BUILD_RECORD_SCHEMA_VERSION = "1.0.0";
export const RENDERER_BUILD_PHASE = "network-build";
export const SITE_RENDER_PHASE = "site-render";
export const LEGACY_BUILD_PHASE = "per-site-dom-anonymize";

export type BuildContract = "legacy-anonymizer" | "renderer";
export type BuildRecordHaltCode = "BUILD_RECORD_INVALID" | "LEDGER_SCHEMA_VERSION_UNKNOWN";

export class BuildRecordHalt extends Error {
  readonly code: BuildRecordHaltCode;
  readonly field: string;

  constructor(code: BuildRecordHaltCode, field: string, detail: string) {
    super(`${code}: ${field}: ${detail}`);
    this.name = "BuildRecordHalt";
    this.code = code;
    this.field = field;
  }
}

export function ledgerBuildContract(ledger: { _schema_version: LedgerSchemaVersion }): BuildContract {
  if (ledger._schema_version === "0.3.0") return "legacy-anonymizer";
  if (ledger._schema_version === "0.4.0") return "renderer";
  throw new BuildRecordHalt("LEDGER_SCHEMA_VERSION_UNKNOWN", "_schema_version", String(ledger._schema_version));
}

export interface BuildInputHashes {
  persona: string;
  sitemap: string;
  page_schema: string;
  link_plan: string;
  dilutors: string;
  content: string;
  weave_manifest: string;
  tokens: string;
  images: string;
  variant_assignment: string;
  chrome: string;
  chrome_plan: string;
  design: string;
  home_display?: string;
}

export interface BuildRecord {
  _schema_version: typeof BUILD_RECORD_SCHEMA_VERSION;
  site_id: string;
  renderer_version: string;
  site_url: string;
  dist_tree_hash: string;
  input_hashes: BuildInputHashes;
}

export function buildRecordPath(siteRoot: string): string {
  return path.join(siteRoot, "07-build", "build-record.json");
}

const EMPTY_SHA256 = createHash("sha256").update("").digest("hex");

const hashFileBytes = async (filePath: string): Promise<string> =>
  existsSync(filePath)
    ? createHash("sha256").update(await readFile(filePath)).digest("hex")
    : EMPTY_SHA256;

const treeHashOrEmpty = async (dirPath: string): Promise<string> =>
  existsSync(dirPath) ? treeHash(dirPath, []) : EMPTY_SHA256;

const hashFileBytesSync = (filePath: string): string =>
  existsSync(filePath)
    ? createHash("sha256").update(readFileSync(filePath)).digest("hex")
    : EMPTY_SHA256;

const treeHashOrEmptySync = (dirPath: string): string =>
  existsSync(dirPath) ? treeHashSync(dirPath, []) : EMPTY_SHA256;

export async function currentBuildInputHashes(siteRoot: string): Promise<BuildInputHashes> {
  return {
    persona: await hashFileBytes(path.join(siteRoot, "01-persona", "persona.json")),
    sitemap: await hashFileBytes(path.join(siteRoot, "03-ia", "sitemap.json")),
    page_schema: await treeHashOrEmpty(path.join(siteRoot, "02-schema")),
    link_plan: await hashFileBytes(path.join(siteRoot, "04-content", "link-plan.json")),
    dilutors: await hashFileBytes(path.join(siteRoot, "04-content", "dilutors.json")),
    content: await treeHashOrEmpty(path.join(siteRoot, "04-content", "pages")),
    weave_manifest: await hashFileBytes(path.join(siteRoot, "04-content", "weave-manifest.json")),
    tokens: await hashFileBytes(path.join(siteRoot, "05-design-system", "tokens.yaml")),
    images: await treeHashOrEmpty(path.join(siteRoot, "06-images")),
    // Pooled-era inputs: a site-design package makes them constant (plan D3),
    // so their slots pin to EMPTY_SHA256 instead of hashing stale pooled files.
    // chrome is the exception: package renders read chrome.json, so the real
    // hash is recorded and staleBuildInputs exempts only legacy EMPTY records.
    variant_assignment: hasSitePackage(siteRoot)
      ? EMPTY_SHA256
      : await hashFileBytes(path.join(siteRoot, "07-build", "variant-assignment.json")),
    chrome: await hashFileBytes(path.join(siteRoot, "04-content", "chrome.json")),
    chrome_plan: hasSitePackage(siteRoot)
      ? EMPTY_SHA256
      : await hashFileBytes(path.join(siteRoot, "03-ia", "chrome-plan.json")),
    // One `design` key covers both design formats (plan D8): the package
    // hash when a site-design package exists, else the homepage-design hash.
    design: hasSitePackage(siteRoot)
      ? await sitePackageHash(siteRoot)
      : await homepageDesignHash(siteRoot),
    ...(hasSitePackage(siteRoot)
      ? { home_display: await hashFileBytes(path.join(siteRoot, "04-content", "home-display.json")) }
      : {}),
  };
}

// Synchronous twin for sync seed helpers: identical key mapping over sync
// reads; keep in lockstep with currentBuildInputHashes.
export function currentBuildInputHashesSync(siteRoot: string): BuildInputHashes {
  return {
    persona: hashFileBytesSync(path.join(siteRoot, "01-persona", "persona.json")),
    sitemap: hashFileBytesSync(path.join(siteRoot, "03-ia", "sitemap.json")),
    page_schema: treeHashOrEmptySync(path.join(siteRoot, "02-schema")),
    link_plan: hashFileBytesSync(path.join(siteRoot, "04-content", "link-plan.json")),
    dilutors: hashFileBytesSync(path.join(siteRoot, "04-content", "dilutors.json")),
    content: treeHashOrEmptySync(path.join(siteRoot, "04-content", "pages")),
    weave_manifest: hashFileBytesSync(path.join(siteRoot, "04-content", "weave-manifest.json")),
    tokens: hashFileBytesSync(path.join(siteRoot, "05-design-system", "tokens.yaml")),
    images: treeHashOrEmptySync(path.join(siteRoot, "06-images")),
    variant_assignment: hasSitePackage(siteRoot)
      ? EMPTY_SHA256
      : hashFileBytesSync(path.join(siteRoot, "07-build", "variant-assignment.json")),
    chrome: hashFileBytesSync(path.join(siteRoot, "04-content", "chrome.json")),
    chrome_plan: hasSitePackage(siteRoot)
      ? EMPTY_SHA256
      : hashFileBytesSync(path.join(siteRoot, "03-ia", "chrome-plan.json")),
    design: hasSitePackage(siteRoot)
      ? sitePackageHashSync(siteRoot)
      : homepageDesignHashSync(siteRoot),
    ...(hasSitePackage(siteRoot)
      ? { home_display: hashFileBytesSync(path.join(siteRoot, "04-content", "home-display.json")) }
      : {}),
  };
}

// one-build-freshness-rule: every gate imports this one freshness check. It
// parses the record (BuildRecordHalt propagates), hashes the current dist
// tree, and runs staleBuildInputs; callers compare distHash to
// record.dist_tree_hash and keep their own halt codes.
export async function buildFreshness(
  siteRoot: string,
  siteUrl: string,
): Promise<{ record: BuildRecord; distHash: string; changedInputs: string[] }> {
  const record = await parseBuildRecord(siteRoot);
  return {
    record,
    distHash: await treeHash(path.join(siteRoot, "07-build", "dist"), []),
    changedInputs: await staleBuildInputs(siteRoot, record, siteUrl),
  };
}

export async function writeBuildRecord(siteRoot: string, record: BuildRecord): Promise<string> {
  const bytes = `${JSON.stringify(record, null, 2)}\n`;
  await writeJsonAtomic(buildRecordPath(siteRoot), record, buildRecordSchema);
  return createHash("sha256").update(bytes).digest("hex");
}

// Identity of the record on disk; deploy pending records and snapshot revisions
// key on this (deploy-core reads it where writeBuildRecord writes it).
export const buildRecordFileHash = async (siteRoot: string): Promise<string> =>
  hashFileBytes(buildRecordPath(siteRoot));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const INPUT_HASH_KEYS: readonly (keyof BuildInputHashes)[] = [
  "persona", "sitemap", "page_schema", "link_plan", "dilutors",
  "content", "weave_manifest", "tokens", "images", "variant_assignment",
  "chrome", "chrome_plan", "design", "home_display",
];

const requireString = (value: Record<string, unknown>, field: string): string => {
  const entry = value[field];
  if (typeof entry !== "string") {
    throw new BuildRecordHalt("BUILD_RECORD_INVALID", field, entry === undefined ? "missing" : `expected string, got ${typeof entry}`);
  }
  return entry;
};

export async function parseBuildRecord(siteRoot: string): Promise<BuildRecord> {
  const filePath = buildRecordPath(siteRoot);
  let value: unknown;
  try {
    value = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new BuildRecordHalt("BUILD_RECORD_INVALID", "file", `${filePath}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!isRecord(value)) throw new BuildRecordHalt("BUILD_RECORD_INVALID", "root", "expected object");
  if (value._schema_version !== BUILD_RECORD_SCHEMA_VERSION) {
    throw new BuildRecordHalt("BUILD_RECORD_INVALID", "_schema_version", `expected ${BUILD_RECORD_SCHEMA_VERSION}, got ${JSON.stringify(value._schema_version)}`);
  }
  const record: Record<string, unknown> = {
    _schema_version: BUILD_RECORD_SCHEMA_VERSION,
    site_id: requireString(value, "site_id"),
    renderer_version: requireString(value, "renderer_version"),
    site_url: requireString(value, "site_url"),
    dist_tree_hash: requireString(value, "dist_tree_hash"),
  };
  const inputHashes = value.input_hashes;
  if (!isRecord(inputHashes)) throw new BuildRecordHalt("BUILD_RECORD_INVALID", "input_hashes", "missing");
  record.input_hashes = Object.fromEntries(INPUT_HASH_KEYS.filter((key) =>
    key !== "home_display" || inputHashes[key] !== undefined).map((key) => {
    const entry = inputHashes[key];
    // records predate the key: entries written before the key existed carry no hash.
    if ((key === "chrome" || key === "chrome_plan" || key === "design") && entry === undefined) return [key, EMPTY_SHA256];
    if (typeof entry !== "string") {
      throw new BuildRecordHalt("BUILD_RECORD_INVALID", `input_hashes.${key}`, entry === undefined ? "missing" : `expected string, got ${typeof entry}`);
    }
    return [key, entry];
  }));
  return record as unknown as BuildRecord;
}

export async function staleBuildInputs(siteRoot: string, record: BuildRecord, siteUrl: string): Promise<string[]> {
  const current = await currentBuildInputHashes(siteRoot);
  // Package records written before chrome was hashed (or by chromeless builds)
  // pin EMPTY_SHA256; exempting them avoids a mass false-stale on every
  // pre-change network. A recorded real hash still compares normally.
  const exemptPackageChrome = hasSitePackage(siteRoot) && record.input_hashes.chrome === EMPTY_SHA256;
  const exemptHomeDisplay = !Bun.semver.satisfies(record.renderer_version, ">=1.16.0");
  const changed = INPUT_HASH_KEYS.filter((key) =>
    !(exemptPackageChrome && key === "chrome") &&
    !(exemptHomeDisplay && key === "home_display") && record.input_hashes[key] !== current[key]);
  return record.site_url === siteUrl ? changed : [...changed, "site_url"];
}
