import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

// Binding gate for leaf pass-two-review-notes: a run folder is analysis-
// complete only when both reports exist non-empty, both pass-2 notes bind to
// their report's sha256 inside a leading --- frontmatter block, and both
// analysis/source-citation-{team,client}.json results record status "pass",
// empty findings, and the same report sha256. Collects every failure, printing one
// FAIL <kind>: <relative path> line per failure to stderr.

type Side = "team" | "client";

const SIDES: readonly Side[] = ["team", "client"];
const RESULT_STEMS: readonly string[] = ["source-citation"];
const RESULT_KEYS: readonly string[] = ["findings", "report", "report_sha256", "sourcing_calls", "status"];
const SOURCING_CALL_KEYS: readonly string[] = ["call", "claim", "evidence", "reason"];
const SOURCING_CALL_STATES: readonly string[] = ["supported", "unsupported", "out-of-scope"];
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;
const SHA_LINE = /^report_sha256:\s*([0-9a-f]{64})\s*$/m;
const SHA256 = /^[0-9a-f]{64}$/;

const failures: string[] = [];
const fail = (kind: string, rel: string, detail = ""): void => {
  failures.push(`FAIL ${kind}: ${rel}${detail}`);
};

const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--run-root" || args[1].startsWith("--")) {
  process.stderr.write("usage: check-analysis-completion.ts --run-root <dir>\n");
  process.exit(2);
}
const runRoot = resolve(args[1]);

const sha256File = (abs: string): string => createHash("sha256").update(readFileSync(abs)).digest("hex");

const nonEmptyFile = (rel: string): string | undefined => {
  const abs = join(runRoot, rel);
  if (!existsSync(abs) || !statSync(abs).isFile()) {
    fail("missing", rel);
    return undefined;
  }
  if (statSync(abs).size === 0) {
    fail("empty", rel);
    return undefined;
  }
  return abs;
};

const reportShas = new Map<Side, string>();
for (const side of SIDES) {
  const abs = nonEmptyFile(`report-${side}.md`);
  if (abs !== undefined) reportShas.set(side, sha256File(abs));
}

for (const side of SIDES) {
  const rel = `pass-2-note-${side}.md`;
  const abs = nonEmptyFile(rel);
  if (abs === undefined) continue;
  const block = readFileSync(abs, "utf8").match(FRONTMATTER);
  if (block === null) {
    fail("invalid", rel, " (no leading --- frontmatter block)");
    continue;
  }
  const sha = block[1].match(SHA_LINE);
  if (sha === null) {
    fail("invalid", rel, " (no report_sha256: <64-hex> line in frontmatter)");
    continue;
  }
  const expected = reportShas.get(side);
  if (expected !== undefined && sha[1] !== expected) {
    fail("sha-mismatch", rel, ` (recorded sha256 does not match report-${side}.md)`);
  }
}

for (const side of SIDES) {
  for (const stem of RESULT_STEMS) {
    const rel = `analysis/${stem}-${side}.json`;
    const abs = nonEmptyFile(rel);
    if (abs === undefined) continue;
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(abs, "utf8"));
    } catch {
      fail("invalid", rel, " (unparseable JSON)");
      continue;
    }
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      fail("invalid", rel, " (not a JSON object)");
      continue;
    }
    const record = data as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    if (keys.join(",") !== RESULT_KEYS.join(",")) {
      const missing = RESULT_KEYS.filter((k) => !keys.includes(k));
      const detail = missing.length > 0 ? `, missing: ${missing.join(",")}` : "";
      fail("invalid", rel, ` (keys: ${keys.join(",")}${detail})`);
      continue;
    }
    if (record.report !== `report-${side}.md`) {
      fail("invalid", rel, ` (report=${JSON.stringify(record.report)}, expected report-${side}.md)`);
    }
    if (record.status !== "pass") {
      fail("status", rel, ` (status=${JSON.stringify(record.status)})`);
    }
    if (!Array.isArray(record.findings)) {
      fail("invalid", rel, " (findings is not an array)");
    } else if (record.findings.length > 0) {
      fail("findings", rel, ` (${JSON.stringify(record.findings)})`);
    }
    const sha = record.report_sha256;
    if (typeof sha !== "string" || !SHA256.test(sha)) {
      fail("invalid", rel, " (report_sha256 is not 64-hex)");
    } else {
      const expected = reportShas.get(side);
      if (expected !== undefined && sha !== expected) {
        fail("sha-mismatch", rel, ` (recorded sha256 does not match report-${side}.md)`);
      }
    }
    const calls = record.sourcing_calls;
    if (!Array.isArray(calls)) {
      fail("invalid", rel, " (sourcing_calls is not an array)");
    } else {
      calls.forEach((entry: unknown, index: number): void => {
        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
          fail("invalid", rel, ` (sourcing_calls[${index}] is not an object)`);
          return;
        }
        const row = entry as Record<string, unknown>;
        const entryKeys = Object.keys(row).sort();
        if (entryKeys.join(",") !== SOURCING_CALL_KEYS.join(",")) {
          fail("invalid", rel, ` (sourcing_calls[${index}] keys: ${entryKeys.join(",")})`);
          return;
        }
        if (typeof row.call !== "string" || !SOURCING_CALL_STATES.includes(row.call)) {
          fail("invalid", rel, ` (sourcing_calls[${index}].call=${JSON.stringify(row.call)})`);
        }
        for (const field of ["claim", "evidence", "reason"]) {
          if (typeof row[field] !== "string" || (row[field] as string).trim() === "") {
            fail("invalid", rel, ` (sourcing_calls[${index}].${field} is blank)`);
          }
        }
      });
    }
  }
}

if (failures.length > 0) {
  process.stderr.write(`${failures.join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`analysis completion ok: ${runRoot}\n`);
