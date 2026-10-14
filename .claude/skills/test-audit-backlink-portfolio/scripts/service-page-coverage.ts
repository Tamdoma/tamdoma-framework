#!/usr/bin/env bun

// Entry for coverage-unavailable-guard D1-D3: one CoverageFinding per
// cluster.csv row, all "unavailable" while no declared page_inventory exists
// in the shared technical pack. Deterministic: no network, no sitemap read.
// Usage: service-page-coverage.ts --manifest <run>/manifest.json [--shared-pack-root <dir>]

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { normalizeHost, RunnerHalt, verifyPack } from "./select-technical-pack";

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
  target_url?: unknown;
  technical_pack?: unknown;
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

// A supplied pack is verified before it is read: verifyPack is the single
// refusal path, shared by selection, manifest recording and this entry. A
// RunnerHalt becomes unavailable_reason `shared-pack-refused:<CODE>: <detail>`
// — a rejected pack ends sourcing, it does not end the run.
const verifiedUnavailableReason = (packDir: string, targetHost: string, expectSha256?: string): string => {
  try {
    verifyPack(packDir, targetHost, expectSha256);
  } catch (error) {
    if (error instanceof RunnerHalt) return `shared-pack-refused:${error.code}: ${error.message}`;
    throw error;
  }
  return unavailableReason(packDir);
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
  // manifest lives at <workspace>/seo/<site>/backlink-pulls/<run>/manifest.json.
  const workspaceRoot = dirname(dirname(dirname(dirname(runRoot))));
  const recorded = recordedPack(manifest);
  // D6: the pack is consulted only through the recorded binding — never by
  // folder guessing. A supplied --shared-pack-root must resolve to that
  // binding; without a recording, no pack is consulted at all.
  const reason = recorded !== undefined
    ? (() => {
        const bound = resolve(workspaceRoot, recorded.root);
        if (sharedPackRoot !== undefined && resolve(sharedPackRoot) !== bound) {
          throw new CoverageRefusal("PACK_MISMATCH", `${sharedPackRoot} differs from recorded technical_pack root ${bound}`);
        }
        return verifiedUnavailableReason(bound, recorded.target_host, recorded.findings_sha256);
      })()
    : sharedPackRoot === undefined
      ? "shared-pack-none: no technical_pack recorded; no pack consulted"
      : (() => {
          if (typeof manifest.target_url !== "string" || manifest.target_url === "") {
            throw new CoverageRefusal("MANIFEST_MISSING_TARGET", manifestPath);
          }
          return verifiedUnavailableReason(
            resolve(sharedPackRoot),
            normalizeHost(new URL(manifest.target_url).hostname),
          );
        })();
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
