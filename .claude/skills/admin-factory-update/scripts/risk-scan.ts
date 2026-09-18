#!/usr/bin/env bun

import { execFileSync } from "node:child_process";

const USAGE = "usage: run-risk-scan.ts <local_sha> <upstream_sha>";

export type RiskVerdict =
  | "VERIFIED_CLEAR"
  | "LOCAL_DIVERGENCE"
  | "AT_RISK"
  | "NOT_DETERMINED";

export type RiskScanResult = {
  readonly verdict: RiskVerdict;
  readonly local_sha: string;
  readonly upstream_sha: string;
  readonly merge_base: string | null;
  readonly committed_at_risk_paths: readonly string[];
  readonly staged_at_risk_paths: readonly string[];
  readonly unstaged_at_risk_paths: readonly string[];
  readonly untracked_at_risk_paths: readonly string[];
  readonly at_risk_paths: readonly string[];
  readonly local_only_paths: readonly string[];
  readonly confirmation_required: boolean;
  readonly indeterminate_reason: string | null;
};

export type DeterminateRiskInput = {
  readonly local_sha: string;
  readonly upstream_sha: string;
  readonly merge_base: string;
  readonly committed_local_paths: readonly string[];
  readonly staged_local_paths: readonly string[];
  readonly unstaged_local_paths: readonly string[];
  readonly untracked_local_paths: readonly string[];
  readonly upstream_paths: readonly string[];
};

type IndeterminateRiskInput = {
  readonly local_sha: string;
  readonly upstream_sha: string;
  readonly merge_base: null;
  readonly indeterminate_reason: string;
};

export type RiskClassificationInput = DeterminateRiskInput | IndeterminateRiskInput;

type ExecFailure = Error & {
  readonly status?: number | null;
  readonly stdout?: string | Uint8Array | null;
  readonly stderr?: string | Uint8Array | null;
};

type GitCommandFailure = {
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
  readonly operation: string;
};

class GitCommandError extends Error {
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
  readonly operation: string;

  constructor(failure: GitCommandFailure) {
    super(failure.operation);
    this.name = "GitCommandError";
    this.argv = failure.argv;
    this.status = failure.status;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
    this.launch_error = failure.launch_error;
    this.operation = failure.operation;
  }
}

class GitPathParseError extends Error {
  readonly argv: readonly string[];
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: null;
  readonly operation: string;

  constructor(failure: GitCommandFailure) {
    super(`${failure.operation}: expected valid NUL-delimited path records`);
    this.name = "GitPathParseError";
    this.argv = failure.argv;
    this.status = 0;
    this.stdout = failure.stdout;
    this.stderr = "";
    this.launch_error = null;
    this.operation = failure.operation;
  }
}

class UsageError extends Error {
  readonly receivedArity: number;
  readonly usage: string;

  constructor(receivedArity: number) {
    super(USAGE);
    this.name = "UsageError";
    this.receivedArity = receivedArity;
    this.usage = USAGE;
  }
}

const sortedUnique = (paths: readonly string[]): readonly string[] =>
  [...new Set(paths)].sort();

const intersect = (
  paths: readonly string[],
  candidates: ReadonlySet<string>,
): readonly string[] => sortedUnique(paths.filter((path) => candidates.has(path)));

export const classifyRisk = (input: RiskClassificationInput): RiskScanResult => {
  if (input.merge_base === null) {
    return {
      verdict: "NOT_DETERMINED",
      local_sha: input.local_sha,
      upstream_sha: input.upstream_sha,
      merge_base: null,
      committed_at_risk_paths: [],
      staged_at_risk_paths: [],
      unstaged_at_risk_paths: [],
      untracked_at_risk_paths: [],
      at_risk_paths: [],
      local_only_paths: [],
      confirmation_required: false,
      indeterminate_reason: input.indeterminate_reason,
    };
  }

  const upstreamPaths = new Set(sortedUnique(input.upstream_paths));
  const committedAtRisk = intersect(input.committed_local_paths, upstreamPaths);
  const stagedAtRisk = intersect(input.staged_local_paths, upstreamPaths);
  const unstagedAtRisk = intersect(input.unstaged_local_paths, upstreamPaths);
  const untrackedAtRisk = intersect(input.untracked_local_paths, upstreamPaths);
  const localPaths = sortedUnique([
    ...input.committed_local_paths,
    ...input.staged_local_paths,
    ...input.unstaged_local_paths,
    ...input.untracked_local_paths,
  ]);
  const atRiskPaths = sortedUnique([
    ...committedAtRisk,
    ...stagedAtRisk,
    ...unstagedAtRisk,
    ...untrackedAtRisk,
  ]);
  const verdict: RiskVerdict = localPaths.length === 0
    ? "VERIFIED_CLEAR"
    : atRiskPaths.length === 0
      ? "LOCAL_DIVERGENCE"
      : "AT_RISK";

  return {
    verdict,
    local_sha: input.local_sha,
    upstream_sha: input.upstream_sha,
    merge_base: input.merge_base,
    committed_at_risk_paths: committedAtRisk,
    staged_at_risk_paths: stagedAtRisk,
    unstaged_at_risk_paths: unstagedAtRisk,
    untracked_at_risk_paths: untrackedAtRisk,
    at_risk_paths: atRiskPaths,
    local_only_paths: localPaths.filter((path) => !upstreamPaths.has(path)),
    confirmation_required:
      verdict === "AT_RISK" &&
      stagedAtRisk.length === 0 &&
      unstagedAtRisk.length === 0 &&
      untrackedAtRisk.length === 0,
    indeterminate_reason: null,
  };
};

const normalizeExecFailure = (
  error: Error,
  argv: readonly string[],
  operation: string,
): GitCommandFailure => {
  const failure = error as ExecFailure;
  return {
    argv,
    status: failure.status ?? null,
    stdout: failure.stdout?.toString() ?? "",
    stderr: failure.stderr?.toString() ?? "",
    launch_error: failure.status == null ? failure.message : null,
    operation,
  };
};

const runGit = (
  cwd: string,
  args: readonly string[],
  operation: string,
): Buffer => {
  try {
    return execFileSync("git", [...args], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new GitCommandError(normalizeExecFailure(error, args, operation));
  }
};

const resolveCommit = (cwd: string, ref: string, operation: string): string =>
  runGit(cwd, ["rev-parse", "--verify", `${ref}^{commit}`], operation).toString("utf8").trim();

const resolveMergeBase = (cwd: string, localSha: string, upstreamSha: string): string | null => {
  try {
    return runGit(
      cwd,
      ["merge-base", localSha, upstreamSha],
      `Cannot resolve merge base for ${localSha} and ${upstreamSha}`,
    ).toString("utf8").trim();
  } catch (error) {
    if (error instanceof GitCommandError && error.status === 1) return null;
    throw error;
  }
};

export const parseNulPaths = (
  output: Buffer,
  operation: string,
  argv: readonly string[],
): readonly string[] => {
  if (output.length === 0) return [];
  const text = output.toString("utf8");
  const failure = { argv, status: 0, stdout: text, stderr: "", launch_error: null, operation };
  if (!text.endsWith("\0")) throw new GitPathParseError(failure);
  const records = text.split("\0");
  records.pop();
  if (records.some((path) => path.length === 0)) throw new GitPathParseError(failure);
  return sortedUnique(records);
};

const capturePaths = (
  cwd: string,
  args: readonly string[],
  operation: string,
): readonly string[] => parseNulPaths(runGit(cwd, args, operation), operation, args);

export const runRiskScan = (
  cwd: string,
  localRef: string,
  upstreamRef: string,
): RiskScanResult => {
  const localSha = resolveCommit(cwd, localRef, `Cannot resolve local ref ${localRef}`);
  const upstreamSha = resolveCommit(cwd, upstreamRef, `Cannot resolve upstream ref ${upstreamRef}`);
  const headSha = resolveCommit(cwd, "HEAD", "Cannot resolve current HEAD");
  if (localSha !== headSha) {
    return classifyRisk({
      local_sha: localSha,
      upstream_sha: upstreamSha,
      merge_base: null,
      indeterminate_reason: `local_sha ${localSha} does not match HEAD ${headSha}`,
    });
  }

  const mergeBase = resolveMergeBase(cwd, localSha, upstreamSha);
  if (mergeBase === null) {
    return classifyRisk({
      local_sha: localSha,
      upstream_sha: upstreamSha,
      merge_base: null,
      indeterminate_reason: `No merge base exists for ${localSha} and ${upstreamSha}`,
    });
  }

  return classifyRisk({
    local_sha: localSha,
    upstream_sha: upstreamSha,
    merge_base: mergeBase,
    committed_local_paths: capturePaths(
      cwd,
      ["diff", "--name-only", "-z", "--no-renames", mergeBase, localSha, "--", ".claude/"],
      "Cannot capture committed local .claude paths",
    ),
    upstream_paths: capturePaths(
      cwd,
      ["diff", "--name-only", "-z", "--no-renames", mergeBase, upstreamSha, "--", ".claude/"],
      "Cannot capture upstream .claude paths",
    ),
    staged_local_paths: capturePaths(
      cwd,
      ["diff", "--name-only", "-z", "--no-renames", "--cached", "--", ".claude/"],
      "Cannot capture staged .claude paths",
    ),
    unstaged_local_paths: capturePaths(
      cwd,
      ["diff", "--name-only", "-z", "--no-renames", "--", ".claude/"],
      "Cannot capture unstaged .claude paths",
    ),
    untracked_local_paths: capturePaths(
      cwd,
      ["ls-files", "--others", "--exclude-standard", "-z", "--", ".claude/"],
      "Cannot capture untracked .claude paths",
    ),
  });
};

type RiskDiagnostic =
  | {
      readonly error: "GitCommandError";
      readonly message: string;
      readonly context: GitCommandFailure & {
        readonly requested_refs: { readonly local_sha: string; readonly upstream_sha: string } | null;
      };
    }
  | {
      readonly error: "GitPathParseError";
      readonly message: string;
      readonly context: GitCommandFailure & {
        readonly requested_refs: { readonly local_sha: string; readonly upstream_sha: string } | null;
      };
    }
  | {
      readonly error: "UsageError";
      readonly message: string;
      readonly context: { readonly received_arity: number; readonly usage: string };
    };

const formatKnownError = (
  error: GitCommandError | GitPathParseError | UsageError,
  requestedRefs: { readonly local_sha: string; readonly upstream_sha: string } | null,
): RiskDiagnostic => {
  if (error instanceof GitCommandError) {
    return {
      error: "GitCommandError",
      message: error.message,
      context: {
        argv: error.argv,
        status: error.status,
        stdout: error.stdout,
        stderr: error.stderr,
        launch_error: error.launch_error,
        operation: error.operation,
        requested_refs: requestedRefs,
      },
    };
  }
  if (error instanceof GitPathParseError) {
    return {
      error: "GitPathParseError",
      message: error.message,
      context: {
        argv: error.argv,
        status: error.status,
        stdout: error.stdout,
        stderr: error.stderr,
        launch_error: error.launch_error,
        operation: error.operation,
        requested_refs: requestedRefs,
      },
    };
  }
  return {
    error: "UsageError",
    message: error.message,
    context: { received_arity: error.receivedArity, usage: error.usage },
  };
};

if (import.meta.main) {
  const args = process.argv.slice(2);
  const requestedRefs = args.length === 2
    ? { local_sha: args[0], upstream_sha: args[1] }
    : null;
  try {
    if (args.length !== 2) throw new UsageError(args.length);
    const result = runRiskScan(process.cwd(), args[0], args[1]);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    if (result.verdict === "NOT_DETERMINED") process.exitCode = 1;
  } catch (error) {
    if (
      !(error instanceof GitCommandError) &&
      !(error instanceof GitPathParseError) &&
      !(error instanceof UsageError)
    ) throw error;
    process.stderr.write(`${JSON.stringify(formatKnownError(error, requestedRefs), null, 2)}\n`);
    process.exitCode = 1;
  }
}
