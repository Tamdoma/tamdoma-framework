#!/usr/bin/env bun
// Schema producer gate self-check: on a synthetic repo the gate exits 1
// naming every schema whose bytes changed without a top-level version bump
// (worktree, staged, committed, renamed), exits 0 for bumped/added/deleted
// changes, and reports a SchemaVersionError for an unreadable version.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { git } from "./fixture-harness";
import { fileURLToPath } from "node:url";

const NL: string = String.fromCharCode(10);
const GATE: string = fileURLToPath(new URL("../scripts/schema-producer-gate.ts", import.meta.url));
const SCHEMA: string = ".claude/schemas/example.schema.yaml";
const V1: string = "version: 1.0.0" + NL + "name: example" + NL;
const V1_EDITED: string = "version: 1.0.0" + NL + "name: edited" + NL;
const V2: string = "version: 2.0.0" + NL + "name: example" + NL;

type GateResult = { exitCode: number; stdout: string; stderr: string };

const BASE_ARGS: readonly string[] = ["--base", "main"];

// Every run strips AKROGON_BASE from the inherited env (the seat exports it)
// so only an explicit opts.env can reach the gate. Calls without opts supply
// --base main, the migration default for existing cases.
const runGate = (cwd: string, opts?: { args?: readonly string[]; env?: Record<string, string> }): GateResult => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env["AKROGON_BASE"];
  if (opts !== undefined && opts.env !== undefined) {
    for (const key of Object.keys(opts.env)) { env[key] = opts.env[key]; }
  }
  const args: readonly string[] = opts === undefined || opts.args === undefined ? BASE_ARGS : opts.args;
  const result = spawnSync("bun", [GATE].concat(args as string[]), { cwd: cwd, env: env, encoding: "utf8", timeout: 120000 });
  if (result.error !== undefined) {
    throw new Error("gate spawn failed: " + result.error.message);
  }
  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout === null || result.stdout === undefined ? "" : String(result.stdout),
    stderr: result.stderr === null || result.stderr === undefined ? "" : String(result.stderr),
  };
};

const repo = (): string => {
  const dir: string = mkdtempSync(path.join(tmpdir(), "schema-gate-"));
  git(dir, ["init", "-b", "main"]);
  git(dir, ["config", "user.email", "fixtures@example.com"]);
  git(dir, ["config", "user.name", "Fixture Runner"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
  mkdirSync(path.join(dir, ".claude/schemas"), { recursive: true });
  writeFileSync(path.join(dir, SCHEMA), V1);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "schemas base"]);
  return dir;
};

const writeSchema = (dir: string, rel: string, content: string): void => {
  mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  writeFileSync(path.join(dir, rel), content);
};

type GateFailure = { error: string; context: { unbumped_paths?: string[] } };
type GateReport = { unbumped_paths: string[]; baseline?: { base_input: string; base_ref: string; head_ref: string; merge_base: string }; evidence: { kind: string; path?: string; postPath?: string; version?: string }[] };

const expectFlagged = (label: string, dir: string, named: string, opts?: { args?: readonly string[]; env?: Record<string, string> }): void => {
  const run: GateResult = runGate(dir, opts);
  if (run.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(run.exitCode) + " out=" + run.stdout.slice(0, 500));
  }
  const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
  if (parsed.error !== "SchemaVersionBumpRequired") {
    throw new Error(label + ": expected SchemaVersionBumpRequired, got " + run.stderr.slice(0, 300));
  }
  if (!(parsed.context.unbumped_paths ?? []).includes(named)) {
    throw new Error(label + ": " + named + " not in unbumped_paths " + JSON.stringify(parsed.context.unbumped_paths));
  }
  process.stdout.write(label + "-ok" + NL);
};

const expectClean = (label: string, dir: string, opts?: { args?: readonly string[]; env?: Record<string, string> }): GateReport => {
  const run: GateResult = runGate(dir, opts);
  if (run.exitCode !== 0) {
    throw new Error(label + ": expected exit 0, got " + String(run.exitCode) + " err=" + run.stderr.slice(0, 500));
  }
  const parsed: GateReport = JSON.parse(run.stdout) as GateReport;
  if (parsed.unbumped_paths.length !== 0) {
    throw new Error(label + ": unbumped_paths not empty " + JSON.stringify(parsed.unbumped_paths));
  }
  process.stdout.write(label + "-ok" + NL);
  return parsed;
};

// Clean repo: no schema diff, exit 0.
{
  const dir: string = repo();
  expectClean("schema-gate-clean", dir);
  rmSync(dir, { recursive: true, force: true });
}

// Worktree edit without a version bump is flagged.
{
  const dir: string = repo();
  writeSchema(dir, SCHEMA, V1_EDITED);
  expectFlagged("schema-gate-unbumped-worktree", dir, SCHEMA);
  rmSync(dir, { recursive: true, force: true });
}

// Staged edit without a version bump is flagged.
{
  const dir: string = repo();
  writeSchema(dir, SCHEMA, V1_EDITED);
  git(dir, ["add", SCHEMA]);
  expectFlagged("schema-gate-unbumped-staged", dir, SCHEMA);
  rmSync(dir, { recursive: true, force: true });
}

// Committed edit on a branch without a version bump is flagged.
{
  const dir: string = repo();
  git(dir, ["checkout", "-b", "work"]);
  writeSchema(dir, SCHEMA, V1_EDITED);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "schema edit"]);
  expectFlagged("schema-gate-unbumped-committed", dir, SCHEMA);
  rmSync(dir, { recursive: true, force: true });
}

// Same edit with a version bump passes.
{
  const dir: string = repo();
  writeSchema(dir, SCHEMA, V2);
  expectClean("schema-gate-bumped-worktree", dir);
  rmSync(dir, { recursive: true, force: true });
}

// An untracked new schema is reported as added, not unbumped.
{
  const dir: string = repo();
  const added: string = ".claude/schemas/new.schema.yaml";
  writeSchema(dir, added, V1);
  const report: GateReport = expectClean("schema-gate-added", dir);
  const hit = report.evidence.some((e): boolean => e.kind === "added" && e.path === added && e.version === "1.0.0");
  if (!hit) {
    throw new Error("schema-gate-added: added evidence missing " + JSON.stringify(report.evidence));
  }
  rmSync(dir, { recursive: true, force: true });
}

// A deleted schema is reported and not flagged.
{
  const dir: string = repo();
  git(dir, ["rm", "-q", SCHEMA]);
  const report: GateReport = expectClean("schema-gate-deleted", dir);
  const hit = report.evidence.some((e): boolean => e.kind === "deleted" && e.path === SCHEMA);
  if (!hit) {
    throw new Error("schema-gate-deleted: deleted evidence missing " + JSON.stringify(report.evidence));
  }
  rmSync(dir, { recursive: true, force: true });
}

// A rename plus body edit without a bump is flagged under the new path.
{
  const dir: string = repo();
  const renamed: string = ".claude/schemas/renamed.schema.yaml";
  git(dir, ["mv", SCHEMA, renamed]);
  writeSchema(dir, renamed, V1_EDITED);
  git(dir, ["add", "-A"]);
  expectFlagged("schema-gate-renamed-unbumped", dir, renamed);
  rmSync(dir, { recursive: true, force: true });
}

// AKROGON_BASE alone (no flag) flags a committed unbumped change.
{
  const dir: string = repo();
  git(dir, ["checkout", "-b", "work"]);
  writeSchema(dir, SCHEMA, V1_EDITED);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "schema edit"]);
  expectFlagged("schema-gate-env-base-committed", dir, SCHEMA, { args: [], env: { AKROGON_BASE: "main" } });
  rmSync(dir, { recursive: true, force: true });
}

// No base at all fails with a UsageError naming AKROGON_BASE and --base.
{
  const dir: string = repo();
  const run: GateResult = runGate(dir, { args: [] });
  if (run.exitCode !== 1) {
    throw new Error("schema-gate-missing-base: expected exit 1, got " + String(run.exitCode));
  }
  const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
  if (parsed.error !== "UsageError") {
    throw new Error("schema-gate-missing-base: expected UsageError, got " + run.stderr.slice(0, 300));
  }
  if (!run.stderr.includes("AKROGON_BASE") || !run.stderr.includes("--base")) {
    throw new Error("schema-gate-missing-base: stderr must name AKROGON_BASE and --base, got " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-missing-base-ok" + NL);
  rmSync(dir, { recursive: true, force: true });
}

// --base naming a non-main ref flags an unbumped worktree change; a bogus
// AKROGON_BASE alongside proves the flag wins over the env.
{
  const dir: string = repo();
  writeSchema(dir, SCHEMA, V1_EDITED);
  expectFlagged("schema-gate-flag-base-worktree", dir, SCHEMA, { args: ["--base", "HEAD"], env: { AKROGON_BASE: "no-such-ref" } });
  rmSync(dir, { recursive: true, force: true });
}

// A clean run reports baseline.base_input and baseline.base_ref in stdout.
{
  const dir: string = repo();
  const report: GateReport = expectClean("schema-gate-baseline-fields", dir, { args: ["--base", "HEAD"] });
  const expectedHead: string = git(dir, ["rev-parse", "HEAD"]);
  if (report.baseline === undefined || report.baseline.base_input !== "HEAD" || report.baseline.base_ref !== expectedHead || report.baseline.head_ref !== expectedHead) {
    throw new Error("schema-gate-baseline-fields: bad baseline " + JSON.stringify(report.baseline));
  }
  rmSync(dir, { recursive: true, force: true });
}

// A schema without a top-level version reports SchemaVersionError, exit 1.
{
  const dir: string = repo();
  writeSchema(dir, SCHEMA, "name: no-version" + NL);
  const run: GateResult = runGate(dir);
  if (run.exitCode !== 1) {
    throw new Error("schema-gate-missing-version: expected exit 1, got " + String(run.exitCode));
  }
  const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
  if (parsed.error !== "SchemaVersionError") {
    throw new Error("schema-gate-missing-version: expected SchemaVersionError, got " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-missing-version-ok" + NL);
  rmSync(dir, { recursive: true, force: true });
}
