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

// A clone of a local repo gets refs/remotes/origin/HEAD -> origin/main for
// free; both paths are returned so the caller can remove both.
const repoWithOrigin = (): { clone: string; origin: string } => {
  const origin: string = repo();
  const clone: string = path.join(mkdtempSync(path.join(tmpdir(), "schema-gate-clone-")), "clone");
  git(tmpdir(), ["clone", "-q", origin, clone]);
  git(clone, ["config", "user.email", "fixtures@example.com"]);
  git(clone, ["config", "user.name", "Fixture Runner"]);
  git(clone, ["config", "commit.gpgsign", "false"]);
  return { clone, origin };
};

const writeSchema = (dir: string, rel: string, content: string): void => {
  mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  writeFileSync(path.join(dir, rel), content);
};

type GateFailure = { error: string; context: { unbumped_paths?: string[] } };
type GateReport = { unbumped_paths: string[]; skipped?: boolean; reason?: string; baseline?: { base_input: string; base_source: string; base_ref: string; head_ref: string; merge_base: string }; evidence: { kind: string; path?: string; postPath?: string; version?: string }[] };

const MARKER_PATH: string = ".claude/installed-release";

const writeMarker = (dir: string): void => {
  writeFileSync(path.join(dir, MARKER_PATH), "0".repeat(40) + NL);
};

// Consumer-installed skip: the gate exits 0 with the skip record naming the
// marker path, before any base resolution is attempted.
const expectSkipped = (label: string, dir: string, opts?: { args?: readonly string[]; env?: Record<string, string> }): void => {
  const run: GateResult = runGate(dir, opts);
  if (run.exitCode !== 0) {
    throw new Error(label + ": expected exit 0 skip, got " + String(run.exitCode) + " err=" + run.stderr.slice(0, 500));
  }
  const parsed: GateReport = JSON.parse(run.stdout) as GateReport;
  if (parsed.skipped !== true) {
    throw new Error(label + ": expected skipped true, got " + run.stdout.slice(0, 400));
  }
  if (parsed.reason === undefined || !parsed.reason.includes(MARKER_PATH)) {
    throw new Error(label + ": reason must name " + MARKER_PATH + ", got " + JSON.stringify(parsed.reason));
  }
  if (parsed.unbumped_paths === undefined || parsed.unbumped_paths.length !== 0) {
    throw new Error(label + ": unbumped_paths must be [], got " + JSON.stringify(parsed.unbumped_paths));
  }
  process.stdout.write(label + "-ok" + NL);
};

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

// --base naming a non-main ref flags an unbumped worktree change; a bogus
// AKROGON_BASE alongside proves the flag wins over the env.
{
  const dir: string = repo();
  writeSchema(dir, SCHEMA, V1_EDITED);
  expectFlagged("schema-gate-flag-base-worktree", dir, SCHEMA, { args: ["--base", "HEAD"], env: { AKROGON_BASE: "no-such-ref" } });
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

// A clone whose HEAD equals origin/HEAD runs clean with no argument and no
// AKROGON_BASE, recording base_input origin/HEAD and base_source origin/HEAD.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  const report: GateReport = expectClean("schema-gate-origin-head-clean", clone, { args: [] });
  const head: string = git(clone, ["rev-parse", "HEAD"]);
  if (report.baseline === undefined || report.baseline.base_input !== "origin/HEAD" || report.baseline.base_source !== "origin/HEAD" || report.baseline.base_ref !== head || report.baseline.head_ref !== head || report.baseline.merge_base !== head) {
    throw new Error("schema-gate-origin-head-clean: bad baseline " + JSON.stringify(report.baseline));
  }
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// An unbumped schema change committed on a branch ahead of origin/HEAD is
// flagged when origin/HEAD is the implicit base.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  git(clone, ["checkout", "-b", "work"]);
  writeSchema(clone, SCHEMA, V1_EDITED);
  git(clone, ["add", "-A"]);
  git(clone, ["commit", "-m", "schema edit"]);
  expectFlagged("schema-gate-origin-head-unbumped", clone, SCHEMA, { args: [] });
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// A local origin/HEAD branch must neither shadow the remote default nor
// supply an implicit base after the remote is removed.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  try {
    git(clone, ["checkout", "-b", "origin/HEAD"]);
    writeSchema(clone, SCHEMA, V1_EDITED);
    git(clone, ["add", "-A"]);
    git(clone, ["commit", "-m", "schema edit on shadow branch"]);
    expectFlagged("schema-gate-shadowed-origin-head", clone, SCHEMA, { args: [] });
    git(clone, ["remote", "remove", "origin"]);
    const run: GateResult = runGate(clone, { args: [] });
    const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
    if (run.exitCode !== 1 || parsed.error !== "UsageError") {
      throw new Error("schema-gate-shadowed-origin-head: expected UsageError without the remote, got exit " + String(run.exitCode) + " " + run.stderr.slice(0, 300));
    }
  } finally {
    rmSync(path.dirname(clone), { recursive: true, force: true });
    rmSync(origin, { recursive: true, force: true });
  }
}

// A valid AKROGON_BASE wins over a resolvable origin/HEAD.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  const report: GateReport = expectClean("schema-gate-env-beats-origin-head", clone, { args: [], env: { AKROGON_BASE: "HEAD" } });
  if (report.baseline === undefined || report.baseline.base_input !== "HEAD" || report.baseline.base_source !== "AKROGON_BASE") {
    throw new Error("schema-gate-env-beats-origin-head: bad baseline " + JSON.stringify(report.baseline));
  }
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// --base wins over both AKROGON_BASE and origin/HEAD.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  const report: GateReport = expectClean("schema-gate-flag-wins-all", clone, { args: ["--base", "HEAD"], env: { AKROGON_BASE: "origin/HEAD" } });
  if (report.baseline === undefined || report.baseline.base_input !== "HEAD" || report.baseline.base_source !== "--base") {
    throw new Error("schema-gate-flag-wins-all: bad baseline " + JSON.stringify(report.baseline));
  }
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// An unresolvable AKROGON_BASE fails with GitCommandError naming that ref
// even though origin/HEAD resolves; no other base is used.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  const run: GateResult = runGate(clone, { args: [], env: { AKROGON_BASE: "no-such-ref" } });
  if (run.exitCode !== 1 || !run.stderr.includes("GitCommandError") || !run.stderr.includes("no-such-ref")) {
    throw new Error("schema-gate-bad-env-base: expected GitCommandError naming no-such-ref, got exit " + String(run.exitCode) + " " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-bad-env-base-ok" + NL);
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// An unresolvable --base fails with GitCommandError naming that ref even
// though AKROGON_BASE and origin/HEAD both resolve; no other base is used.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  const run: GateResult = runGate(clone, { args: ["--base", "no-such-ref"], env: { AKROGON_BASE: "HEAD" } });
  if (run.exitCode !== 1 || !run.stderr.includes("GitCommandError") || !run.stderr.includes("no-such-ref")) {
    throw new Error("schema-gate-bad-flag-base: expected GitCommandError naming no-such-ref, got exit " + String(run.exitCode) + " " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-bad-flag-base-ok" + NL);
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// Malformed arguments stay a UsageError even when origin/HEAD resolves.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  const run: GateResult = runGate(clone, { args: ["--bogus"] });
  if (run.exitCode !== 1) {
    throw new Error("schema-gate-malformed-args: expected exit 1, got " + String(run.exitCode));
  }
  const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
  if (parsed.error !== "UsageError") {
    throw new Error("schema-gate-malformed-args: expected UsageError, got " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-malformed-args-ok" + NL);
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// No base at all (no --base, no AKROGON_BASE, a repo() with no remote so
// origin/HEAD does not resolve) fails with a UsageError naming all three.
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
  if (!run.stderr.includes("AKROGON_BASE") || !run.stderr.includes("--base") || !run.stderr.includes("origin/HEAD")) {
    throw new Error("schema-gate-missing-base: stderr must name --base, AKROGON_BASE and origin/HEAD, got " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-missing-base-ok" + NL);
  rmSync(dir, { recursive: true, force: true });
}


// With the installed-release marker present and no base source at all (no
// --base, no AKROGON_BASE, no origin/HEAD), the gate skips instead of the
// UsageError a markerless repo gets.
{
  const dir: string = repo();
  writeMarker(dir);
  expectSkipped("schema-gate-marker-skip-no-base", dir, { args: [] });
  rmSync(dir, { recursive: true, force: true });
}

// The skip fires before origin/HEAD is looked up, so a consumer clone (its
// own site history as origin/HEAD) still skips; the marker content is never
// read, so a bogus sha cannot matter.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  writeMarker(clone);
  expectSkipped("schema-gate-marker-skip-origin-head", clone, { args: [] });
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// A blank AKROGON_BASE counts as not supplied: the marker still skips.
{
  const { clone, origin }: { clone: string; origin: string } = repoWithOrigin();
  writeMarker(clone);
  expectSkipped("schema-gate-marker-skip-blank-env", clone, { args: [], env: { AKROGON_BASE: "   " } });
  rmSync(clone, { recursive: true, force: true });
  rmSync(origin, { recursive: true, force: true });
}

// Malformed arguments stay a UsageError ahead of the marker skip.
{
  const dir: string = repo();
  writeMarker(dir);
  const run: GateResult = runGate(dir, { args: ["--bogus"] });
  if (run.exitCode !== 1) {
    throw new Error("schema-gate-marker-malformed: expected exit 1, got " + String(run.exitCode));
  }
  const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
  if (parsed.error !== "UsageError") {
    throw new Error("schema-gate-marker-malformed: expected UsageError, got " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-marker-malformed-ok" + NL);
  rmSync(dir, { recursive: true, force: true });
}

// A marker that is not a regular file is not a marker: with no base supplied
// and no origin/HEAD the gate resolves as today (UsageError).
{
  const dir: string = repo();
  mkdirSync(path.join(dir, MARKER_PATH), { recursive: true });
  const run: GateResult = runGate(dir, { args: [] });
  if (run.exitCode !== 1) {
    throw new Error("schema-gate-marker-directory: expected exit 1, got " + String(run.exitCode));
  }
  const parsed: GateFailure = JSON.parse(run.stderr) as GateFailure;
  if (parsed.error !== "UsageError") {
    throw new Error("schema-gate-marker-directory: expected UsageError, got " + run.stderr.slice(0, 300));
  }
  process.stdout.write("schema-gate-marker-directory-ok" + NL);
  rmSync(dir, { recursive: true, force: true });
}

// --base beats the marker: an unbumped committed change is still flagged.
{
  const dir: string = repo();
  writeMarker(dir);
  git(dir, ["checkout", "-b", "work"]);
  writeSchema(dir, SCHEMA, V1_EDITED);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "schema edit"]);
  expectFlagged("schema-gate-marker-flag-base", dir, SCHEMA, { args: ["--base", "main"] });
  rmSync(dir, { recursive: true, force: true });
}

// AKROGON_BASE beats the marker: an unbumped committed change is still
// flagged.
{
  const dir: string = repo();
  writeMarker(dir);
  git(dir, ["checkout", "-b", "work"]);
  writeSchema(dir, SCHEMA, V1_EDITED);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "schema edit"]);
  expectFlagged("schema-gate-marker-env-base", dir, SCHEMA, { args: [], env: { AKROGON_BASE: "main" } });
  rmSync(dir, { recursive: true, force: true });
}

// A clean run reports baseline.base_input, base_source, base_ref, head_ref
// and merge_base in stdout.
{
  const dir: string = repo();
  const report: GateReport = expectClean("schema-gate-baseline-fields", dir, { args: ["--base", "HEAD"] });
  const expectedHead: string = git(dir, ["rev-parse", "HEAD"]);
  if (report.baseline === undefined || report.baseline.base_input !== "HEAD" || report.baseline.base_source !== "--base" || report.baseline.base_ref !== expectedHead || report.baseline.head_ref !== expectedHead || report.baseline.merge_base !== expectedHead) {
    throw new Error("schema-gate-baseline-fields: bad baseline " + JSON.stringify(report.baseline));
  }
  rmSync(dir, { recursive: true, force: true });
}

