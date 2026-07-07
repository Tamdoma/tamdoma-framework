#!/usr/bin/env bun

import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { AhrefsClient, AhrefsResult, AhrefsRow, JsonScalar, JsonValue, createAhrefsClient } from "../../_shared/libraries/ahrefs-client";

type Operation = "authority-snapshot" | "keyword-surfaces";

type SourceChoice = {
  selected_source: string;
  selected_at: string;
  ahrefs_key_status: string;
  reason: string;
  capabilities_line: string;
};

type PullLogEntry = {
  operation: Operation;
  date: string;
  projected_units: number;
  actual_units: number | null;
  cost_warnings?: string[];
};

type ProvenancedRow = AhrefsRow & {
  kind: "direct";
  source: "ahrefs";
  date: string;
};

class RunnerHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`${code}: ${message}`);
    this.name = "RunnerHalt";
    this.code = code;
  }
}

// Ahrefs request floor: every API call costs at least 50 units (see
// _shared/libraries/r0-intel-method/keyword-opportunity.md, Cost discipline).
const REQUEST_FLOOR_UNITS = 50;
const ORGANIC_KEYWORDS_LIMIT = 100;
const ORGANIC_COMPETITORS_LIMIT = 10;
const MATCHING_TERMS_LIMIT = 100;

const readJsonFile = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const writeJsonAtomic = (path: string, value: JsonValue): void => {
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(tempPath, path);
};

const readSourceChoice = (runPath: string): SourceChoice => {
  const sourceChoicePath = join(runPath, "source-choice.json");
  if (!existsSync(sourceChoicePath)) {
    throw new RunnerHalt("SOURCE_CHOICE_MISSING", `${sourceChoicePath} not found; the R0 source gate must record the operator choice before any Ahrefs pull`);
  }
  const sourceChoice = readJsonFile<SourceChoice>(sourceChoicePath);
  if (sourceChoice.selected_source !== "ahrefs") {
    throw new RunnerHalt("SOURCE_CHOICE_NOT_AHREFS", `source-choice.json records selected_source=${sourceChoice.selected_source}; this leaf runs only in ahrefs mode`);
  }
  return sourceChoice;
};

const remainingUnits = (rows: AhrefsRow[]): number => {
  const values = rows.flatMap((row) => Object.entries(row))
    .filter(([key]) => /remaining/i.test(key))
    .map(([, value]) => Number(value))
    .filter((value) => Number.isFinite(value));
  if (values.length === 0) throw new RunnerHalt("API_ERROR", "limits-and-usage response does not expose remaining units");
  return values[0];
};

const projectedUnitsFor = (operation: Operation): number =>
  operation === "authority-snapshot"
    ? (3 * REQUEST_FLOOR_UNITS)
      + Math.max(REQUEST_FLOOR_UNITS, ORGANIC_KEYWORDS_LIMIT)
      + Math.max(REQUEST_FLOOR_UNITS, ORGANIC_COMPETITORS_LIMIT)
    : Math.max(REQUEST_FLOOR_UNITS, MATCHING_TERMS_LIMIT);

const preflightQuota = async (client: AhrefsClient, operation: Operation): Promise<number> => {
  const limits = await client.limitsAndUsage();
  const remaining = remainingUnits(limits.rows);
  const projected = projectedUnitsFor(operation);
  if (remaining < projected) {
    throw new RunnerHalt("AHREFS_QUOTA_BELOW_PROJECTED_NEED", `remaining=${remaining}; projected=${projected}; operation=${operation}`);
  }
  return projected;
};

const stampProvenance = (rows: AhrefsRow[], date: string): ProvenancedRow[] =>
  rows.map((row) => ({ ...row, kind: "direct", source: "ahrefs", date }));

// KD normalization: site-explorer names the field `keyword_difficulty`, keywords-explorer
// names it `difficulty`; both are 0-100 competition intensity. The row keeps the raw field
// and gains one normalized `kd` plus `kd_source_field` naming where it came from.
const normalizeKd = (rows: ProvenancedRow[]): ProvenancedRow[] =>
  rows.map((row) => {
    const kdSourceField = ["keyword_difficulty", "difficulty"].find((field) => typeof row[field] === "number");
    return kdSourceField === undefined
      ? row
      : { ...row, kd: row[kdSourceField] as JsonScalar, kd_source_field: kdSourceField };
  });

const appendPullLog = (ahrefsDir: string, entry: PullLogEntry): void => {
  const pullLogPath = join(ahrefsDir, "pull-log.json");
  const existing = existsSync(pullLogPath) ? readJsonFile<PullLogEntry[]>(pullLogPath) : [];
  writeJsonAtomic(pullLogPath, [...existing, entry] as unknown as JsonValue);
};

const collectWarnings = (results: Array<AhrefsResult<AhrefsRow>>): string[] =>
  results.flatMap((result) => result.costWarning === undefined ? [] : [result.costWarning]);

const actualUnits = (results: Array<AhrefsResult<AhrefsRow>>): number | null =>
  results.some((result) => result.costUnits === null)
    ? null
    : results.reduce((sum, result) => sum + Number(result.costUnits), 0);

const writePullOutput = (
  ahrefsDir: string,
  fileName: string,
  payload: Record<string, JsonValue>,
  operation: Operation,
  date: string,
  projected: number,
  results: Array<AhrefsResult<AhrefsRow>>,
): void => {
  mkdirSync(ahrefsDir, { recursive: true });
  writeJsonAtomic(join(ahrefsDir, fileName), payload);
  const warnings = collectWarnings(results);
  appendPullLog(ahrefsDir, {
    operation,
    date,
    projected_units: projected,
    actual_units: actualUnits(results),
    ...(warnings.length === 0 ? {} : { cost_warnings: warnings }),
  });
};

const authoritySnapshot = async (client: AhrefsClient, runPath: string, target: string, country: string, date: string, projected: number): Promise<void> => {
  const snapshot = await client.siteExplorerAuthoritySnapshot(target, date);
  const organicKeywords = await client.siteExplorerOrganicKeywords(target, country, date, ORGANIC_KEYWORDS_LIMIT);
  const organicCompetitors = await client.siteExplorerOrganicCompetitors(target, country, date, ORGANIC_COMPETITORS_LIMIT);
  writePullOutput(join(runPath, "ahrefs"), "authority-snapshot.json", {
    operation: "authority-snapshot",
    target,
    country,
    date,
    authority: stampProvenance(snapshot.rows, date) as unknown as JsonValue,
    organic_keywords: normalizeKd(stampProvenance(organicKeywords.rows, date)) as unknown as JsonValue,
    organic_competitors: stampProvenance(organicCompetitors.rows, date) as unknown as JsonValue,
  }, "authority-snapshot", date, projected, [snapshot, organicKeywords, organicCompetitors]);
};

const keywordSurfaces = async (client: AhrefsClient, runPath: string, keywords: string[], country: string, date: string, projected: number): Promise<void> => {
  const matchingTerms = await client.keywordsExplorerMatchingTerms(keywords, country, MATCHING_TERMS_LIMIT);
  writePullOutput(join(runPath, "ahrefs"), "keyword-surfaces.json", {
    operation: "keyword-surfaces",
    seed_keywords: keywords,
    country,
    date,
    matching_terms: normalizeKd(stampProvenance(matchingTerms.rows, date)) as unknown as JsonValue,
  }, "keyword-surfaces", date, projected, [matchingTerms]);
};

const argValue = (args: string[], flag: string): string => {
  const index = args.indexOf(flag);
  if (index === -1 || args[index + 1] === undefined) throw new RunnerHalt("MISSING_INPUT", flag);
  return args[index + 1];
};

const optionalArgValue = (args: string[], flag: string): string | undefined => {
  const index = args.indexOf(flag);
  if (index === -1) return undefined;
  if (args[index + 1] === undefined) throw new RunnerHalt("MISSING_INPUT", flag);
  return args[index + 1];
};

export const runOperation = async (operation: Operation, runPath: string, args: string[]): Promise<void> => {
  readSourceChoice(runPath);
  const country = optionalArgValue(args, "--country") ?? "us";
  const date = optionalArgValue(args, "--date") ?? new Date().toISOString().slice(0, 10);
  const client = createAhrefsClient();
  const projected = await preflightQuota(client, operation);
  if (operation === "authority-snapshot") {
    await authoritySnapshot(client, runPath, argValue(args, "--target"), country, date, projected);
    return;
  }
  const keywords = argValue(args, "--keywords").split(",").map((value) => value.trim()).filter((value) => value !== "");
  if (keywords.length === 0) throw new RunnerHalt("MISSING_INPUT", "--keywords must name at least one seed keyword");
  await keywordSurfaces(client, runPath, keywords, country, date, projected);
};

const main = async (): Promise<void> => {
  const [, , operationRaw, ...args] = process.argv;
  const operation = operationRaw as Operation | undefined;
  if (operation === undefined || !["authority-snapshot", "keyword-surfaces"].includes(operation)) {
    throw new RunnerHalt("MISSING_INPUT", "operation");
  }
  await runOperation(operation, argValue(args, "--run-path"), args);
  console.log(`ahrefs-pull ${operation} ok`);
};

if (import.meta.main) {
  await main();
}
