#!/usr/bin/env bun

import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import {
  flattenDiagnosticMessageText,
  parseConfigFileTextToJson,
} from "typescript";

export const PROTECTED_ROOT_ARTIFACTS = [
  { path: "package.json", treatment: "co-owned" },
  { path: "bun.lock", treatment: "regenerate" },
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
  readonly file: "bun.lock";
  readonly command: "bun";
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
  readonly launch_error: string | null;
};
export type RetryWarning = {
  readonly event: "root_artifact_command_retry";
  readonly command: string;
  readonly args: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
};
export type ApplyAdapters = {
  readonly write: (file: StructuredRootPath, text: string) => void;
  readonly run: (command: string, args: readonly string[]) => CommandResult;
  readonly warn: (warning: RetryWarning) => void;
};

type CommandFailure = {
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
};
type LockfileCommandFailure = CommandFailure & {
  readonly result: ProtectedArtifactResult;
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
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;

  constructor(failure: CommandFailure) {
    super(`Git command failed with status ${failure.status}: git ${failure.argv.join(" ")}`);
    this.name = "GitCommandError";
    this.argv = failure.argv;
    this.status = failure.status;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
    this.launch_error = failure.launch_error;
  }
}

export class LockfileCommandError extends RootArtifactError {
  readonly argv: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly launch_error: string | null;
  readonly result: ProtectedArtifactResult;

  constructor(failure: LockfileCommandFailure) {
    super(`Lockfile command failed with status ${failure.status}: ${failure.argv.join(" ")}`);
    this.name = "LockfileCommandError";
    this.argv = failure.argv;
    this.status = failure.status;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
    this.launch_error = failure.launch_error;
    this.result = failure.result;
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

type NodeVersions = {
  readonly base: MaybeJson;
  readonly local: MaybeJson;
  readonly upstream: MaybeJson;
};

type ResolveNodeInput = NodeVersions & {
  readonly pointer: string;
  readonly identity: boolean;
  readonly context: MergeContext;
};

type CollisionInput = NodeVersions & {
  readonly context: MergeContext;
  readonly operation: string;
};

type FileCollisionInput = {
  readonly file: StructuredRootPath;
  readonly operation: string;
  readonly versions: ArtifactVersions;
  readonly refs: InputRefs;
};

const isJsonObject = (value: MaybeJson): value is { readonly [key: string]: JsonValue } =>
  value !== MISSING && typeof value === "object" && value !== null && !Array.isArray(value);

const jsonArraysEqual = (
  left: readonly JsonValue[],
  right: readonly JsonValue[],
): boolean => {
  if (left.length !== right.length) return false;
  return left.every((value, index) => jsonEqual(value, right[index]));
};

const jsonObjectsEqual = (
  left: { readonly [key: string]: JsonValue },
  right: { readonly [key: string]: JsonValue },
): boolean => {
  const leftKeys = Object.keys(left);
  if (leftKeys.length !== Object.keys(right).length) return false;
  return leftKeys.every((key) =>
    Object.hasOwn(right, key) ? jsonEqual(left[key], right[key]) : false
  );
};

type EqualityShortcut =
  | { readonly kind: "equal"; readonly value: boolean }
  | { readonly kind: "continue" };

const resolveSpecialEquality = (left: MaybeJson, right: MaybeJson): EqualityShortcut => {
  if (left === MISSING) return { kind: "equal", value: right === MISSING };
  if (right === MISSING) return { kind: "equal", value: false };
  if (left === null) return { kind: "equal", value: right === null };
  if (right === null) return { kind: "equal", value: false };
  return { kind: "continue" };
};

const jsonEqual = (left: MaybeJson, right: MaybeJson): boolean => {
  const special = resolveSpecialEquality(left, right);
  if (special.kind === "equal") return special.value;
  if (Array.isArray(left)) {
    if (!Array.isArray(right)) return false;
    return jsonArraysEqual(left, right);
  }
  if (Array.isArray(right)) return false;
  if (isJsonObject(left)) {
    if (!isJsonObject(right)) return false;
    return jsonObjectsEqual(left, right);
  }
  if (isJsonObject(right)) return false;
  return left === right;
};

const evidence = (value: MaybeJson): EvidenceValue =>
  value === MISSING ? { kind: "absent" } : { kind: "present", value };

const escapePointer = (key: string): string => key.replace(/~/g, "~0").replace(/\//g, "~1");

const addCollision = (input: CollisionInput): Missing => {
  input.context.collisions.push({
    file: input.context.file,
    operation: input.operation,
    base: evidence(input.base),
    local: evidence(input.local),
    upstream: evidence(input.upstream),
    refs: input.context.refs,
  });
  return MISSING;
};

const orderedKeys = (versions: NodeVersions): string[] => {
  const values: readonly MaybeJson[] = [versions.upstream, versions.local, versions.base];
  const sources = values.filter(isJsonObject);
  return [...new Set(sources.flatMap((source) => Object.keys(source)))];
};

const child = (value: MaybeJson, key: string): MaybeJson =>
  isJsonObject(value) && Object.hasOwn(value, key) ? value[key] : MISSING;

const collisionFor = (input: ResolveNodeInput): Missing => addCollision({
  context: input.context,
  operation: input.pointer,
  base: input.base,
  local: input.local,
  upstream: input.upstream,
});

const resolveNoBaseIdentity = (input: ResolveNodeInput): MaybeJson => {
  const selected = input.local === MISSING ? input.upstream : input.local;
  if (input.local === MISSING && input.upstream !== MISSING) {
    input.context.upstreamApplied = true;
  }
  if (input.local !== MISSING && !jsonEqual(input.local, input.upstream)) {
    input.context.preserved.push(input.pointer);
  }
  return selected;
};

const resolveWithBaseIdentity = (input: ResolveNodeInput): MaybeJson => {
  if (jsonEqual(input.local, input.upstream)) return input.local;
  if (jsonEqual(input.local, input.base)) {
    input.context.upstreamApplied = true;
    return input.upstream;
  }
  if (jsonEqual(input.upstream, input.base)) {
    input.context.preserved.push(input.pointer);
    return input.local;
  }
  return collisionFor(input);
};

const isRecursiveObject = (input: ResolveNodeInput): boolean => {
  const values: readonly MaybeJson[] = [input.base, input.local, input.upstream];
  const objectOrMissing = values.every((value) =>
    value === MISSING ? true : isJsonObject(value)
  );
  return objectOrMissing && values.some(isJsonObject);
};

const resolveObject = (input: ResolveNodeInput): JsonValue => {
  const result = Object.create(null) as MutableJsonObject;
  for (const key of orderedKeys(input)) {
    const resolved = resolveNode({
      base: child(input.base, key),
      local: child(input.local, key),
      upstream: child(input.upstream, key),
      pointer: `${input.pointer}/${escapePointer(key)}`,
      identity: input.pointer === "" && IDENTITY_KEYS.has(key),
      context: input.context,
    });
    if (resolved !== MISSING) result[key] = resolved;
  }
  return result;
};

const resolveNoBaseLeaf = (input: ResolveNodeInput): MaybeJson => {
  if (input.local === MISSING) {
    input.context.upstreamApplied = input.upstream !== MISSING;
    return input.upstream;
  }
  if (input.upstream === MISSING) {
    input.context.preserved.push(input.pointer);
    return input.local;
  }
  return jsonEqual(input.local, input.upstream) ? input.local : collisionFor(input);
};

const resolveWithBaseLeaf = (input: ResolveNodeInput): MaybeJson => {
  if (jsonEqual(input.local, input.upstream)) return input.local;
  if (jsonEqual(input.local, input.base)) {
    input.context.upstreamApplied = true;
    return input.upstream;
  }
  return collisionFor(input);
};

type EarlyNodeResolution =
  | { readonly kind: "resolved"; readonly value: MaybeJson }
  | { readonly kind: "continue" };

const resolveIdentityNode = (input: ResolveNodeInput): MaybeJson =>
  input.context.noBase
    ? resolveNoBaseIdentity(input)
    : resolveWithBaseIdentity(input);

const resolveAbsentSides = (input: ResolveNodeInput): EarlyNodeResolution => {
  if (input.local === MISSING) {
    if (input.upstream === MISSING) return { kind: "resolved", value: MISSING };
    if (input.base === MISSING) {
      input.context.upstreamApplied = true;
      return { kind: "resolved", value: input.upstream };
    }
  }
  if (input.base === MISSING && input.upstream === MISSING) {
    input.context.preserved.push(input.pointer);
    return { kind: "resolved", value: input.local };
  }
  return { kind: "continue" };
};

const acceptsUpstreamDeletion = (input: ResolveNodeInput): boolean =>
  !input.context.noBase &&
  input.upstream === MISSING &&
  jsonEqual(input.local, input.base);

const resolveNode = (input: ResolveNodeInput): MaybeJson => {
  if (input.identity) return resolveIdentityNode(input);
  const absentSides = resolveAbsentSides(input);
  if (absentSides.kind === "resolved") return absentSides.value;
  if (acceptsUpstreamDeletion(input)) {
    input.context.upstreamApplied = input.base !== MISSING;
    return MISSING;
  }
  if (isRecursiveObject(input)) return resolveObject(input);
  if (input.context.noBase) return resolveNoBaseLeaf(input);
  return resolveWithBaseLeaf(input);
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

const fileCollision = (input: FileCollisionInput): Collision => ({
  file: input.file,
  operation: input.operation,
  base: input.versions.base.kind === "absent"
    ? { kind: "absent" }
    : { kind: "present", value: input.versions.base.text },
  local: input.versions.local.kind === "absent"
    ? { kind: "absent" }
    : { kind: "present", value: input.versions.local.text },
  upstream: input.versions.upstream.kind === "absent"
    ? { kind: "absent" }
    : { kind: "present", value: input.versions.upstream.text },
  refs: input.refs,
});

export const serializeManifest = (value: JsonValue): string =>
  `${JSON.stringify(value, null, 2)}\n`;

type StructuredResolution = {
  readonly result: FileResult;
  readonly write: ByteWrite | null;
  readonly collisions: readonly Collision[];
};

type ReadyResolutionInput = {
  readonly file: StructuredRootPath;
  readonly action: FileAction;
  readonly text: string;
  readonly preserved: readonly string[];
};

const readyResolution = (input: ReadyResolutionInput): StructuredResolution => ({
  result: {
    file: input.file,
    action: input.action,
    preserved: input.preserved,
  },
  write: { file: input.file, text: input.text },
  collisions: [],
});

type HaltedResolutionInput = {
  readonly file: StructuredRootPath;
  readonly preserved: readonly string[];
  readonly collision: Collision;
};

const haltedResolution = (input: HaltedResolutionInput): StructuredResolution => ({
  result: { file: input.file, action: "halted", preserved: input.preserved },
  write: null,
  collisions: [input.collision],
});

const resolveManifest = (
  versions: ArtifactVersions,
  refs: InputRefs,
): StructuredResolution => {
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
      collisions: [fileCollision({
        file: "package.json",
        operation: "whole-file deletion or rename",
        versions,
        refs,
      })],
    };
  }
  const merged = resolveNode({
    base,
    local,
    upstream,
    pointer: "",
    identity: false,
    context,
  });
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

const validateTsconfigVersions = (
  file: Exclude<StructuredRootPath, "package.json">,
  versions: ArtifactVersions,
  refs: InputRefs,
): void => {
  for (const [ref, state] of [
    [refs.base_ref ?? "<no-base>", versions.base],
    [refs.local_ref, versions.local],
    [refs.upstream_ref, versions.upstream],
  ] as const) {
    if (state.kind === "present") validateJsonc(file, ref, state.text);
  }
};

type PresentTreeState = Extract<TreeState, { readonly kind: "present" }>;
type NoBaseTsconfigVersions = {
  readonly base: { readonly kind: "absent" };
  readonly local: PresentTreeState;
  readonly upstream: PresentTreeState;
};
type BasedTsconfigVersions = {
  readonly base: PresentTreeState;
  readonly local: PresentTreeState;
  readonly upstream: PresentTreeState;
};

const resolveNoBaseTsconfig = (
  file: Exclude<StructuredRootPath, "package.json">,
  versions: NoBaseTsconfigVersions,
  refs: InputRefs,
): StructuredResolution => versions.local.text === versions.upstream.text
    ? readyResolution({
        file,
        action: "unchanged",
        text: versions.local.text,
        preserved: [],
      })
    : haltedResolution({
        file,
        preserved: [],
        collision: fileCollision({
          file,
          operation: "no-base divergent file",
          versions,
          refs,
        }),
      });

const resolveWithBaseTsconfig = (
  file: Exclude<StructuredRootPath, "package.json">,
  versions: BasedTsconfigVersions,
  refs: InputRefs,
): StructuredResolution => {
  if (versions.local.text === versions.upstream.text) {
    return readyResolution({ file, action: "unchanged", text: versions.local.text, preserved: [] });
  }
  if (versions.local.text === versions.base.text) {
    return readyResolution({ file, action: "merged", text: versions.upstream.text, preserved: [] });
  }
  if (versions.upstream.text === versions.base.text) {
    return readyResolution({ file, action: "local-kept", text: versions.local.text, preserved: [file] });
  }
  return haltedResolution({
    file,
    preserved: [],
    collision: fileCollision({
      file,
      operation: "divergent file",
      versions,
      refs,
    }),
  });
};

const resolveTsconfig = (
  file: Exclude<StructuredRootPath, "package.json">,
  versions: ArtifactVersions,
  refs: InputRefs,
): StructuredResolution => {
  validateTsconfigVersions(file, versions, refs);
  if (versions.local.kind === "absent" || versions.upstream.kind === "absent") {
    return haltedResolution({
      file,
      preserved: [],
      collision: fileCollision({
        file,
        operation: "whole-file deletion or rename",
        versions,
        refs,
      }),
    });
  }
  if (versions.base.kind === "absent") {
    return resolveNoBaseTsconfig(file, {
      base: versions.base,
      local: versions.local,
      upstream: versions.upstream,
    }, refs);
  }
  return resolveWithBaseTsconfig(file, {
    base: versions.base,
    local: versions.local,
    upstream: versions.upstream,
  }, refs);
};

const LOCKFILE_COMMANDS: readonly CommandRequest[] = [
  {
    file: "bun.lock",
    command: "bun",
    args: ["install", "--lockfile-only", "--ignore-scripts"],
  },
];

const resolveStructuredArtifacts = (
  inputs: ProtectedArtifactInputs,
  refs: InputRefs,
): readonly StructuredResolution[] => [
    resolveManifest(inputs.artifacts["package.json"], refs),
    resolveTsconfig("tsconfig.hooks.json", inputs.artifacts["tsconfig.hooks.json"], refs),
    resolveTsconfig("tsconfig.skills.json", inputs.artifacts["tsconfig.skills.json"], refs),
    resolveTsconfig("tsconfig.tests.json", inputs.artifacts["tsconfig.tests.json"], refs),
  ];

const haltedFileResults = (
  resolutions: readonly StructuredResolution[],
): readonly FileResult[] => {
  const structured = new Map<ProtectedRootPath, FileResult>(
    resolutions.map((resolution) => [resolution.result.file, resolution.result]),
  );
  return PROTECTED_ROOT_ARTIFACTS.map(({ path, treatment }) =>
    treatment === "regenerate"
      ? { file: path, action: "halted", preserved: [] }
      : structured.get(path)!
  );
};

export const resolveProtectedArtifacts = (inputs: ProtectedArtifactInputs): ResolutionPlan => {
  const refs: InputRefs = {
    base_ref: inputs.base_ref,
    local_ref: inputs.local_ref,
    upstream_ref: inputs.upstream_ref,
  };
  const resolutions = resolveStructuredArtifacts(inputs, refs);
  const collisions = resolutions.flatMap((resolution) => resolution.collisions);
  if (collisions.length > 0) {
    return {
      kind: "halted",
      refs,
      files: haltedFileResults(resolutions),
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
    lockfile_commands: LOCKFILE_COMMANDS,
    collisions: [],
  };
};

const runWithRetry = (
  request: CommandRequest,
  adapters: ApplyAdapters,
  failureResult: ProtectedArtifactResult,
): void => {
  const first = adapters.run(request.command, request.args);
  if (first.status === 0) return;
  adapters.warn({
    event: "root_artifact_command_retry",
    command: request.command,
    args: request.args,
    status: first.status,
    stdout: first.stdout,
    stderr: first.stderr,
    launch_error: first.launch_error,
  });
  const second = adapters.run(request.command, request.args);
  if (second.status !== 0) {
    throw new LockfileCommandError({
      argv: [request.command, ...request.args],
      status: second.status,
      stdout: second.stdout,
      stderr: second.stderr,
      launch_error: second.launch_error,
      result: failureResult,
    });
  }
};

const appliedResult = (
  plan: ReadyPlan,
  regenerated: readonly CommandRequest["file"][],
): ProtectedArtifactResult => ({
  base_ref: plan.refs.base_ref,
  local_ref: plan.refs.local_ref,
  upstream_ref: plan.refs.upstream_ref,
  files: [
    ...plan.files,
    ...plan.lockfile_commands.map(({ file }) => ({
      file,
      action: regenerated.includes(file) ? "regenerated" as const : "halted" as const,
      preserved: [],
    })),
  ],
  collisions: [],
});

export const applyResolutionPlan = (
  plan: ReadyPlan,
  adapters: ApplyAdapters,
): ProtectedArtifactResult => {
  for (const write of plan.writes) adapters.write(write.file, write.text);
  for (const [index, request] of plan.lockfile_commands.entries()) {
    const completed = plan.lockfile_commands.slice(0, index).map(({ file }) => file);
    runWithRetry(request, adapters, appliedResult(plan, completed));
  }
  return appliedResult(plan, plan.lockfile_commands.map(({ file }) => file));
};

type ExecFailure = Error & {
  readonly status?: number | null;
  readonly stdout?: string | Uint8Array | null;
  readonly stderr?: string | Uint8Array | null;
};

const normalizeExecFailure = (
  error: unknown,
  argv: readonly string[],
): CommandFailure => {
  if (!(error instanceof Error)) throw error;
  const failure = error as ExecFailure;
  return {
    argv,
    status: failure.status ?? null,
    stdout: failure.stdout?.toString() ?? "",
    stderr: failure.stderr?.toString() ?? "",
    launch_error: failure.status == null ? failure.message : null,
  };
};

const git = (cwd: string, args: readonly string[]): { readonly status: 0; readonly stdout: string; readonly stderr: string } => {
  try {
    const stdout = execFileSync("git", [...args], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    throw new GitCommandError(normalizeExecFailure(error, args));
  }
};

const mergeBase = (cwd: string, localRef: string, upstreamRef: string): string | null => {
  try {
    return execFileSync("git", ["merge-base", localRef, upstreamRef], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    const failure = normalizeExecFailure(
      error,
      ["merge-base", localRef, upstreamRef],
    );
    if (failure.status === 1) return null;
    throw new GitCommandError(failure);
  }
};

const readTreeState = (cwd: string, ref: string | null, filePath: StructuredRootPath): TreeState => {
  if (ref === null) return { kind: "absent" };
  const present = git(cwd, ["ls-tree", "--name-only", ref, "--", filePath]).stdout.trim().length > 0;
  return present
    ? { kind: "present", text: git(cwd, ["show", `${ref}:${filePath}`]).stdout }
    : { kind: "absent" };
};

export const commandAdapter = (command: string, args: readonly string[], cwd?: string): CommandResult => {
  const result = spawnSync(command, [...args], { cwd, encoding: "utf8" });
  return {
    status: result.status ?? null,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    launch_error: result.error?.message ?? null,
  };
};

export const runRootArtifactMerge = (
  cwd: string,
  localRef: string,
  upstreamRef: string,
): ProtectedArtifactResult => {
  const baseRef = mergeBase(cwd, localRef, upstreamRef);
  const structuredPaths: readonly StructuredRootPath[] = [
    "package.json",
    "tsconfig.hooks.json",
    "tsconfig.skills.json",
    "tsconfig.tests.json",
  ];
  const artifacts = Object.fromEntries(
    structuredPaths.map((filePath) => [
      filePath,
      {
        base: readTreeState(cwd, baseRef, filePath),
        local: readTreeState(cwd, localRef, filePath),
        upstream: readTreeState(cwd, upstreamRef, filePath),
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
    return {
      base_ref: plan.refs.base_ref,
      local_ref: plan.refs.local_ref,
      upstream_ref: plan.refs.upstream_ref,
      files: plan.files,
      collisions: plan.collisions,
    };
  }
  return applyResolutionPlan(plan, {
    write: (file, text) => writeFileSync(path.join(cwd, file), text, "utf8"),
    run: (command, args) => commandAdapter(command, args, cwd),
    warn: (warning) => process.stderr.write(`${JSON.stringify(warning)}\n`),
  });
};

const main = (): void => {
  const localRef = process.argv[2];
  const upstreamRef = process.argv[3];
  if (localRef === undefined || upstreamRef === undefined) {
    throw new RootArtifactError(
      "usage: run-root-artifact-merge.ts <pre_merge_sha> <upstream_sha>",
    );
  }
  const result = runRootArtifactMerge(process.cwd(), localRef, upstreamRef);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.collisions.length > 0) process.exitCode = 1;
};

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    if (error instanceof LockfileCommandError) {
      process.stderr.write(`${JSON.stringify({
        error: error.name,
        message: error.message,
        context: {
          argv: error.argv,
          status: error.status,
          stdout: error.stdout,
          stderr: error.stderr,
          launch_error: error.launch_error,
        },
        result: error.result,
      }, null, 2)}\n`);
      process.exitCode = 1;
    } else if (error instanceof RootArtifactError) {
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
