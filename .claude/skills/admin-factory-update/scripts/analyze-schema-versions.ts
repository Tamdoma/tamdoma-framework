#!/usr/bin/env bun

import * as yaml from "js-yaml";

const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

type ModifiedSchemaInput = {
  readonly status: "modified";
  readonly path: string;
  readonly preContent: Buffer;
  readonly postContent: Buffer;
};

type RenamedSchemaInput = {
  readonly status: "renamed";
  readonly prePath: string;
  readonly postPath: string;
  readonly preContent: Buffer;
  readonly postContent: Buffer;
};

type AddedSchemaInput = {
  readonly status: "added";
  readonly path: string;
  readonly postContent: Buffer;
};

type DeletedSchemaInput = {
  readonly status: "deleted";
  readonly path: string;
  readonly preContent: Buffer;
};

export type SchemaChangeInput =
  | ModifiedSchemaInput
  | RenamedSchemaInput
  | AddedSchemaInput
  | DeletedSchemaInput;

export type SchemaChange =
  | {
      readonly kind: "modified";
      readonly path: string;
      readonly preVersion: string;
      readonly postVersion: string;
      readonly bytesChanged: boolean;
    }
  | {
      readonly kind: "renamed";
      readonly prePath: string;
      readonly postPath: string;
      readonly preVersion: string;
      readonly postVersion: string;
      readonly bytesChanged: boolean;
    }
  | {
      readonly kind: "added";
      readonly path: string;
      readonly version: string;
    }
  | {
      readonly kind: "deleted";
      readonly path: string;
      readonly version: string;
    };

export type SchemaVersionAnalysis = {
  readonly evidence: readonly SchemaChange[];
  readonly unbumped_paths: readonly string[];
  readonly confirmation_required: boolean;
};

export type ParsedSchemaChange =
  | { readonly status: "modified"; readonly path: string }
  | { readonly status: "renamed"; readonly prePath: string; readonly postPath: string }
  | { readonly status: "added"; readonly path: string }
  | { readonly status: "deleted"; readonly path: string };

export class SchemaVersionError extends Error {
  constructor(
    readonly path: string,
    readonly ref: string,
    readonly detail: string,
  ) {
    super(`Cannot read top-level version from ${path} at ${ref}: ${detail}`);
    this.name = "SchemaVersionError";
  }
}

export type GitCommandFailure = {
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
  readonly context: string;
};

export class GitCommandError extends Error {
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
  readonly context: string;

  constructor(failure: GitCommandFailure) {
    super(`${failure.context}: git ${failure.argv.join(" ")} failed with status ${failure.status}`);
    this.name = "GitCommandError";
    this.argv = failure.argv;
    this.status = failure.status;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
    this.launch_error = failure.launch_error;
    this.context = failure.context;
  }
}

export class GitChangeParseError extends Error {
  constructor(readonly record: string) {
    super(`Unsupported or malformed git --name-status -z record: ${JSON.stringify(record)}`);
    this.name = "GitChangeParseError";
  }
}

export class UsageError extends Error {
  constructor(
    readonly receivedArity: number,
    readonly usage: string,
  ) {
    super(`Expected 2 arguments, received ${receivedArity}. ${usage}`);
    this.name = "UsageError";
  }
}

const normalizePath = (path: string): string => path.replace(/\\/g, "/");

const compareText = (left: string, right: string): number => left < right ? -1 : left > right ? 1 : 0;

const extractVersion = (content: Buffer, path: string, ref: string): string => {
  let parsed: ReturnType<typeof yaml.load>;
  try {
    parsed = yaml.load(content.toString("utf8"));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new SchemaVersionError(path, ref, `invalid YAML: ${error.message}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new SchemaVersionError(path, ref, "expected a YAML object root");
  }
  if (!Object.prototype.hasOwnProperty.call(parsed, "version")) {
    throw new SchemaVersionError(path, ref, "missing own top-level version field");
  }
  const version = (parsed as {
    readonly version: string | number | boolean | object | null;
  }).version;
  if (typeof version !== "string") {
    throw new SchemaVersionError(path, ref, "top-level version must be a string");
  }
  if (!VERSION_PATTERN.test(version)) {
    throw new SchemaVersionError(path, ref, `top-level version must match N.N.N; received ${JSON.stringify(version)}`);
  }
  return version;
};

const evidencePath = (change: SchemaChange): string =>
  change.kind === "renamed" ? change.postPath : change.path;

const compareEvidence = (left: SchemaChange, right: SchemaChange): number => {
  const pathOrder = compareText(evidencePath(left), evidencePath(right));
  if (pathOrder !== 0) return pathOrder;
  const leftOldPath = left.kind === "renamed" ? left.prePath : "";
  const rightOldPath = right.kind === "renamed" ? right.prePath : "";
  return compareText(leftOldPath, rightOldPath);
};

const analyzeInput = (input: SchemaChangeInput): SchemaChange => {
  if (input.status === "modified") {
    const path = normalizePath(input.path);
    return {
      kind: "modified",
      path,
      preVersion: extractVersion(input.preContent, path, "pre"),
      postVersion: extractVersion(input.postContent, path, "post"),
      bytesChanged: !input.preContent.equals(input.postContent),
    };
  }
  if (input.status === "renamed") {
    const prePath = normalizePath(input.prePath);
    const postPath = normalizePath(input.postPath);
    return {
      kind: "renamed",
      prePath,
      postPath,
      preVersion: extractVersion(input.preContent, prePath, "pre"),
      postVersion: extractVersion(input.postContent, postPath, "post"),
      bytesChanged: !input.preContent.equals(input.postContent),
    };
  }
  if (input.status === "added") {
    const path = normalizePath(input.path);
    return { kind: "added", path, version: extractVersion(input.postContent, path, "post") };
  }
  const path = normalizePath(input.path);
  return { kind: "deleted", path, version: extractVersion(input.preContent, path, "pre") };
};

export const analyzeSchemaChanges = (
  inputs: readonly SchemaChangeInput[],
): SchemaVersionAnalysis => {
  const evidence = inputs.map(analyzeInput).sort(compareEvidence);
  const unbumped_paths = evidence
    .filter(
      (change): change is Extract<SchemaChange, { readonly kind: "modified" | "renamed" }> =>
        (change.kind === "modified" || change.kind === "renamed") &&
        change.bytesChanged &&
        change.preVersion === change.postVersion,
    )
    .map(evidencePath)
    .sort(compareText);
  return {
    evidence,
    unbumped_paths,
    confirmation_required: unbumped_paths.length > 0,
  };
};

export const parseNameStatusZ = (output: string): readonly ParsedSchemaChange[] => {
  const fields = output.split("\0");
  if (fields.at(-1) === "") fields.pop();
  const changes: ParsedSchemaChange[] = [];
  for (let index = 0; index < fields.length;) {
    const status = fields[index];
    index += 1;
    if (status === "M" || status === "A" || status === "D") {
      const path = fields[index];
      if (path === undefined || path === "") throw new GitChangeParseError(status);
      index += 1;
      changes.push(
        status === "M"
          ? { status: "modified", path: normalizePath(path) }
          : status === "A"
            ? { status: "added", path: normalizePath(path) }
            : { status: "deleted", path: normalizePath(path) },
      );
      continue;
    }
    if (/^R\d+$/.test(status)) {
      const prePath = fields[index];
      const postPath = fields[index + 1];
      if (prePath === undefined || prePath === "" || postPath === undefined || postPath === "") {
        throw new GitChangeParseError([status, prePath, postPath].filter(Boolean).join("\0"));
      }
      index += 2;
      changes.push({ status: "renamed", prePath: normalizePath(prePath), postPath: normalizePath(postPath) });
      continue;
    }
    throw new GitChangeParseError(status ?? "");
  }
  return changes;
};
