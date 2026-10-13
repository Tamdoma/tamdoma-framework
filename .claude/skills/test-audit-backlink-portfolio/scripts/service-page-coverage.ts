#!/usr/bin/env bun

// Entry for coverage-unavailable-guard D1-D3: one CoverageFinding per
// cluster.csv row, all "unavailable" while no declared page_inventory exists
// in the shared technical pack. Deterministic: no network, no sitemap read.
// Usage: service-page-coverage.ts --manifest <run>/manifest.json [--shared-pack-root <dir>]

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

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
  coverage_status: "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "unavailable";
  unavailable_reason: string;
}

interface ManifestRecord {
  site_slug?: unknown;
  target_site_tokens?: { cluster_taxonomy?: Record<string, string[]> };
}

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

// D3 probe: the only pack states this leaf distinguishes. A declared
// page_inventory is inventory-leaf territory; this entry still reports
// unavailable, with a reason naming what was found.
const unavailableReason = (sharedPackRoot: string): string => {
  const findingsPath = join(sharedPackRoot, "findings.json");
  if (!existsSync(findingsPath)) {
    return `shared-pack-missing-findings: no findings.json at ${sharedPackRoot}`;
  }
  let pack: unknown;
  try {
    pack = JSON.parse(readFileSync(findingsPath, "utf8"));
  } catch {
    return `shared-pack-missing-findings: no findings.json at ${sharedPackRoot}`;
  }
  if (typeof pack === "object" && pack !== null && "page_inventory" in pack) {
    return `page-inventory-not-implemented: page_inventory declared in ${findingsPath}`;
  }
  return `shared-pack-no-page-inventory: no declared page_inventory in ${findingsPath}`;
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
  const packRoot = sharedPackRoot ?? (() => {
    if (typeof manifest.site_slug !== "string" || manifest.site_slug === "") {
      throw new CoverageRefusal("MANIFEST_MISSING_SITE_SLUG", manifestPath);
    }
    return join(".spec", "shared", "deliverables", "seo", "technical-seo-audit", manifest.site_slug);
  })();
  const reason = unavailableReason(packRoot);
  const findings: CoverageFinding[] = readClusterCsv(join(runRoot, "cluster.csv"))
    .map((row) => ({
      detector_id: "service-page-coverage",
      cluster_id: row.normalizedLabel,
      cluster_signature: row.signature,
      cluster_anchor_count: row.linkCount,
      coverage_status: "unavailable",
      service_page_count: 0,
      service_page_urls: [],
      source_used: "unavailable",
      unavailable_reason: reason,
    }))
    .sort((a, b) => a.cluster_signature.localeCompare(b.cluster_signature));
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
