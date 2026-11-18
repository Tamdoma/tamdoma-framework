#!/usr/bin/env bun
/**
 * Producer-side schema version gate.
 *
 * SchemaVersionBumpRequired prevents a branch changing the bytes of a schema
 * under .claude/schemas/ (staged, unstaged or after a rename) while keeping its
 * top-level version, so the old and new shapes ship under the same version.
 * Accepts added and deleted schemas, renames with unchanged bytes, and any
 * version change, not only a +1 bump.
 *
 * SchemaVersionError prevents a changed, added or deleted schema that is not a
 * YAML object or lacks a string N.N.N top-level version, which would leave the
 * bump comparison with nothing to compare. Accepts unchanged schemas, which
 * are not read.
 */

import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  analyzeSchemaChanges,
  GitCommandError,
  parseNameStatusZ,
  UsageError,
  type SchemaChange,
  type SchemaChangeInput,
  type SchemaVersionAnalysis,
} from "./analyze-schema-versions";
import {
  formatKnownError,
  hydrateSchemaChangeInputs,
  isKnownGateError,
  resolveCommit,
  runGit,
} from "./schema-version-check";

const USAGE = "usage: schema-producer-gate.ts [--base <ref>], base ref from --base, AKROGON_BASE or origin/HEAD";

type BaseSource = "--base" | "AKROGON_BASE" | "origin/HEAD";

type BaseSelection = {
  readonly ref: string;
  readonly source: BaseSource;
};

// The updater's marker. A consumer whose snapshot carry installed-release
// holds no producer refs, so without an explicit base the gate skips.
type BaseResolution =
  | { readonly kind: "base"; readonly base: BaseSelection }
  | { readonly kind: "skip"; readonly reason: string };

const INSTALLED_RELEASE_MARKER = ".claude/installed-release";

type ProducerSnapshot = {
  readonly base_input: string;
  readonly base_source: BaseSource;
  readonly base_ref: string;
  readonly head_ref: string;
  readonly merge_base: string;
  readonly indexInputs: readonly SchemaChangeInput[];
  readonly worktreeInputs: readonly SchemaChangeInput[];
};

type ProducerGateResult = SchemaVersionAnalysis & {
  readonly baseline: {
    readonly base_input: string;
    readonly base_source: BaseSource;
    readonly base_ref: string;
    readonly head_ref: string;
    readonly merge_base: string;
  };
  readonly snapshots: {
    readonly index: SchemaVersionAnalysis;
    readonly worktree: SchemaVersionAnalysis;
  };
};

const readWorktreeBlob = (cwd: string, path: string): Buffer => readFileSync(resolve(cwd, path));

const readBaseBlob = (cwd: string, ref: string, path: string): Buffer =>
  runGit(cwd, ["show", `${ref}:${path}`], `Cannot read baseline schema ${path} from ${ref}`);

const captureIndexInputs = (
  cwd: string,
  mergeBase: string,
): readonly SchemaChangeInput[] => {
  const output = runGit(
    cwd,
    ["diff", "--cached", "--name-status", "-z", "--find-renames", mergeBase, "--", ".claude/schemas/"],
    `Cannot capture indexed schema changes from merge base ${mergeBase}`,
  ).toString("utf8");
  return hydrateSchemaChangeInputs(
    parseNameStatusZ(output),
    (path) => readBaseBlob(cwd, mergeBase, path),
    (path) => runGit(cwd, ["show", `:${path}`], `Cannot read indexed schema ${path}`),
  );
};

const captureWorktreeInputs = (
  cwd: string,
  mergeBase: string,
): readonly SchemaChangeInput[] => {
  const output = runGit(
    cwd,
    ["diff", "--name-status", "-z", "--find-renames", mergeBase, "--", ".claude/schemas/"],
    `Cannot capture working-tree schema changes from merge base ${mergeBase}`,
  ).toString("utf8");
  return hydrateSchemaChangeInputs(
    parseNameStatusZ(output),
    (path) => readBaseBlob(cwd, mergeBase, path),
    (path) => readWorktreeBlob(cwd, path),
  );
};

const captureUntrackedInputs = (cwd: string): readonly SchemaChangeInput[] => {
  const output = runGit(
    cwd,
    ["ls-files", "--others", "--exclude-standard", "-z", "--", ".claude/schemas/"],
    "Cannot capture untracked schema files",
  ).toString("utf8");
  return output
    .split("\0")
    .filter((path) => path.length > 0)
    .map((path): SchemaChangeInput => ({
      status: "added",
      path,
      postContent: readWorktreeBlob(cwd, path),
    }));
};

const captureProducerSnapshot = (cwd: string, base: BaseSelection): ProducerSnapshot => {
  const baseRef = resolveCommit(cwd, base.ref, `Producer gate requires a resolvable base ref ${base.ref}`);
  const headRef = resolveCommit(cwd, "HEAD", "Producer gate requires a resolvable HEAD commit");
  const mergeBase = runGit(
    cwd,
    ["merge-base", base.ref, "HEAD"],
    `Producer gate requires a merge base between ${base.ref} and HEAD`,
  ).toString("utf8").trim();
  return {
    base_input: base.source === "origin/HEAD" ? "origin/HEAD" : base.ref,
    base_source: base.source,
    base_ref: baseRef,
    head_ref: headRef,
    merge_base: mergeBase,
    indexInputs: captureIndexInputs(cwd, mergeBase),
    worktreeInputs: [...captureWorktreeInputs(cwd, mergeBase), ...captureUntrackedInputs(cwd)],
  };
};

const compareText = (left: string, right: string): number => left < right ? -1 : left > right ? 1 : 0;

const evidencePath = (change: SchemaChange): string =>
  change.kind === "renamed" ? change.postPath : change.path;

const mergeEvidence = (
  analyses: readonly SchemaVersionAnalysis[],
): readonly SchemaChange[] => [...new Map(
  analyses.flatMap(({ evidence }) => evidence).map((change) => [JSON.stringify(change), change]),
).values()].sort((left, right) => {
  const pathOrder = compareText(evidencePath(left), evidencePath(right));
  return pathOrder === 0 ? compareText(JSON.stringify(left), JSON.stringify(right)) : pathOrder;
});

export const runProducerGate = (cwd: string, opts: { readonly base: BaseSelection }): ProducerGateResult => {
  const snapshot = captureProducerSnapshot(cwd, opts.base);
  const index = analyzeSchemaChanges(snapshot.indexInputs);
  const worktree = analyzeSchemaChanges(snapshot.worktreeInputs);
  const unbumped_paths = [...new Set([...index.unbumped_paths, ...worktree.unbumped_paths])]
    .sort(compareText);
  return {
    baseline: {
      base_input: snapshot.base_input,
      base_source: snapshot.base_source,
      base_ref: snapshot.base_ref,
      head_ref: snapshot.head_ref,
      merge_base: snapshot.merge_base,
    },
    snapshots: { index, worktree },
    evidence: mergeEvidence([index, worktree]),
    unbumped_paths,
    confirmation_required: unbumped_paths.length > 0,
  };
};

const hasOriginHead = (cwd: string): boolean => {
  try {
    resolveCommit(cwd, "refs/remotes/origin/HEAD", "Producer gate probes origin/HEAD as the implicit base");
    return true;
  } catch (error) {
    if (error instanceof GitCommandError && error.status !== null) return false;
    throw error;
  }
};

const installedConsumer = (cwd: string): boolean => {
  try {
    return lstatSync(resolve(cwd, INSTALLED_RELEASE_MARKER)).isFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
};

const resolveBase = (cwd: string, argv: readonly string[], env: NodeJS.ProcessEnv): BaseResolution => {
  if (argv.length === 2 && argv[0] === "--base") {
    return { kind: "base", base: { ref: argv[1], source: "--base" } };
  }
  if (argv.length !== 0) {
    throw new UsageError(argv.length, USAGE);
  }
  const envBase: string = (env.AKROGON_BASE ?? "").trim();
  if (envBase.length > 0) {
    return { kind: "base", base: { ref: envBase, source: "AKROGON_BASE" } };
  }
  if (installedConsumer(cwd)) {
    return { kind: "skip", reason: "installed consumer: " + INSTALLED_RELEASE_MARKER + " is a regular file and no base was supplied" };
  }
  if (hasOriginHead(cwd)) {
    return { kind: "base", base: { ref: "refs/remotes/origin/HEAD", source: "origin/HEAD" } };
  }
  throw new UsageError(argv.length, USAGE);
};

if (import.meta.main) {
  try {
    const resolution: BaseResolution = resolveBase(process.cwd(), process.argv.slice(2), process.env);
    if (resolution.kind === "skip") {
      process.stdout.write(`${JSON.stringify({ skipped: true, reason: resolution.reason, unbumped_paths: [] }, null, 2)}\n`);
      process.exitCode = 0;
    } else {
      const result = runProducerGate(process.cwd(), { base: resolution.base });
      if (result.unbumped_paths.length > 0) {
        process.stderr.write(`${JSON.stringify({
          error: "SchemaVersionBumpRequired",
          message: "Schema content changed without a top-level version bump.",
          context: {
            unbumped_paths: result.unbumped_paths,
            repairs: result.unbumped_paths.map(
              (path) => `Bump the top-level version: field in ${path}.`,
            ),
          },
        }, null, 2)}\n`);
        process.exitCode = 1;
      } else {
        process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      }
    }
  } catch (error) {
    if (!(error instanceof Error) || !isKnownGateError(error)) throw error;
    process.stderr.write(`${JSON.stringify(formatKnownError(error), null, 2)}\n`);
    process.exitCode = 1;
  }
}
