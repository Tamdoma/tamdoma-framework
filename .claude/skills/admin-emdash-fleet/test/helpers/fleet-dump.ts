import type { ReplayResult } from "../../../_shared/scripts/recording-replay";

// The two index/trigger statements the fts-discover-schema recording reports
// outside _emdash_fts_*: backup appends them after the by-name export, so the
// recorded world keeps them identical for every test.
export const APPENDED_SQL =
  "CREATE INDEX idx_ec_blog_status ON ec_blog(status);\n" +
  "CREATE TRIGGER audit_blog_insert AFTER INSERT ON ec_blog BEGIN INSERT INTO audit_log VALUES (new.id); END;\n";

export const withAppended = (tablesSql: string): string =>
  tablesSql.endsWith("\n") ? tablesSql + APPENDED_SQL : `${tablesSql}\n${APPENDED_SQL}`;

// Test-side mirror of export-tool.py's sorted-equal canonicalization: drop the
// CREATE ... IF NOT EXISTS flag and the whitespace before the terminating
// semicolon, the two text forms old whole exports carry that sqlite_master
// never reproduces. Apply per statement, not to raw text.
export const canonicalizeStatement = (statement: string): string => {
  const body = statement.trim();
  const withoutFlag = body.replace(/^(\s*CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX|TRIGGER|VIRTUAL\s+TABLE))\s+IF\s+NOT\s+EXISTS\s+/i, "$1 ");
  return withoutFlag.replace(/\s+;$/, ";");
};

export const canonicalizeDump = (sql: string): string =>
  sql
    .split(/(?<=;)\n/)
    .map((statement) => canonicalizeStatement(statement))
    .join("\n");

// Row type of the recorded fts-discover-schema answer.
export type MasterRow = { type: string; name: string; tbl_name: string; sql: string | null };

// ReplayResult.stdout for fts-discover-schema is the JSON reply wrangler
// --json prints: [{results: MasterRow[], ...}]. Mutating it is the sanctioned
// fault injection: parse, transform the rows, reserialize.
export const withDiscoverRows = (result: ReplayResult, transform: (rows: MasterRow[]) => MasterRow[]): ReplayResult => ({
  ...result,
  stdout: JSON.stringify(JSON.parse(result.stdout).map((reply: { results: MasterRow[] }) => ({ ...reply, results: transform(reply.results) }))),
});
