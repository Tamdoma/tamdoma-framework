#!/usr/bin/env bun

import { execFileSync } from "node:child_process";
import {
  analyzeSchemaChanges,
  GitChangeParseError,
  GitCommandError,
  type GitCommandFailure,
  parseNameStatusZ,
  type ParsedSchemaChange,
  SchemaVersionError,
  type SchemaChangeInput,
  type SchemaVersionAnalysis,
  UsageError,
} from "./analyze-schema-versions";

const USAGE = "usage: run-version-check.ts <pre_merge_sha> <post_merge_sha>";

type ExecFailure = Error & {
  readonly status?: number | null;
  readonly stdout?: string | Uint8Array | null;
  readonly stderr?: string | Uint8Array | null;
};

type VersionCheckResult = SchemaVersionAnalysis & {
  readonly merge_range: string;
};

type DiagnosticContext = {
  readonly requested_refs?: {
    readonly pre_merge_sha: string;
    readonly post_merge_sha: string;
  };
};

type KnownGateError =
  | SchemaVersionError
  | GitCommandError
  | GitChangeParseError
  | UsageError;

type GateDiagnostic =
  | {
      readonly error: "SchemaVersionError";
      readonly message: string;
      readonly context: DiagnosticContext & {
        readonly path: string;
        readonly ref: string;
        readonly detail: string;
      };
    }
  | {
      readonly error: "GitCommandError";
      readonly message: string;
      readonly context: DiagnosticContext & {
        readonly argv: readonly string[];
        readonly status: number | null;
        readonly stdout: string;
        readonly stderr: string;
        readonly launch_error: string | null;
        readonly operation: string;
      };
    }
  | {
      readonly error: "GitChangeParseError";
      readonly message: string;
      readonly context: DiagnosticContext & { readonly record: string };
    }
  | {
      readonly error: "UsageError";
      readonly message: string;
      readonly context: DiagnosticContext & {
        readonly received_arity: number;
        readonly usage: string;
      };
    };

const normalizeExecFailure = (
  error: Error,
  argv: readonly string[],
  context: string,
): GitCommandFailure => {
  const failure = error as ExecFailure;
  return {
    argv,
    status: failure.status ?? null,
    stdout: failure.stdout?.toString() ?? "",
    stderr: failure.stderr?.toString() ?? "",
    launch_error: failure.status == null ? failure.message : null,
    context,
  };
};

export const runGit = (
  cwd: string,
  args: readonly string[],
  context: string,
): Buffer => {
  try {
    return execFileSync("git", [...args], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new GitCommandError(normalizeExecFailure(error, args, context));
  }
};

export const resolveCommit = (cwd: string, ref: string, context: string): string =>
  runGit(cwd, ["rev-parse", "--verify", `${ref}^{commit}`], context).toString("utf8").trim();

const readRefBlob = (cwd: string, ref: string, path: string): Buffer =>
  runGit(cwd, ["show", `${ref}:${path}`], `Cannot read schema ${path} from ${ref}`);

export const hydrateSchemaChangeInputs = (
  changes: readonly ParsedSchemaChange[],
  readPre: (path: string) => Buffer,
  readPost: (path: string) => Buffer,
): readonly SchemaChangeInput[] => changes.map((change): SchemaChangeInput => {
  if (change.status === "modified") {
    return {
      status: "modified",
      path: change.path,
      preContent: readPre(change.path),
      postContent: readPost(change.path),
    };
  }
  if (change.status === "renamed") {
    return {
      status: "renamed",
      prePath: change.prePath,
      postPath: change.postPath,
      preContent: readPre(change.prePath),
      postContent: readPost(change.postPath),
    };
  }
  if (change.status === "added") {
    return { status: "added", path: change.path, postContent: readPost(change.path) };
  }
  return { status: "deleted", path: change.path, preContent: readPre(change.path) };
});

const captureRefRangeInputs = (
  cwd: string,
  preRef: string,
  postRef: string,
): readonly SchemaChangeInput[] => {
  const output = runGit(
    cwd,
    ["diff", "--name-status", "-z", "--find-renames", preRef, postRef, "--", ".claude/schemas/"],
    `Cannot capture schema changes between ${preRef} and ${postRef}`,
  ).toString("utf8");
  return hydrateSchemaChangeInputs(
    parseNameStatusZ(output),
    (path) => readRefBlob(cwd, preRef, path),
    (path) => readRefBlob(cwd, postRef, path),
  );
};

export const runVersionCheck = (
  cwd: string,
  preMergeRef: string,
  postMergeRef: string,
): VersionCheckResult => {
  const pre = resolveCommit(cwd, preMergeRef, `Cannot resolve pre-merge ref ${preMergeRef}`);
  const post = resolveCommit(cwd, postMergeRef, `Cannot resolve post-merge ref ${postMergeRef}`);
  return {
    merge_range: `${pre}..${post}`,
    ...analyzeSchemaChanges(captureRefRangeInputs(cwd, pre, post)),
  };
};

export const isKnownGateError = (error: Error): error is KnownGateError =>
  error instanceof SchemaVersionError ||
  error instanceof GitCommandError ||
  error instanceof GitChangeParseError ||
  error instanceof UsageError;

export const formatKnownError = (
  error: KnownGateError,
  diagnosticContext: DiagnosticContext = {},
): GateDiagnostic => {
  if (error instanceof SchemaVersionError) {
    return {
      error: "SchemaVersionError",
      message: error.message,
      context: { path: error.path, ref: error.ref, detail: error.detail, ...diagnosticContext },
    };
  }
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
        operation: error.context,
        ...diagnosticContext,
      },
    };
  }
  if (error instanceof GitChangeParseError) {
    return {
      error: "GitChangeParseError",
      message: error.message,
      context: { record: error.record, ...diagnosticContext },
    };
  }
  return {
    error: "UsageError",
    message: error.message,
    context: { received_arity: error.receivedArity, usage: error.usage, ...diagnosticContext },
  };
};

if (import.meta.main) {
  const args = process.argv.slice(2);
  const diagnosticContext: DiagnosticContext = args.length === 2
    ? { requested_refs: { pre_merge_sha: args[0], post_merge_sha: args[1] } }
    : {};
  try {
    if (args.length !== 2) throw new UsageError(args.length, USAGE);
    process.stdout.write(`${JSON.stringify(runVersionCheck(process.cwd(), args[0], args[1]), null, 2)}\n`);
  } catch (error) {
    if (!(error instanceof Error) || !isKnownGateError(error)) throw error;
    process.stderr.write(`${JSON.stringify(formatKnownError(error, diagnosticContext), null, 2)}\n`);
    process.exitCode = 1;
  }
}
