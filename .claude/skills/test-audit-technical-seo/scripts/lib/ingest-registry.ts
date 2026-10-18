import { readFileSync } from "node:fs";

// Single source of truth for the handler registry declared in
// subroutines/validation/spider-findings-ingest.md. Read by
// check-ingest-input-completeness.ts and by the drift/column tests, so the
// markdown table stays the authority and no second copy can drift.

export type ExportTier = "core" | "extended" | "full";

export interface DeclaredSelector {
  name: string;
  tier: ExportTier;
}

export interface HandlerRow {
  handler: string;
  patterns: string[];
  selectors: DeclaredSelector[] | null; // null = no Export Selector cell declared
  requiredColumns: string[];
  optionalColumns: string[];
}

const TIER_ORDER: Record<ExportTier, number> = { core: 0, extended: 1, full: 2 };

const unquote = (cell: string): string => cell.trim().replace(/^`|`$/g, "");

// `Name`@`tier` or a comma-separated list of the same; — or none() = no selector.
const parseSelectors = (cell: string): DeclaredSelector[] | null => {
  const trimmed = cell.trim();
  if (trimmed === "" || trimmed === "—" || trimmed === "-" || trimmed === "none") return [];
  const out: DeclaredSelector[] = [];
  for (const part of trimmed.split(",")) {
    const m = part.trim().match(/^`([^`]+)`@`(core|extended|full)`$/);
    if (!m) throw new Error(`ingest-registry: unparseable Export Selector cell "${part.trim()}"`);
    out.push({ name: m[1], tier: m[2] as ExportTier });
  }
  return out;
};

const parseColumnList = (cell: string): string[] => {
  const trimmed = cell.trim();
  if (trimmed === "" || trimmed === "—" || trimmed === "-") return [];
  return trimmed
    .split(",")
    .map((part) => unquote(part))
    .filter((name) => name !== "");
};

// Filename normalization from the subroutine's Discovery Rules.
export const normalizeExportName = (fileName: string): string =>
  fileName
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[\s\-()]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

// Pattern families are comma-separated normalized names; a `*_` wildcard tail
// (security_missing_*_header) matches prefix + suffix.
export const patternMatches = (pattern: string, normalizedFile: string): boolean => {
  const p = pattern.replace(/_+/g, "_").replace(/^_|_$/g, "");
  if (p.includes("*")) {
    const [prefix, suffix] = p.split("*", 2).map((s) => s.replace(/^_+|_+$/g, ""));
    return normalizedFile.startsWith(prefix) && (suffix === "" || normalizedFile.endsWith(suffix)) && normalizedFile.length > prefix.length + suffix.length;
  }
  return normalizedFile === p;
};

const splitRow = (line: string): string[] => {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|")) return [];
  const cells = trimmed
    .slice(1)
    .split("|")
    .map((cell) => cell.trim());
  if (cells.length > 0 && cells[cells.length - 1] === "") cells.pop();
  return cells;
};

const isSeparatorRow = (cells: string[]): boolean => cells.every((c) => /^:?-+:?$/.test(c) && c.includes("-"));

// Parses every registry table (Tab, Bulk, Saved Reports, Run Artifacts) that
// carries a Handler column. Column positions are read from each table's own
// header so tables with different shapes (Shape vs Required Columns) both parse.
export const parseIngestRegistry = (mdPath: string): HandlerRow[] => {
  const rows: HandlerRow[] = [];
  let header: string[] | null = null;

  for (const line of readFileSync(mdPath, "utf8").split("\n")) {
    const cells = splitRow(line);
    if (cells.length === 0) {
      header = null;
      continue;
    }
    const lower = cells.map((c) => c.toLowerCase());
    if (lower[0] === "handler") {
      header = lower;
      continue;
    }
    if (header === null || isSeparatorRow(cells)) continue;

    const at = (name: string): string => {
      const idx = header!.indexOf(name);
      return idx === -1 || idx >= cells.length ? "" : cells[idx];
    };

    const handler = unquote(at("handler"));
    if (handler === "") continue;

    const patternCell = at("pattern family") || at("file");
    const selectorCell = at("export selector");
    const selectorIdx = header.indexOf("export selector");
    const selectors = selectorIdx === -1 ? null : parseSelectors(selectorCell);

    rows.push({
      handler,
      patterns: parseColumnList(patternCell),
      selectors,
      requiredColumns: parseColumnList(at("required columns")),
      optionalColumns: parseColumnList(at("optional columns")),
    });
  }
  return rows;
};

export const selectorsAtOrBelow = (row: HandlerRow, tier: ExportTier): DeclaredSelector[] =>
  (row.selectors ?? []).filter((s) => TIER_ORDER[s.tier] <= TIER_ORDER[tier]);
