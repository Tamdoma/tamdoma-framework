#!/usr/bin/env bun

// Entry for service page coverage: one CoverageFinding per cluster.csv row.
// With a verified pack carrying page_inventory the fixed counting rule runs
// (D2-D6); without a pack, a refused/missing/unparseable pack or no declared
// page_inventory the rows stay the all-"unavailable" shape byte-compatibly.
// Deterministic: no network, no sitemap read.
// Usage: service-page-coverage.ts --manifest <run>/manifest.json [--shared-pack-root <dir>]

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { normalizeHost, RunnerHalt, verifyPack } from "./select-technical-pack";
import { normalizeLabel, resolveClusterTaxonomy } from "./lib/pull-rebuild";

class CoverageRefusal extends Error {
  readonly code: string;
  readonly detail: string;

  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
    this.name = "CoverageRefusal";
    this.code = code;
    this.detail = detail;
  }
}

interface CoverageFinding {
  detector_id: "service-page-coverage";
  cluster_id: string;
  cluster_signature: string;
  cluster_anchor_count: number;
  coverage_status: "zero" | "one" | "covered" | "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "unavailable" | "technical-seo-audit";
  unavailable_reason?: string;
  severity?: "low" | "medium" | "high";
  recommendation_seed?: string;
  crawl_date?: string;
  not_live_pages?: Array<{ url: string; status_code: number | null; indexability: string | null; seed: "fix-this-page" }>;
  unresolved_pages?: Array<{ url: string; missing: string[] }>;
  unclear_pages?: Array<{ url: string; cluster_id: string }>;
}

interface ManifestRecord {
  site_slug?: unknown;
  target_url?: unknown;
  technical_pack?: unknown;
  cluster_taxonomy_source?: unknown;
  target_site_tokens?: { cluster_taxonomy?: Record<string, string[]> };
}

interface RecordedPack {
  readonly root: string;
  readonly findings_sha256: string;
  readonly target_host: string;
}

const recordedPack = (manifest: ManifestRecord): RecordedPack | undefined => {
  const pack = manifest.technical_pack;
  if (pack === undefined) return undefined;
  if (typeof pack !== "object" || pack === null) {
    throw new CoverageRefusal("MANIFEST_PACK_MALFORMED", "technical_pack is not an object");
  }
  const record = pack as Record<string, unknown>;
  if (
    typeof record.root !== "string" ||
    typeof record.findings_sha256 !== "string" ||
    typeof record.target_host !== "string"
  ) {
    throw new CoverageRefusal("MANIFEST_PACK_MALFORMED", "technical_pack requires root, findings_sha256, target_host");
  }
  return { root: record.root, findings_sha256: record.findings_sha256, target_host: record.target_host };
};

const REQUIRED_CLUSTER_COLUMNS = ["cluster_signature", "normalized_label", "link_count"];

const parseArgs = (argv: string[]): { manifestPath: string; sharedPackRoot: string | undefined } => {
  let manifestPath: string | undefined;
  let sharedPackRoot: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--manifest" || arg === "--shared-pack-root") {
      const value = argv[index + 1];
      if (value === undefined) throw new CoverageRefusal("USAGE", `${arg} requires a value`);
      if (arg === "--manifest") {
        if (manifestPath !== undefined) throw new CoverageRefusal("USAGE", "duplicate argument: --manifest");
        manifestPath = value;
      } else {
        if (sharedPackRoot !== undefined) throw new CoverageRefusal("USAGE", "duplicate argument: --shared-pack-root");
        sharedPackRoot = value;
      }
      index += 1;
    } else {
      throw new CoverageRefusal("USAGE", `unexpected argument: ${arg}`);
    }
  }
  if (manifestPath === undefined) throw new CoverageRefusal("USAGE", "required: --manifest <path>");
  return { manifestPath, sharedPackRoot };
};

// Quoted-cell CSV parser, same contract as pull-rebuild: "" escapes, quoted
// embedded commas/newlines, CRLF.
const parseCsvRows = (text: string, path: string): string[][] => {
  const rows: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  const pushField = (): void => {
    record.push(field);
    field = "";
  };
  const pushRow = (): void => {
    pushField();
    rows.push(record);
    record = [];
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      pushField();
    } else if (ch === "\n") {
      pushRow();
    } else if (ch === "\r") {
      if (text[i + 1] !== "\n") pushRow();
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new CoverageRefusal("MALFORMED_CSV", `${path}: unterminated quoted field`);
  if (field !== "" || record.length > 0) pushRow();
  return rows.filter((row) => !(row.length === 1 && row[0] === ""));
};

interface ClusterRow {
  signature: string;
  normalizedLabel: string;
  linkCount: number;
}

const readClusterCsv = (path: string): ClusterRow[] => {
  if (!existsSync(path)) throw new CoverageRefusal("MISSING_CLUSTER_CSV", path);
  const grid = parseCsvRows(readFileSync(path, "utf8"), path);
  if (grid.length === 0) {
    throw new CoverageRefusal("CLUSTER_CSV_HEADER_MISSING", `${path}: ${REQUIRED_CLUSTER_COLUMNS.join(",")}`);
  }
  const header = [...grid[0]];
  if (header.length > 0) header[0] = header[0].replace(/^\uFEFF/, "");
  const missing = REQUIRED_CLUSTER_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length > 0) {
    throw new CoverageRefusal("CLUSTER_CSV_HEADER_MISSING", `${path}: ${missing.join(",")}`);
  }
  const signatureIndex = header.indexOf("cluster_signature");
  const labelIndex = header.indexOf("normalized_label");
  const countIndex = header.indexOf("link_count");
  return grid.slice(1).map((cells) => ({
    signature: cells[signatureIndex] ?? "",
    normalizedLabel: cells[labelIndex] ?? "",
    linkCount: Number(cells[countIndex] ?? ""),
  }));
};

const writeJsonAtomic = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(tempPath, path);
};

// page_inventory as build-page-inventory.ts writes it inside findings.json.
type CanonicalState = "none" | "self" | "other" | "conflicting";

interface InventoryPage {
  address: string | null;
  status_code: number | null;
  content_type: string | null;
  indexability: string | null;
  canonical: { state: CanonicalState; target: string | null };
  title: string | null;
  h1: string | null;
  incomplete: string[];
}

interface PageInventory {
  crawl_date: string;
  manifest_status: string;
  rooted_at_site_root: boolean;
  pages: InventoryPage[];
}

const CANONICAL_STATES: ReadonlySet<string> = new Set(["none", "self", "other", "conflicting"]);

const isNullableString = (value: unknown): value is string | null =>
  typeof value === "string" || value === null;

// The mapper's schema is trusted, but a page entry that is not an object with
// the declared fields is malformed evidence — refused, never silently skipped.
const parsePageInventory = (raw: unknown, findingsPath: string): PageInventory => {
  const malformed = (): CoverageRefusal => new CoverageRefusal("MALFORMED_PAGE_INVENTORY", findingsPath);
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw malformed();
  const record = raw as Record<string, unknown>;
  if (
    typeof record.crawl_date !== "string" ||
    typeof record.manifest_status !== "string" ||
    typeof record.rooted_at_site_root !== "boolean" ||
    !Array.isArray(record.pages)
  ) {
    throw malformed();
  }
  const pages = record.pages.map((entry): InventoryPage => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) throw malformed();
    const page = entry as Record<string, unknown>;
    const canonical = page.canonical;
    if (
      !isNullableString(page.address) ||
      (typeof page.status_code !== "number" && page.status_code !== null) ||
      !isNullableString(page.content_type) ||
      !isNullableString(page.indexability) ||
      !isNullableString(page.title) ||
      !isNullableString(page.h1) ||
      typeof canonical !== "object" ||
      canonical === null ||
      Array.isArray(canonical) ||
      !CANONICAL_STATES.has((canonical as Record<string, unknown>).state as string) ||
      !isNullableString((canonical as Record<string, unknown>).target) ||
      !Array.isArray(page.incomplete) ||
      !page.incomplete.every((item): item is string => typeof item === "string")
    ) {
      throw malformed();
    }
    return page as unknown as InventoryPage;
  });
  return {
    crawl_date: record.crawl_date,
    manifest_status: record.manifest_status,
    rooted_at_site_root: record.rooted_at_site_root,
    pages,
  };
};

interface UnclearMark {
  page: string;
  cluster_id: string;
}

// Agent-written marks file (D4): absent means no marks; malformed JSON or
// wrong-shaped entries refuse naming the file.
const readUnclearMarks = (runRoot: string): UnclearMark[] => {
  const path = join(runRoot, "analysis", "coverage-unclear-marks.json");
  if (!existsSync(path)) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new CoverageRefusal("MALFORMED_UNCLEAR_MARKS", path);
  }
  if (!Array.isArray(raw)) throw new CoverageRefusal("MALFORMED_UNCLEAR_MARKS", path);
  return raw.map((entry): UnclearMark => {
    if (
      typeof entry !== "object" ||
      entry === null ||
      typeof (entry as Record<string, unknown>).page !== "string" ||
      typeof (entry as Record<string, unknown>).cluster_id !== "string"
    ) {
      throw new CoverageRefusal("MALFORMED_UNCLEAR_MARKS", path);
    }
    const mark = entry as Record<string, unknown>;
    return { page: mark.page as string, cluster_id: mark.cluster_id as string };
  });
};

// Merged historical list (D2): a page whose pathname has any lowercased
// segment equal to one of these never enters a cluster's sets.
const EXCLUDED_SEGMENTS: ReadonlySet<string> = new Set([
  "blog", "blogs", "news", "tag", "tags", "category", "categories",
  "author", "authors", "feed", "feeds", "rss", "sitemap", "robots",
]);

// Plural tolerance: strip one trailing s from tokens and phrase words of
// length > 1, applied identically on both sides.
const stripPlural = (token: string): string =>
  token.length > 1 && token.endsWith("s") ? token.slice(0, -1) : token;

const phraseWords = (phrase: string): string[] =>
  normalizeLabel(phrase)
    .split(" ")
    .filter((word) => word !== "")
    .map(stripPlural);

interface PathTokens {
  flat: string[];
  segOf: number[];
  segStart: number[];
  segEnd: number[];
}

const tokenizePath = (pathname: string): PathTokens => {
  const flat: string[] = [];
  const segOf: number[] = [];
  const segStart: number[] = [];
  const segEnd: number[] = [];
  for (const segment of pathname.toLowerCase().split("/")) {
    if (segment === "") continue;
    const index = segStart.length;
    segStart.push(flat.length);
    for (const token of segment.split(/[-_]+/)) {
      if (token === "") continue;
      segOf.push(index);
      flat.push(stripPlural(token));
    }
    segEnd.push(flat.length - 1);
  }
  return { flat, segOf, segStart, segEnd };
};

// A phrase matches when its normalized words occur consecutively inside one
// segment's tokens, or cover a run of whole consecutive segments (so
// "ac repair" matches /ac/repair/). A match never partially overlaps a second
// segment: "heating oil" does not match /heating/oil-delivery/.
const phraseMatchesPath = (words: string[], path: PathTokens): boolean => {
  if (words.length === 0 || words.length > path.flat.length) return false;
  for (let i = 0; i + words.length <= path.flat.length; i += 1) {
    let hit = true;
    for (let j = 0; j < words.length; j += 1) {
      if (path.flat[i + j] !== words[j]) {
        hit = false;
        break;
      }
    }
    if (!hit) continue;
    const first = path.segOf[i];
    const last = path.segOf[i + words.length - 1];
    if (first === last) return true;
    if (i === path.segStart[first] && i + words.length - 1 === path.segEnd[last]) return true;
  }
  return false;
};

const isExcluded = (pathname: string): boolean =>
  pathname.toLowerCase().split("/").some((segment) => EXCLUDED_SEGMENTS.has(segment));

const urlPathname = (value: string): string => {
  const parsed = URL.parse(value);
  return parsed === null ? value : parsed.pathname;
};

// Marks match pages by pathname; "ac/repair" and "/ac/repair/" name the same
// page, so mark values parse relative to a placeholder host and both sides
// lose one trailing slash.
const markPathname = (value: string): string => {
  const parsed = URL.parse(value, "https://mark.invalid/");
  const pathname = parsed === null ? value : parsed.pathname;
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
};

const normalizedPathKey = (pathname: string): string =>
  pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

// A supplied pack is verified before it is read: verifyPack is the single
// refusal path, shared by selection, manifest recording and this entry. A
// RunnerHalt becomes unavailable_reason "shared-pack-refused:<CODE>: <detail>"
// — a rejected pack ends sourcing, it does not end the run. A verified pack
// without page_inventory keeps the all-unavailable row shape; with
// page_inventory present the counting rule runs.
type PackOutcome =
  | { readonly kind: "unavailable"; readonly reason: string }
  | { readonly kind: "inventory"; readonly inventory: PageInventory };

const consultPack = (packDir: string, targetHost: string, expectSha256?: string): PackOutcome => {
  try {
    verifyPack(packDir, targetHost, expectSha256);
  } catch (error) {
    if (error instanceof RunnerHalt) {
      return { kind: "unavailable", reason: `shared-pack-refused:${error.code}: ${error.message}` };
    }
    throw error;
  }
  const findingsPath = join(packDir, "findings.json");
  if (!existsSync(findingsPath)) {
    return { kind: "unavailable", reason: `shared-pack-missing-findings: no findings.json at ${packDir}` };
  }
  let pack: unknown;
  try {
    pack = JSON.parse(readFileSync(findingsPath, "utf8"));
  } catch {
    return { kind: "unavailable", reason: `shared-pack-missing-findings: no findings.json at ${packDir}` };
  }
  if (typeof pack !== "object" || pack === null || !("page_inventory" in pack)) {
    return { kind: "unavailable", reason: `shared-pack-no-page-inventory: no declared page_inventory in ${findingsPath}` };
  }
  return {
    kind: "inventory",
    inventory: parsePageInventory((pack as Record<string, unknown>).page_inventory, findingsPath),
  };
};

const seedBand = (linkCount: number): { band: "small" | "medium" | "large"; severity: "low" | "medium" | "high" } =>
  linkCount < 3
    ? { band: "small", severity: "low" }
    : linkCount <= 10
      ? { band: "medium", severity: "medium" }
      : { band: "large", severity: "high" };

interface Candidate {
  url: string;
  pathname: string;
  tokens: PathTokens;
  page: InventoryPage;
}

// Fixed counting rule (D2-D6) over a verified page_inventory. Sets per
// cluster: canonical "other" drops out entirely; a page that cannot become
// counted by resolving facts (not 200, not Indexable, not HTML) is
// not_live; a live page with missing facts is unresolved; the rest count.
const inventoryFindings = (
  rows: ClusterRow[],
  inventory: PageInventory,
  manifest: ManifestRecord,
  runRoot: string,
): CoverageFinding[] => {
  const taxonomy = resolveClusterTaxonomy(manifest.target_site_tokens);
  const marks = readUnclearMarks(runRoot);
  const seedGates =
    inventory.manifest_status === "complete" &&
    inventory.rooted_at_site_root === true &&
    manifest.cluster_taxonomy_source === "analyst";
  const candidates: Candidate[] = [];
  for (const page of inventory.pages) {
    if (page.address === null) continue;
    const pathname = urlPathname(page.address);
    if (isExcluded(pathname)) continue;
    candidates.push({ url: page.address, pathname, tokens: tokenizePath(pathname), page });
  }
  return rows
    .map((row): CoverageFinding => {
      const clusterMarks = marks
        .filter((mark) => mark.cluster_id === row.normalizedLabel)
        .sort((a, b) => a.page.localeCompare(b.page) || a.cluster_id.localeCompare(b.cluster_id));
      const finding: CoverageFinding = {
        detector_id: "service-page-coverage",
        cluster_id: row.normalizedLabel,
        cluster_signature: row.signature,
        cluster_anchor_count: row.linkCount,
        coverage_status: "unavailable",
        service_page_count: 0,
        service_page_urls: [],
        source_used: "technical-seo-audit",
        crawl_date: inventory.crawl_date,
        not_live_pages: [],
        unresolved_pages: [],
        unclear_pages: clusterMarks.map((mark) => ({ url: mark.page, cluster_id: mark.cluster_id })),
      };
      const taxonomyKey = taxonomy === null
        ? undefined
        : Object.keys(taxonomy).find((key) => normalizeLabel(key) === row.normalizedLabel);
      if (taxonomy === null || taxonomyKey === undefined) {
        finding.unavailable_reason = `cluster-not-in-taxonomy:${row.normalizedLabel}`;
        return finding;
      }
      const phrases = taxonomy[taxonomyKey].map(phraseWords);
      const counted: Candidate[] = [];
      const unresolved: Candidate[] = [];
      const notLive: Candidate[] = [];
      for (const candidate of candidates) {
        if (!phrases.some((words) => phraseMatchesPath(words, candidate.tokens))) continue;
        if (candidate.page.canonical.state === "other") continue;
        const live =
          candidate.page.status_code === 200 &&
          candidate.page.indexability === "Indexable" &&
          (candidate.page.content_type ?? "").startsWith("text/html");
        if (!live) {
          notLive.push(candidate);
          continue;
        }
        if (candidate.page.incomplete.length > 0) {
          unresolved.push(candidate);
          continue;
        }
        counted.push(candidate);
      }
      const countedPaths = new Set(counted.map((candidate) => normalizedPathKey(candidate.pathname)));
      const marksOnCounted = clusterMarks.filter((mark) => countedPaths.has(markPathname(mark.page))).length;
      const marksOnOther = clusterMarks.length - marksOnCounted;
      // Veto when a boundary could move (D3 corrected): upward when unresolved
      // pages or marks on non-counted pages could lift a zero/one count;
      // downward when marks on counted pages could drop it below the band.
      const upward = counted.length <= 1 && unresolved.length + marksOnOther >= 1;
      const downward =
        (counted.length >= 1 && counted.length - marksOnCounted <= 0) ||
        (counted.length >= 2 && counted.length - marksOnCounted <= 1);
      finding.service_page_count = counted.length;
      finding.service_page_urls = counted.map((candidate) => candidate.url).sort();
      finding.not_live_pages = notLive
        .map((candidate) => ({
          url: candidate.url,
          status_code: candidate.page.status_code,
          indexability: candidate.page.indexability,
          seed: "fix-this-page" as const,
        }))
        .sort((a, b) => a.url.localeCompare(b.url));
      finding.unresolved_pages = unresolved
        .map((candidate) => ({ url: candidate.url, missing: candidate.page.incomplete }))
        .sort((a, b) => a.url.localeCompare(b.url));
      if (upward || downward) {
        const parts: string[] = [];
        if (unresolved.length > 0) {
          parts.push(`unresolved-candidate:${unresolved.length} page(s) could move the count`);
        }
        for (const mark of clusterMarks) parts.push(`unclear-mark:${mark.page}`);
        finding.unavailable_reason = parts.join(";");
        return finding;
      }
      finding.coverage_status = counted.length === 0 ? "zero" : counted.length === 1 ? "one" : "covered";
      if (counted.length === 0 && seedGates && notLive.length === 0) {
        const { band, severity } = seedBand(row.linkCount);
        finding.recommendation_seed = `add-service-page-${band}-cluster`;
        finding.severity = severity;
      }
      return finding;
    })
    .sort((a, b) => a.cluster_signature.localeCompare(b.cluster_signature));
};

const main = (): void => {
  const { manifestPath, sharedPackRoot } = parseArgs(process.argv.slice(2));
  if (!existsSync(manifestPath)) throw new CoverageRefusal("MISSING_MANIFEST", manifestPath);
  let manifest: ManifestRecord;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as ManifestRecord;
  } catch {
    throw new CoverageRefusal("MISSING_MANIFEST", manifestPath);
  }
  const runRoot = dirname(manifestPath);
  // manifest lives at <workspace>/seo/<site>/backlink-pulls/<run>/manifest.json.
  const workspaceRoot = dirname(dirname(dirname(dirname(runRoot))));
  const recorded = recordedPack(manifest);
  // D6: the pack is consulted only through the recorded binding — never by
  // folder guessing. A supplied --shared-pack-root must resolve to that
  // binding; without a recording, no pack is consulted at all.
  const outcome: PackOutcome = recorded !== undefined
    ? (() => {
        const bound = resolve(workspaceRoot, recorded.root);
        if (sharedPackRoot !== undefined && resolve(sharedPackRoot) !== bound) {
          throw new CoverageRefusal("PACK_MISMATCH", `${sharedPackRoot} differs from recorded technical_pack root ${bound}`);
        }
        return consultPack(bound, recorded.target_host, recorded.findings_sha256);
      })()
    : sharedPackRoot === undefined
      ? { kind: "unavailable", reason: "shared-pack-none: no technical_pack recorded; no pack consulted" }
      : (() => {
          if (typeof manifest.target_url !== "string" || manifest.target_url === "") {
            throw new CoverageRefusal("MANIFEST_MISSING_TARGET", manifestPath);
          }
          return consultPack(
            resolve(sharedPackRoot),
            normalizeHost(new URL(manifest.target_url).hostname),
          );
        })();
  const rows = readClusterCsv(join(runRoot, "cluster.csv"));
  const findings: CoverageFinding[] = outcome.kind === "unavailable"
    ? rows
        .map((row): CoverageFinding => ({
          detector_id: "service-page-coverage",
          cluster_id: row.normalizedLabel,
          cluster_signature: row.signature,
          cluster_anchor_count: row.linkCount,
          coverage_status: "unavailable",
          service_page_count: 0,
          service_page_urls: [],
          source_used: "unavailable",
          unavailable_reason: outcome.reason,
        }))
        .sort((a, b) => a.cluster_signature.localeCompare(b.cluster_signature))
    : inventoryFindings(rows, outcome.inventory, manifest, runRoot);
  writeJsonAtomic(join(runRoot, "analysis", "coverage-findings.json"), findings);
  process.stdout.write(`${JSON.stringify(findings, null, 2)}\n`);
};

try {
  main();
} catch (error) {
  if (error instanceof CoverageRefusal) {
    process.stderr.write(`${error.code}: ${error.detail}\n`);
    process.exit(1);
  }
  throw error;
}
