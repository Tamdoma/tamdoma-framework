#!/usr/bin/env bun

import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import {
  flattenDiagnosticMessageText,
  parseConfigFileTextToJson,
} from "typescript";

export const PROTECTED_ROOT_ARTIFACTS = [
  { path: "package.json", treatment: "co-owned" },
  { path: "bun.lock", treatment: "regenerate" },
  { path: "package-lock.json", treatment: "regenerate" },
  { path: "tsconfig.hooks.json", treatment: "provenance-resolved" },
  { path: "tsconfig.skills.json", treatment: "provenance-resolved" },
  { path: "tsconfig.tests.json", treatment: "provenance-resolved" },
] as const;

export type ProtectedRootPath = (typeof PROTECTED_ROOT_ARTIFACTS)[number]["path"];
export type StructuredRootPath =
  | "package.json"
  | "tsconfig.hooks.json"
  | "tsconfig.skills.json"
  | "tsconfig.tests.json";
export type TreeState =
  | { readonly kind: "present"; readonly text: string }
  | { readonly kind: "absent" };
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };
export type InputRefs = {
  readonly base_ref: string | null;
  readonly local_ref: string;
  readonly upstream_ref: string;
};
export type ArtifactVersions = {
  readonly base: TreeState;
  readonly local: TreeState;
  readonly upstream: TreeState;
};
export type ProtectedArtifactInputs = InputRefs & {
  readonly artifacts: Readonly<Record<StructuredRootPath, ArtifactVersions>>;
};
export type EvidenceValue =
  | { readonly kind: "absent" }
  | { readonly kind: "present"; readonly value: JsonValue };
export type Collision = {
  readonly file: StructuredRootPath;
  readonly operation: string;
  readonly base: EvidenceValue;
  readonly local: EvidenceValue;
  readonly upstream: EvidenceValue;
  readonly refs: InputRefs;
};
export type FileAction =
  | "merged"
  | "regenerated"
  | "unchanged"
  | "local-kept"
  | "halted";
export type FileResult = {
  readonly file: ProtectedRootPath;
  readonly action: FileAction;
  readonly preserved: readonly string[];
};
export type ByteWrite = {
  readonly file: StructuredRootPath;
  readonly text: string;
};
export type CommandRequest = {
  readonly file: "bun.lock" | "package-lock.json";
  readonly command: "bun" | "npm";
  readonly args: readonly string[];
};
export type ReadyPlan = {
  readonly kind: "ready";
  readonly refs: InputRefs;
  readonly files: readonly FileResult[];
  readonly writes: readonly ByteWrite[];
  readonly lockfile_commands: readonly CommandRequest[];
  readonly collisions: readonly [];
};
export type HaltedPlan = {
  readonly kind: "halted";
  readonly refs: InputRefs;
  readonly files: readonly FileResult[];
  readonly writes: readonly [];
  readonly lockfile_commands: readonly [];
  readonly collisions: readonly Collision[];
};
export type ResolutionPlan = ReadyPlan | HaltedPlan;
export type ProtectedArtifactResult = {
  readonly base_ref: string | null;
  readonly local_ref: string;
  readonly upstream_ref: string;
  readonly files: readonly FileResult[];
  readonly collisions: readonly Collision[];
};
export type CommandResult = {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
};
export type RetryWarning = {
  readonly event: "root_artifact_command_retry";
  readonly command: string;
  readonly args: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
};
export type ApplyAdapters = {
  readonly write: (file: StructuredRootPath, text: string) => void;
  readonly run: (command: string, args: readonly string[]) => CommandResult;
  readonly warn: (warning: RetryWarning) => void;
};

export class RootArtifactError extends Error {}

export class ArtifactParseError extends RootArtifactError {
  constructor(
    readonly file: StructuredRootPath,
    readonly ref: string,
    readonly detail: string,
  ) {
    super(`Cannot parse ${file} from ${ref}: ${detail}`);
    this.name = "ArtifactParseError";
  }
}

export class GitCommandError extends RootArtifactError {
  constructor(
    readonly argv: readonly string[],
    readonly status: number | null,
    readonly stdout: string,
    readonly stderr: string,
  ) {
    super(`Git command failed with status ${status}: git ${argv.join(" ")}`);
    this.name = "GitCommandError";
  }
}

export class LockfileCommandError extends RootArtifactError {
  constructor(
    readonly argv: readonly string[],
    readonly status: number | null,
    readonly stdout: string,
    readonly stderr: string,
  ) {
    super(`Lockfile command failed with status ${status}: ${argv.join(" ")}`);
    this.name = "LockfileCommandError";
  }
}

const IDENTITY_KEYS = new Set(["name", "version", "description", "private"]);
const MISSING = Symbol("missing");
type Missing = typeof MISSING;
type MaybeJson = JsonValue | Missing;
type MutableJsonObject = { [key: string]: JsonValue };

type MergeContext = {
  readonly file: "package.json";
  readonly refs: InputRefs;
  readonly noBase: boolean;
  readonly collisions: Collision[];
  readonly preserved: string[];
  upstreamApplied: boolean;
};

const isJsonObject = (value: MaybeJson): value is { readonly [key: string]: JsonValue } =>
  value !== MISSING && typeof value === "object" && value !== null && !Array.isArray(value);

const jsonEqual = (left: MaybeJson, right: MaybeJson): boolean => {
  if (left === MISSING || right === MISSING) return left === right;
  if (left === null || right === null) return left === right;
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => jsonEqual(value, right[index]))
    );
  }
  if (typeof left === "object" || typeof right === "object") {
    if (!isJsonObject(left) || !isJsonObject(right)) return false;
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every((key) => Object.hasOwn(right, key) && jsonEqual(left[key], right[key]))
    );
  }
  return left === right;
};

const evidence = (value: MaybeJson): EvidenceValue =>
  value === MISSING ? { kind: "absent" } : { kind: "present", value };

const escapePointer = (key: string): string => key.replace(/~/g, "~0").replace(/\//g, "~1");

const addCollision = (
  context: MergeContext,
  operation: string,
  base: MaybeJson,
  local: MaybeJson,
  upstream: MaybeJson,
): Missing => {
  context.collisions.push({
    file: context.file,
    operation,
    base: evidence(base),
    local: evidence(local),
    upstream: evidence(upstream),
    refs: context.refs,
  });
  return MISSING;
};

const orderedKeys = (base: MaybeJson, local: MaybeJson, upstream: MaybeJson): string[] => {
  const values: readonly MaybeJson[] = [upstream, local, base];
  const sources = values.filter(isJsonObject);
  return [...new Set(sources.flatMap((source) => Object.keys(source)))];
};

const child = (value: MaybeJson, key: string): MaybeJson =>
  isJsonObject(value) && Object.hasOwn(value, key) ? value[key] : MISSING;

const resolveNode = (
  base: MaybeJson,
  local: MaybeJson,
  upstream: MaybeJson,
  pointer: string,
  identity: boolean,
  context: MergeContext,
): MaybeJson => {
  if (identity && context.noBase) {
    const selected = local === MISSING ? upstream : local;
    if (local === MISSING && upstream !== MISSING) context.upstreamApplied = true;
    if (local !== MISSING && !jsonEqual(local, upstream)) context.preserved.push(pointer);
    return selected;
  }

  if (identity) {
    if (jsonEqual(local, upstream)) return local;
    if (jsonEqual(local, base)) {
      context.upstreamApplied = true;
      return upstream;
    }
    if (jsonEqual(upstream, base)) {
      context.preserved.push(pointer);
      return local;
    }
    return addCollision(context, pointer, base, local, upstream);
  }

  if (local === MISSING && upstream === MISSING) return MISSING;

  if (base === MISSING && local === MISSING) {
    context.upstreamApplied = upstream !== MISSING;
    return upstream;
  }

  if (base === MISSING && upstream === MISSING) {
    if (local !== MISSING) context.preserved.push(pointer);
    return local;
  }

  if (!context.noBase && upstream === MISSING && jsonEqual(local, base)) {
    context.upstreamApplied = base !== MISSING;
    return MISSING;
  }

  const values: readonly MaybeJson[] = [base, local, upstream];
  const valuesAreObjects = values.every(
    (value) => value === MISSING || isJsonObject(value),
  );
  if (valuesAreObjects && values.some(isJsonObject)) {
    const result = Object.create(null) as MutableJsonObject;
    for (const key of orderedKeys(base, local, upstream)) {
      const resolved = resolveNode(
        child(base, key),
        child(local, key),
        child(upstream, key),
        `${pointer}/${escapePointer(key)}`,
        pointer === "" && IDENTITY_KEYS.has(key),
        context,
      );
      if (resolved !== MISSING) result[key] = resolved;
    }
    return result;
  }

  if (context.noBase) {
    if (local === MISSING) {
      context.upstreamApplied = upstream !== MISSING;
      return upstream;
    }
    if (upstream === MISSING) {
      context.preserved.push(pointer);
      return local;
    }
    return jsonEqual(local, upstream)
      ? local
      : addCollision(context, pointer, base, local, upstream);
  }

  if (jsonEqual(local, upstream)) return local;
  if (jsonEqual(local, base)) {
    context.upstreamApplied = true;
    return upstream;
  }
  if (jsonEqual(upstream, base)) {
    return addCollision(context, pointer, base, local, upstream);
  }
  return addCollision(context, pointer, base, local, upstream);
};

const strictJsonObject = (file: "package.json", ref: string, text: string): JsonValue => {
  try {
    const value = JSON.parse(text) as JsonValue;
    if (!isJsonObject(value)) throw new ArtifactParseError(file, ref, "root must be an object");
    return value;
  } catch (error) {
    if (error instanceof ArtifactParseError) throw error;
    const detail = error instanceof Error ? error.message : String(error);
    throw new ArtifactParseError(file, ref, detail);
  }
};

const validateJsonc = (file: StructuredRootPath, ref: string, text: string): void => {
  const parsed = parseConfigFileTextToJson(file, text);
  if (parsed.error !== undefined) {
    throw new ArtifactParseError(
      file,
      ref,
      flattenDiagnosticMessageText(parsed.error.messageText, "\n"),
    );
  }
};

const presentJson = (
  file: "package.json",
  ref: string,
  state: TreeState,
): MaybeJson => state.kind === "absent" ? MISSING : strictJsonObject(file, ref, state.text);

const fileCollision = (
  file: StructuredRootPath,
  operation: string,
  versions: ArtifactVersions,
  refs: InputRefs,
): Collision => ({
  file,
  operation,
  base: versions.base.kind === "absent"
    ? { kind: "absent" }
    : { kind: "present", value: versions.base.text },
  local: versions.local.kind === "absent"
    ? { kind: "absent" }
    : { kind: "present", value: versions.local.text },
  upstream: versions.upstream.kind === "absent"
    ? { kind: "absent" }
    : { kind: "present", value: versions.upstream.text },
  refs,
});

export const serializeManifest = (value: JsonValue): string =>
  `${JSON.stringify(value, null, 2)}\n`;

const resolveManifest = (
  versions: ArtifactVersions,
  refs: InputRefs,
): { readonly result: FileResult; readonly write: ByteWrite | null; readonly collisions: readonly Collision[] } => {
  const context: MergeContext = {
    file: "package.json",
    refs,
    noBase: refs.base_ref === null,
    collisions: [],
    preserved: [],
    upstreamApplied: false,
  };
  const base = presentJson("package.json", refs.base_ref ?? "<no-base>", versions.base);
  const local = presentJson("package.json", refs.local_ref, versions.local);
  const upstream = presentJson("package.json", refs.upstream_ref, versions.upstream);
  if (local === MISSING || upstream === MISSING) {
    return {
      result: { file: "package.json", action: "halted", preserved: [] },
      write: null,
      collisions: [fileCollision("package.json", "whole-file deletion or rename", versions, refs)],
    };
  }
  const merged = resolveNode(base, local, upstream, "", false, context);
  if (context.collisions.length > 0 || merged === MISSING) {
    return {
      result: { file: "package.json", action: "halted", preserved: context.preserved },
      write: null,
      collisions: context.collisions,
    };
  }
  const action: FileAction = context.upstreamApplied
    ? "merged"
    : context.preserved.length > 0
      ? "local-kept"
      : "unchanged";
  return {
    result: { file: "package.json", action, preserved: context.preserved },
    write: { file: "package.json", text: serializeManifest(merged) },
    collisions: [],
  };
};

const resolveTsconfig = (
  file: Exclude<StructuredRootPath, "package.json">,
  versions: ArtifactVersions,
  refs: InputRefs,
): { readonly result: FileResult; readonly write: ByteWrite | null; readonly collisions: readonly Collision[] } => {
  for (const [ref, state] of [
    [refs.base_ref ?? "<no-base>", versions.base],
    [refs.local_ref, versions.local],
    [refs.upstream_ref, versions.upstream],
  ] as const) {
    if (state.kind === "present") validateJsonc(file, ref, state.text);
  }
  if (versions.local.kind === "absent" || versions.upstream.kind === "absent") {
    return {
      result: { file, action: "halted", preserved: [] },
      write: null,
      collisions: [fileCollision(file, "whole-file deletion or rename", versions, refs)],
    };
  }
  const local = versions.local.text;
  const upstream = versions.upstream.text;
  if (versions.base.kind === "absent") {
    return local === upstream
      ? {
          result: { file, action: "unchanged", preserved: [] },
          write: { file, text: local },
          collisions: [],
        }
      : {
          result: { file, action: "halted", preserved: [] },
          write: null,
          collisions: [fileCollision(file, "no-base divergent file", versions, refs)],
        };
  }
  const base = versions.base.text;
  if (local === upstream) {
    return {
      result: { file, action: "unchanged", preserved: [] },
      write: { file, text: local },
      collisions: [],
    };
  }
  if (local === base) {
    return {
      result: { file, action: "merged", preserved: [] },
      write: { file, text: upstream },
      collisions: [],
    };
  }
  if (upstream === base) {
    return {
      result: { file, action: "local-kept", preserved: [file] },
      write: { file, text: local },
      collisions: [],
    };
  }
  return {
    result: { file, action: "halted", preserved: [] },
    write: null,
    collisions: [fileCollision(file, "divergent file", versions, refs)],
  };
};

export const resolveProtectedArtifacts = (inputs: ProtectedArtifactInputs): ResolutionPlan => {
  const refs: InputRefs = {
    base_ref: inputs.base_ref,
    local_ref: inputs.local_ref,
    upstream_ref: inputs.upstream_ref,
  };
  const resolutions = [
    resolveManifest(inputs.artifacts["package.json"], refs),
    resolveTsconfig("tsconfig.hooks.json", inputs.artifacts["tsconfig.hooks.json"], refs),
    resolveTsconfig("tsconfig.skills.json", inputs.artifacts["tsconfig.skills.json"], refs),
    resolveTsconfig("tsconfig.tests.json", inputs.artifacts["tsconfig.tests.json"], refs),
  ];
  const collisions = resolutions.flatMap((resolution) => resolution.collisions);
  if (collisions.length > 0) {
    return {
      kind: "halted",
      refs,
      files: PROTECTED_ROOT_ARTIFACTS.map(({ path }) => ({
        file: path,
        action: "halted" as const,
        preserved: [],
      })),
      writes: [],
      lockfile_commands: [],
      collisions,
    };
  }
  const writes = resolutions.map((resolution) => resolution.write).filter(
    (write): write is ByteWrite => write !== null,
  );
  return {
    kind: "ready",
    refs,
    files: resolutions.map((resolution) => resolution.result),
    writes,
    lockfile_commands: [
      {
        file: "bun.lock",
        command: "bun",
        args: ["install", "--lockfile-only", "--ignore-scripts"],
      },
      {
        file: "package-lock.json",
        command: "npm",
        args: [
          "install",
          "--package-lock-only",
          "--ignore-scripts",
          "--no-audit",
          "--no-fund",
        ],
      },
    ],
    collisions: [],
  };
};

const runWithRetry = (request: CommandRequest, adapters: ApplyAdapters): void => {
  const first = adapters.run(request.command, request.args);
  if (first.status === 0) return;
  adapters.warn({
    event: "root_artifact_command_retry",
    command: request.command,
    args: request.args,
    status: first.status,
    stdout: first.stdout,
    stderr: first.stderr,
  });
  const second = adapters.run(request.command, request.args);
  if (second.status !== 0) {
    throw new LockfileCommandError(
      [request.command, ...request.args],
      second.status,
      second.stdout,
      second.stderr,
    );
  }
};

export const applyResolutionPlan = (
  plan: ReadyPlan,
  adapters: ApplyAdapters,
): ProtectedArtifactResult => {
  for (const write of plan.writes) adapters.write(write.file, write.text);
  for (const request of plan.lockfile_commands) runWithRetry(request, adapters);
  return {
    base_ref: plan.refs.base_ref,
    local_ref: plan.refs.local_ref,
    upstream_ref: plan.refs.upstream_ref,
    files: [
      ...plan.files,
      { file: "bun.lock", action: "regenerated", preserved: [] },
      { file: "package-lock.json", action: "regenerated", preserved: [] },
    ],
    collisions: [],
  };
};

type ExecFailure = {
  readonly status: number | null;
  readonly stdout: string | Uint8Array;
  readonly stderr: string | Uint8Array;
};

const git = (args: readonly string[]): { readonly status: 0; readonly stdout: string; readonly stderr: string } => {
  try {
    const stdout = execFileSync("git", [...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    const failure = error as ExecFailure;
    throw new GitCommandError(args, failure.status, String(failure.stdout), String(failure.stderr));
  }
};

const mergeBase = (localRef: string, upstreamRef: string): string | null => {
  try {
    return execFileSync("git", ["merge-base", localRef, upstreamRef], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    const failure = error as ExecFailure;
    if (failure.status === 1) return null;
    throw new GitCommandError(
      ["merge-base", localRef, upstreamRef],
      failure.status,
      String(failure.stdout),
      String(failure.stderr),
    );
  }
};

const readTreeState = (ref: string | null, path: StructuredRootPath): TreeState => {
  if (ref === null) return { kind: "absent" };
  const present = git(["ls-tree", "--name-only", ref, "--", path]).stdout.trim().length > 0;
  return present
    ? { kind: "present", text: git(["show", `${ref}:${path}`]).stdout }
    : { kind: "absent" };
};

const commandAdapter = (command: string, args: readonly string[]): CommandResult => {
  const result = spawnSync(command, [...args], { encoding: "utf8" });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
};

const main = (): void => {
  const localRef = process.argv[2];
  const upstreamRef = process.argv[3];
  if (localRef === undefined || upstreamRef === undefined) {
    throw new RootArtifactError(
      "usage: run-root-artifact-merge.ts <pre_merge_sha> <upstream_sha>",
    );
  }
  const baseRef = mergeBase(localRef, upstreamRef);
  const structuredPaths: readonly StructuredRootPath[] = [
    "package.json",
    "tsconfig.hooks.json",
    "tsconfig.skills.json",
    "tsconfig.tests.json",
  ];
  const artifacts = Object.fromEntries(
    structuredPaths.map((path) => [
      path,
      {
        base: readTreeState(baseRef, path),
        local: readTreeState(localRef, path),
        upstream: readTreeState(upstreamRef, path),
      },
    ]),
  ) as Readonly<Record<StructuredRootPath, ArtifactVersions>>;
  const plan = resolveProtectedArtifacts({
    base_ref: baseRef,
    local_ref: localRef,
    upstream_ref: upstreamRef,
    artifacts,
  });
  if (plan.kind === "halted") {
    process.stdout.write(`${JSON.stringify({
      base_ref: plan.refs.base_ref,
      local_ref: plan.refs.local_ref,
      upstream_ref: plan.refs.upstream_ref,
      files: plan.files,
      collisions: plan.collisions,
    }, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }
  const result = applyResolutionPlan(plan, {
    write: (file, text) => writeFileSync(file, text, "utf8"),
    run: commandAdapter,
    warn: (warning) => process.stderr.write(`${JSON.stringify(warning)}\n`),
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
};

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    if (error instanceof RootArtifactError) {
      process.stderr.write(`${JSON.stringify({
        error: error.name,
        message: error.message,
        context: error,
      }, null, 2)}\n`);
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}
