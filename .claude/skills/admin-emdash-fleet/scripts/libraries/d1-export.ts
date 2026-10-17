import { appendFileSync, writeFileSync } from "node:fs";
import { assertValidSchema } from "../../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import type { WranglerRunner } from "../../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { fleetHalt } from "./halt";

const PHASE = "d1-export";
const DISCOVER = "SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name";
// Search indexes and their shadow tables are rebuilt from content, never restored from a dump.
const FTS_NAME = /^_emdash_fts_/;
// D1's own bookkeeping tables hold nothing a restore needs.
const SYSTEM_TABLE = /^(?:sqlite_|_cf_)/;

type SchemaRow = { type: string; name: string; tbl_name: string; sql: string | null };
type DiscoverReply = Array<{ results: SchemaRow[] }>;

const schemaRowSchema = {
  type: "object",
  required: ["type", "name", "tbl_name", "sql"],
  properties: {
    type: { type: "string", minLength: 1 },
    name: { type: "string", minLength: 1 },
    tbl_name: { type: "string" },
    sql: { anyOf: [{ type: "string" }, { type: "null" }] },
  },
};
const discoverSchema = {
  type: "array",
  minItems: 1,
  items: { type: "object", required: ["results"], properties: { results: { type: "array", items: schemaRowSchema } } },
};

const discover = async (runner: WranglerRunner, dbName: string): Promise<SchemaRow[]> => {
  const reply = await runner.json<DiscoverReply>(
    ["d1", "execute", dbName, "--remote", "--json", "--command", DISCOVER],
    `${PHASE}/d1-discover`,
    "EMDASH_RESOURCE_CREATE_FAILED",
  );
  assertValidSchema(discoverSchema, reply, "d1 sqlite_master discovery");
  return reply[0].results;
};

// A by-name export reproduces tables, indexes and triggers only: a view or a foreign
// virtual table would silently leave the dump without its definition.
const assertExportable = (rows: SchemaRow[]): void => {
  const unsupported = rows.find(
    (row) => row.type === "view" || (row.type === "table" && row.sql?.startsWith("CREATE VIRTUAL TABLE") === true && !FTS_NAME.test(row.name)),
  );
  if (unsupported === undefined) return;
  fleetHalt("EXPORT_UNSUPPORTED_OBJECT", `by-name export cannot reproduce ${unsupported.type} ${unsupported.name}`, {
    object_type: unsupported.type,
    object_name: unsupported.name,
  });
};

const exportedTables = (rows: SchemaRow[]): string[] =>
  rows.filter((row) => row.type === "table" && !FTS_NAME.test(row.name) && !SYSTEM_TABLE.test(row.name)).map((row) => row.name);

const writeExport = async (runner: WranglerRunner, dbName: string, tables: string[], outFile: string): Promise<void> => {
  if (tables.length === 0) {
    writeFileSync(outFile, "");
    return;
  }
  const args = ["d1", "export", dbName, "--remote", ...tables.flatMap((table) => ["--table", table]), "--output", outFile];
  await runner.exportToFile(args, outFile);
};

const canonicalRows = (rows: SchemaRow[]): string[] => rows.map((row) => JSON.stringify(row)).sort();

// The export walks the tables one by one, so a concurrent DDL change would land in the dump
// half-applied. Comparing sqlite_master before and after proves the dump is one snapshot.
const assertUnchanged = (before: SchemaRow[], after: SchemaRow[]): void => {
  const first = canonicalRows(before);
  const second = canonicalRows(after);
  if (first.length === second.length && first.every((row, index) => row === second[index])) return;
  fleetHalt("EXPORT_SCHEMA_CHANGED", `sqlite_master changed during the export: ${first.length} objects before, ${second.length} after`, {});
};

// sqlite_master keeps index and trigger definitions but no rows, and wrangler's table export omits them.
const definitions = (rows: SchemaRow[]): string =>
  rows
    .filter((row) => (row.type === "index" || row.type === "trigger") && !FTS_NAME.test(row.name) && !FTS_NAME.test(row.tbl_name))
    .flatMap((row) => (row.sql === null ? [] : [`${row.sql.trimEnd()};\n`]))
    .join("");

export const exportD1ByName = async (runner: WranglerRunner, dbName: string, outFile: string): Promise<void> => {
  const before = await discover(runner, dbName);
  assertExportable(before);
  await writeExport(runner, dbName, exportedTables(before), outFile);
  assertUnchanged(before, await discover(runner, dbName));
  appendFileSync(outFile, definitions(before));
};
