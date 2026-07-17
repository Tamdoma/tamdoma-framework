#!/usr/bin/env bun

import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  classifyRisk,
  parseNulPaths,
  runRiskScan,
  type DeterminateRiskInput,
  type RiskScanResult,
} from "../scripts/run-risk-scan";

const FIXTURE_BUDGET_MS = 20_000;
const fixtureStartedAt = performance.now();
let passed = 0;

const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
  passed += 1;
};

const git = (cwd: string, args: readonly string[]): string =>
  execFileSync("git", [...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const write = (root: string, path: string, content: string): void => {
  const target = join(root, path);
  mkdirSync(join(target, ".."), { recursive: true });
  writeFileSync(target, content);
};

const commitAll = (root: string, message: string): string => {
  git(root, ["add", "-A"]);
  git(root, ["commit", "-m", message]);
  return git(root, ["rev-parse", "HEAD"]);
};

const createRepo = (fixtureRoot: string, name: string): string => {
  const root = join(fixtureRoot, name);
  mkdirSync(root, { recursive: true });
  git(root, ["init", "-b", "main"]);
  git(root, ["config", "user.email", "fixtures@example.com"]);
  git(root, ["config", "user.name", "Fixture Runner"]);
  git(root, ["config", "core.autocrlf", "false"]);
  write(root, ".claude/base.txt", "base\n");
  commitAll(root, "base");
  return root;
};

const createOverlappingUpstream = (
  fixtureRoot: string,
  name: string,
  path: string,
): { readonly repo: string; readonly upstreamSha: string } => {
  const repo = createRepo(fixtureRoot, name);
  git(repo, ["checkout", "-b", "upstream"]);
  write(repo, path, "upstream\n");
  const upstreamSha = commitAll(repo, "upstream change");
  git(repo, ["checkout", "main"]);
  return { repo, upstreamSha };
};

const determinateInput = (
  overrides: Partial<DeterminateRiskInput> = {},
): DeterminateRiskInput => ({
  local_sha: "local",
  upstream_sha: "upstream",
  merge_base: "base",
  committed_local_paths: [],
  staged_local_paths: [],
  unstaged_local_paths: [],
  untracked_local_paths: [],
  upstream_paths: [],
  ...overrides,
});

const clear = classifyRisk(determinateInput());
assert(clear.verdict === "VERIFIED_CLEAR", "empty local union is VERIFIED_CLEAR");
assert(!clear.confirmation_required, "clear result never requires confirmation");

const localOnly = classifyRisk(determinateInput({
  committed_local_paths: [".claude/local.ts"],
  upstream_paths: [".claude/upstream.ts"],
}));
assert(localOnly.verdict === "LOCAL_DIVERGENCE", "disjoint changes are LOCAL_DIVERGENCE");
assert(localOnly.local_only_paths[0] === ".claude/local.ts", "local-only evidence is retained");

const committedRisk = classifyRisk(determinateInput({
  committed_local_paths: [".claude/z.ts", ".claude/a.ts", ".claude/z.ts"],
  upstream_paths: [".claude/a.ts", ".claude/z.ts"],
}));
assert(committedRisk.verdict === "AT_RISK", "committed overlap is AT_RISK");
assert(committedRisk.confirmation_required, "committed-only overlap requires confirmation");
assert(
  JSON.stringify(committedRisk.at_risk_paths) === JSON.stringify([".claude/a.ts", ".claude/z.ts"]),
  "at-risk union is sorted and deduplicated",
);

const mutableRisk = classifyRisk(determinateInput({
  committed_local_paths: [".claude/committed.ts"],
  staged_local_paths: [".claude/staged.ts"],
  unstaged_local_paths: [".claude/unstaged.ts"],
  untracked_local_paths: [".claude/untracked.ts"],
  upstream_paths: [
    ".claude/committed.ts",
    ".claude/staged.ts",
    ".claude/unstaged.ts",
    ".claude/untracked.ts",
  ],
}));
assert(!mutableRisk.confirmation_required, "mutable overlap halts instead of requesting confirmation");
assert(mutableRisk.committed_at_risk_paths.length === 1, "committed provenance stays separate");
assert(mutableRisk.staged_at_risk_paths.length === 1, "staged provenance stays separate");
assert(mutableRisk.unstaged_at_risk_paths.length === 1, "unstaged provenance stays separate");
assert(mutableRisk.untracked_at_risk_paths.length === 1, "untracked provenance stays separate");

const boundary = classifyRisk(determinateInput({
  committed_local_paths: [".claude/file.ts"],
  upstream_paths: [".claude/file.ts-extra"],
}));
assert(boundary.verdict === "LOCAL_DIVERGENCE", "path intersection uses exact equality");

const indeterminate = classifyRisk({
  local_sha: "local",
  upstream_sha: "upstream",
  merge_base: null,
  indeterminate_reason: "fixture",
});
assert(indeterminate.verdict === "NOT_DETERMINED", "indeterminate input produces the fourth verdict");
assert(indeterminate.indeterminate_reason === "fixture", "indeterminate reason is retained");

assert(
  JSON.stringify(parseNulPaths(Buffer.from(".claude/b.ts\0.claude/a.ts\0"), "fixture", ["fixture"])) ===
    JSON.stringify([".claude/a.ts", ".claude/b.ts"]),
  "NUL parser drops the trailing empty record and sorts paths",
);
let malformedNulRejected = false;
try {
  parseNulPaths(Buffer.from(".claude/a.ts"), "fixture", ["fixture"]);
} catch {
  malformedNulRejected = true;
}
assert(malformedNulRejected, "NUL parser rejects unterminated output");
const connector = join(import.meta.dir, "..", "scripts", "run-risk-scan.ts");
const runCli = (
  cwd: string,
  localRef: string,
  upstreamRef: string,
) => Bun.spawnSync([process.execPath, connector, localRef, upstreamRef], { cwd });

const parseResult = (stdout: Uint8Array): RiskScanResult =>
  JSON.parse(new TextDecoder().decode(stdout)) as RiskScanResult;

const usageFailure = Bun.spawnSync([process.execPath, connector]);
assert(usageFailure.exitCode !== 0, "analyzer CLI rejects invalid arity");
const usageEvidence = JSON.parse(new TextDecoder().decode(usageFailure.stderr)) as {
  readonly error: string;
  readonly context: { readonly received_arity: number; readonly usage: string };
};
assert(usageEvidence.error === "UsageError", "invalid arity emits a typed usage diagnostic");
assert(usageEvidence.context.received_arity === 0, "usage diagnostic retains received arity");

const fixtureRoot = mkdtempSync(join(tmpdir(), "pre-update-risk-"));
try {
  const { repo: committedRepo, upstreamSha: committedUpstream } = createOverlappingUpstream(
    fixtureRoot,
    "committed-overlap",
    ".claude/base.txt",
  );
  write(committedRepo, ".claude/base.txt", "local\n");
  const committedLocal = commitAll(committedRepo, "local change");
  const committedResult = runRiskScan(committedRepo, committedLocal, committedUpstream);
  assert(committedResult.verdict === "AT_RISK", "repository committed overlap is AT_RISK");
  assert(committedResult.confirmation_required, "repository committed-only overlap reaches confirmation gate");

  const { repo: stagedRepo, upstreamSha: stagedUpstream } = createOverlappingUpstream(
    fixtureRoot,
    "staged-overlap",
    ".claude/base.txt",
  );
  write(stagedRepo, ".claude/base.txt", "staged\n");
  git(stagedRepo, ["add", ".claude/base.txt"]);
  const stagedResult = runRiskScan(stagedRepo, "HEAD", stagedUpstream);
  assert(stagedResult.staged_at_risk_paths[0] === ".claude/base.txt", "staged overlap is detected");
  assert(!stagedResult.confirmation_required, "staged overlap cannot reach confirmation");

  const { repo: unstagedRepo, upstreamSha: unstagedUpstream } = createOverlappingUpstream(
    fixtureRoot,
    "unstaged-overlap",
    ".claude/base.txt",
  );
  write(unstagedRepo, ".claude/base.txt", "unstaged\n");
  const unstagedResult = runRiskScan(unstagedRepo, "HEAD", unstagedUpstream);
  assert(unstagedResult.unstaged_at_risk_paths[0] === ".claude/base.txt", "unstaged overlap is detected");

  const { repo: untrackedRepo, upstreamSha: untrackedUpstream } = createOverlappingUpstream(
    fixtureRoot,
    "untracked-overlap",
    ".claude/new.txt",
  );
  write(untrackedRepo, ".claude/new.txt", "untracked\n");
  const untrackedResult = runRiskScan(untrackedRepo, "HEAD", untrackedUpstream);
  assert(untrackedResult.untracked_at_risk_paths[0] === ".claude/new.txt", "untracked overlap is detected");

  const renameRepo = createRepo(fixtureRoot, "rename-delete-overlap");
  write(renameRepo, ".claude/old.txt", "old\n");
  commitAll(renameRepo, "add old path");
  git(renameRepo, ["checkout", "-b", "upstream"]);
  rmSync(join(renameRepo, ".claude", "old.txt"));
  const renameUpstream = commitAll(renameRepo, "delete old path");
  git(renameRepo, ["checkout", "main"]);
  git(renameRepo, ["mv", ".claude/old.txt", ".claude/new.txt"]);
  const renameLocal = commitAll(renameRepo, "rename old path");
  const renameResult = runRiskScan(renameRepo, renameLocal, renameUpstream);
  assert(renameResult.at_risk_paths.includes(".claude/old.txt"), "rename/delete overlap is visible with --no-renames");

  const missingRef = runCli(committedRepo, "HEAD", "missing-upstream-ref");
  assert(missingRef.exitCode !== 0, "absent upstream ref exits nonzero");
  const missingEvidence = JSON.parse(new TextDecoder().decode(missingRef.stderr)) as {
    readonly error: string;
    readonly context: { readonly argv: readonly string[]; readonly status: number | null };
  };
  assert(missingEvidence.error === "GitCommandError", "absent ref emits a structured Git diagnostic");
  assert(missingEvidence.context.status === 128, "absent ref retains Git status");

  const unrelatedRepo = createRepo(fixtureRoot, "no-merge-base");
  git(unrelatedRepo, ["checkout", "--orphan", "upstream"]);
  git(unrelatedRepo, ["rm", "-rf", "."]);
  write(unrelatedRepo, ".claude/orphan.txt", "orphan\n");
  const unrelatedUpstream = commitAll(unrelatedRepo, "orphan root");
  git(unrelatedRepo, ["checkout", "main"]);
  const unrelatedCli = runCli(unrelatedRepo, "HEAD", unrelatedUpstream);
  assert(unrelatedCli.exitCode !== 0, "no merge base exits nonzero");
  assert(parseResult(unrelatedCli.stdout).verdict === "NOT_DETERMINED", "no merge base remains a typed verdict");

  const mismatchRepo = createRepo(fixtureRoot, "head-mismatch");
  const staleLocal = git(mismatchRepo, ["rev-parse", "HEAD"]);
  write(mismatchRepo, ".claude/current.txt", "current\n");
  const currentHead = commitAll(mismatchRepo, "advance head");
  const mismatchCli = runCli(mismatchRepo, staleLocal, currentHead);
  assert(mismatchCli.exitCode !== 0, "local SHA mismatch exits nonzero");
  assert(parseResult(mismatchCli.stdout).indeterminate_reason?.includes("does not match HEAD") === true, "HEAD mismatch is typed");

  const missingGitDir = join(fixtureRoot, "missing-git");
  mkdirSync(missingGitDir);
  const launchFailure = Bun.spawnSync(
    [process.execPath, connector, "HEAD", committedUpstream],
    { cwd: committedRepo, env: { ...process.env, PATH: missingGitDir } },
  );
  assert(launchFailure.exitCode !== 0, "Git launch failure exits nonzero");
  const launchEvidence = JSON.parse(new TextDecoder().decode(launchFailure.stderr)) as {
    readonly context: { readonly status: number | null; readonly launch_error: string | null };
  };
  assert(launchEvidence.context.status === null, "Git launch failure normalizes status to null");
  assert(launchEvidence.context.launch_error?.includes("git") === true, "Git launch failure retains its cause");

  const staleRepo = createRepo(fixtureRoot, "many-revisions-stale");
  git(staleRepo, ["checkout", "-b", "upstream"]);
  for (let revision = 0; revision < 12; revision += 1) {
    write(staleRepo, `.claude/upstream-${revision}.txt`, `${revision}\n`);
    commitAll(staleRepo, `upstream revision ${revision}`);
  }
  const staleUpstream = git(staleRepo, ["rev-parse", "HEAD"]);
  git(staleRepo, ["checkout", "main"]);
  write(staleRepo, ".claude/local-only.txt", "local\n");
  commitAll(staleRepo, "local-only change");
  const staleResult = runRiskScan(staleRepo, "HEAD", staleUpstream);
  assert(staleResult.verdict === "LOCAL_DIVERGENCE", "many-revisions-stale history uses the merge base, not a lookback window");

  const nearCurrentRepo = createRepo(fixtureRoot, "near-current");
  git(nearCurrentRepo, ["checkout", "-b", "upstream"]);
  write(nearCurrentRepo, ".claude/upstream.txt", "upstream\n");
  const nearCurrentUpstream = commitAll(nearCurrentRepo, "one upstream file");
  git(nearCurrentRepo, ["checkout", "main"]);
  const nearCurrentResult = runRiskScan(nearCurrentRepo, "HEAD", nearCurrentUpstream);
  assert(nearCurrentResult.verdict === "VERIFIED_CLEAR", "near-current clean checkout is VERIFIED_CLEAR");
} finally {
  rmSync(fixtureRoot, { recursive: true, force: true });
}

const fixtureElapsedMs = performance.now() - fixtureStartedAt;
assert(fixtureElapsedMs <= FIXTURE_BUDGET_MS, `fixture runner stays within its ${FIXTURE_BUDGET_MS}ms budget`);
console.log(`admin-pre-update risk fixtures: ${passed} assertions passed`);
