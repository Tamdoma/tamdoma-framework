import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseCsv } from "./lib/parse-csv";
import {
  normalizeExportName,
  parseIngestRegistry,
  patternMatches,
  selectorsAtOrBelow,
  type ExportTier,
} from "./lib/ingest-registry";

// Full-tier ingest preflight (plan D5): a crawl whose manifest export_tier
// promises a handler's declared selectors must deliver the export file with
// every declared required column. Missing files or columns are an incomplete
// input (exit 1) — never a data_not_available gap at full tier, and lower
// tiers check only their own promised selectors so partial ingest is
// unchanged. Rows without a crawl selector (pagespeed, schema-values, the
// page-inventory mapper) are outside this check by design.

const INGEST_MD = join(import.meta.dir, "..", "subroutines", "validation", "spider-findings-ingest.md");

interface IncompleteEntry {
  handler: string;
  missing_files: string[];
  missing_columns: { file: string; columns: string[] }[];
}

const failUsage = (msg: string): never => {
  console.error(`check-ingest-input-completeness: ${msg}`);
  console.error("usage: bun check-ingest-input-completeness.ts --manifest-path <path>");
  process.exit(2);
};

const csvHeaderColumns = (path: string): string[] => {
  const first = readFileSync(path, "utf8").replace(/^﻿/, "").split(/\r?\n/, 1)[0];
  return parseCsv(first)[0] ?? [];
};

const main = (): void => {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== "--manifest-path") {
    failUsage(`expected --manifest-path <path>, got ${JSON.stringify(args)}`);
  }
  const manifestPath = args[1];
  if (!existsSync(manifestPath)) {
    failUsage(`manifest not found: ${manifestPath}`);
  }

  const parsedJson: unknown = (() => {
    try {
      return JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch (error) {
      failUsage(`manifest is not JSON: ${(error as Error).message}`);
    }
  })();
  if (parsedJson === null || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
    failUsage("manifest is not a JSON object");
  }
  const manifest = parsedJson as { export_tier?: unknown };
  const tier = manifest.export_tier;
  if (tier !== "core" && tier !== "extended" && tier !== "full") {
    failUsage(`manifest export_tier must be core|extended|full, got ${JSON.stringify(tier)}`);
  }

  const rawDir = join(dirname(manifestPath), "raw");
  const rawFiles = existsSync(rawDir)
    ? readdirSync(rawDir).map((f) => ({ name: f, normalized: normalizeExportName(f) }))
    : [];

  const incomplete: IncompleteEntry[] = [];

  for (const row of parseIngestRegistry(INGEST_MD)) {
    if (selectorsAtOrBelow(row, tier as ExportTier).length === 0) continue;
    if (row.patterns.length === 0) continue; // run-artifact rows name a File, not a pattern family
    const entry: IncompleteEntry = { handler: row.handler, missing_files: [], missing_columns: [] };
    const hit = rawFiles.find((f) => row.patterns.some((pattern) => patternMatches(pattern, f.normalized)));
    if (hit === undefined) {
      entry.missing_files.push(...row.patterns.map((p) => `${p}.csv`));
    } else {
      const headers = new Set(csvHeaderColumns(join(rawDir, hit.name)));
      const absent = row.requiredColumns.filter((col) => !headers.has(col));
      if (absent.length > 0) entry.missing_columns.push({ file: hit.name, columns: absent });
    }
    if (entry.missing_files.length > 0 || entry.missing_columns.length > 0) incomplete.push(entry);
  }

  if (incomplete.length === 0) {
    console.log(JSON.stringify({ complete: true }));
    return;
  }
  console.log(JSON.stringify({ incomplete }, null, 2));
  process.exit(1);
};

main();
