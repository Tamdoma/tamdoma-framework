#!/usr/bin/env bun
// Disposable-consumer fixture harness for admin-factory-update stage fixtures.
// Every git mutation happens in os.tmpdir() repos; never the live worktree.
// The consumer clones the framework repo older revision, so the pair shares
// history; tamdomasource carries the canonical URL while a per-consumer ssh
// wrapper redirects the fetch to the local framework dir (no network).

import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { publishRelease } from "./release-publisher";

export { publishRelease };

const NL = String.fromCharCode(10);

export const RUNNER_PATH = new URL("../scripts/run-factory-update.ts", import.meta.url).pathname;
export const WORKTREE_ROOT = path.normalize(new URL("../../../..", import.meta.url).pathname);

export const CANONICAL_SSH = "git@github.com:Tamdoma/tamdoma-framework.git";
export const CANONICAL_HTTPS = "https://github.com/Tamdoma/tamdoma-framework.git";
export const CANONICAL_HTTPS_BARE = "https://github.com/Tamdoma/tamdoma-framework";
export const PUSH_BLOCK = "no_push://tamdomasource";
export const DUMMY_ORIGIN = "https://example.com/consumer.git";

const FIXTURE_EMAIL = "fixtures@example.com";
const FIXTURE_NAME = "Fixture Runner";
const SPAWN_TIMEOUT_MS = 120000;

export type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };

type ExecFailure = Error & { status?: number | null; stdout?: string | null; stderr?: string | null };

export const gitTry = (cwd: string, args: readonly string[], env?: NodeJS.ProcessEnv): GitTryResult => {
  try {
    const stdout = execFileSync("git", args as string[], { cwd, encoding: "utf8", env: env === undefined ? process.env : env, stdio: ["ignore", "pipe", "pipe"] });
    return { ok: true, stdout, stderr: "", status: 0 };
  } catch (error) {
    const failure = error as ExecFailure;
    return {
      ok: false,
      stdout: failure.stdout === undefined || failure.stdout === null ? "" : String(failure.stdout),
      stderr: failure.stderr === undefined || failure.stderr === null ? "" : String(failure.stderr),
      status: failure.status === undefined ? null : failure.status,
    };
  }
};

export const git = (cwd: string, args: readonly string[], env?: NodeJS.ProcessEnv): string => {
  const result = gitTry(cwd, args, env);
  if (!result.ok) {
    throw new Error("git " + args.join(" ") + " failed (status " + String(result.status) + "): " + result.stderr.slice(0, 2000));
  }
  return result.stdout.trim();
};

export type RunResult = { exitCode: number; stdout: string; stderr: string; json: unknown };

export const runRunner = (cwd: string, args: readonly string[], opts?: { env?: Record<string, string> }): RunResult => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  if (opts !== undefined && opts.env !== undefined) {
    for (const key of Object.keys(opts.env)) { env[key] = opts.env[key]; }
  }
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  const result = spawnSync("bun", [RUNNER_PATH].concat(args as string[]), { cwd, env, encoding: "utf8", timeout: SPAWN_TIMEOUT_MS });
  if (result.error !== undefined) {
    throw new Error("runRunner spawn failed: " + result.error.message);
  }
  const stdout = result.stdout === null || result.stdout === undefined ? "" : String(result.stdout);
  const stderr = result.stderr === null || result.stderr === undefined ? "" : String(result.stderr);
  let json: unknown = null;
  try {
    json = JSON.parse(stdout.trim()) as unknown;
  } catch {
    json = null;
  }
  return { exitCode: result.status === null ? 1 : result.status, stdout, stderr, json };
};

export const writeFile = (root: string, rel: string, content: string): void => {
  const target = path.join(root, rel);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
};

export const writeScript = (root: string, rel: string, content: string): void => {
  writeFile(root, rel, content);
  chmodSync(path.join(root, rel), 0o755);
};

export const commitAll = (cwd: string, message: string): string => {
  git(cwd, ["add", "-A"]);
  git(cwd, ["commit", "-m", message]);
  return git(cwd, ["rev-parse", "HEAD"]);
};

export const bunInstall = (cwd: string): void => {
  try {
    execFileSync("bun", ["install"], { cwd, encoding: "utf8", timeout: SPAWN_TIMEOUT_MS, stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    const failure = error as ExecFailure;
    const detail = failure.stderr === undefined || failure.stderr === null ? failure.message : String(failure.stderr);
    throw new Error("bun install failed in " + cwd + ": " + detail.slice(0, 2000));
  }
};

// --- Fixture content builders ---

export const schemaYaml = (version: string, note: string): string => [
  "version: " + JSON.stringify(version),
  "title: Fixture",
  "type: object",
  "properties:",
  "  field:",
  "    type: string",
  "    description: " + JSON.stringify(note),
  "",
].join(NL);

export const skillMd = (name: string): string => {
  const lines: string[] = [
    "---",
    "name: " + name,
    "version: \"1.0.0\"",
    "description: Fixture skill for update testing with a stable body so rename detection stays deterministic.",
    "argument-kind: positional",
    "lane: script",
    "---",
    "",
    "# " + name,
    "",
  ];
  for (let i = 1; i <= 12; i++) {
    lines.push("Stable fixture line " + String(i) + " for rename similarity.");
  }
  lines.push("");
  return lines.join(NL);
};

export const blueprintMd = (phases: ReadonlyArray<{ name: string; skill: string }>): string => {
  const lines: string[] = ["---", "name: test-bp", "phases:"];
  for (const phase of phases) {
    lines.push("  - name: " + phase.name);
    lines.push("    skill: " + phase.skill);
  }
  lines.push("---", "", "# Test blueprint", "");
  return lines.join(NL);
};

export const stateMd = (frontmatter: string, body: string): string => "---" + NL + frontmatter + NL + "---" + NL + body;

export const dormantFm = (overrides: Record<string, string> = {}): string => {
  const base: Record<string, string> = {
    mode: "blueprint",
    workspace: "website",
    blueprint: "test-bp",
    workflow_state: "ready",
    phase: "discovery",
    current_phase_index: "0",
    active_agent: "null",
    blocked: "false",
  };
  const merged: Record<string, string> = { ...base, ...overrides };
  return Object.keys(merged).map((key) => key + ": " + (merged[key] as string)).join(NL);
};

// --- Pair setup ---

export type WorkspaceFixture = { name: string; content: string };

export type PairOptions = {
  frameworkBase?: Record<string, string>;
  frameworkUpdate?: Record<string, string | null>;
  consumerIssues?: "tracked" | "untracked" | "none";
  consumerWorkspaces?: WorkspaceFixture[];
  consumerExtraFiles?: Record<string, string>;
  ignoredPaths?: string[];
  consumerOrigin?: string | null;
  tamdomasourceUrl?: "ssh" | "https";
  publishRelease?: boolean;
  unrelated?: boolean;
};

export type Pair = {
  tmpRoot: string;
  frameworkDir: string;
  consumerDir: string;
  oldSha: string;
  newSha: string;
  releaseSha: string | null;
  pre: string;
};

const LIVE_COPY_DIRS: readonly string[] = [
  ".claude/skills/admin-factory-update",
  ".claude/hooks/infrastructure",
  ".claude/hooks/types",
  ".claude/skills/_shared/libraries/repo-paths",
];

const LIVE_COPY_FILES: readonly string[] = [
  ".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts",
  ".claude/skills/admin-schema-sync/SKILL.md",
  ".claude/skills/admin-apply-framework-update/SKILL.md",
  ".claude/workflow/orchestrator.md",
];

const MIN_PACKAGE_JSON = (name: string): string => JSON.stringify({ name, private: true, dependencies: { "js-yaml": "4.1.1", typescript: "5.9.3", ajv: "8.20.0" } }, null, 2) + NL;

const MIN_TSCONFIG = ["{", "  \"compilerOptions\": { \"target\": \"ES2022\", \"strict\": true },", "  \"include\": [\"placeholder\"]", "}", ""].join(NL);

const gitignoreFor = (ignoredPaths: readonly string[]): string => [".spec/", "node_modules/"].concat(ignoredPaths as string[]).join(NL) + NL;

const configRepo = (dir: string): void => {
  git(dir, ["config", "user.email", FIXTURE_EMAIL]);
  git(dir, ["config", "user.name", FIXTURE_NAME]);
  git(dir, ["config", "core.autocrlf", "false"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
};

const copyLiveTree = (frameworkDir: string): void => {
  for (const dir of LIVE_COPY_DIRS) {
    cpSync(path.join(WORKTREE_ROOT, dir), path.join(frameworkDir, dir), { recursive: true });
  }
  for (const file of LIVE_COPY_FILES) {
    const target = path.join(frameworkDir, file);
    mkdirSync(path.dirname(target), { recursive: true });
    cpSync(path.join(WORKTREE_ROOT, file), target);
  }
};

const applyOverlay = (dir: string, overlay: Record<string, string | null>): void => {
  for (const rel of Object.keys(overlay)) {
    const content = overlay[rel] as string | null;
    const target = path.join(dir, rel);
    if (content === null) {
      rmSync(target, { recursive: true, force: true });
    } else {
      writeFile(dir, rel, content);
    }
  }
};

const hasChanges = (dir: string): boolean => gitTry(dir, ["status", "--porcelain"]).stdout.trim().length > 0;

const configureFrameworkRemote = (consumerDir: string, frameworkDir: string, url: "ssh" | "https"): void => {
  git(consumerDir, ["remote", "add", "tamdomasource", url === "ssh" ? CANONICAL_SSH : CANONICAL_HTTPS]);
  git(consumerDir, ["config", "url." + CANONICAL_SSH + ".insteadOf", CANONICAL_HTTPS]);
  git(consumerDir, ["config", "--add", "url." + CANONICAL_SSH + ".insteadOf", CANONICAL_HTTPS_BARE]);
  const wrapper = path.join(consumerDir, ".git", "ssh-framework.sh");
  writeFileSync(wrapper, "#!/bin/sh" + NL + "exec git-upload-pack \"" + frameworkDir + "\"" + NL);
  chmodSync(wrapper, 0o755);
  git(consumerDir, ["config", "core.sshCommand", wrapper]);
};

const buildFramework = (frameworkDir: string, opts: PairOptions): { oldSha: string; newSha: string; releaseSha: string | null } => {
  mkdirSync(frameworkDir, { recursive: true });
  git(frameworkDir, ["init", "-b", "main"]);
  configRepo(frameworkDir);
  copyLiveTree(frameworkDir);
  writeFile(frameworkDir, "package.json", MIN_PACKAGE_JSON("fixture-framework"));
  writeFile(frameworkDir, "tsconfig.hooks.json", MIN_TSCONFIG);
  writeFile(frameworkDir, "tsconfig.skills.json", MIN_TSCONFIG);
  writeFile(frameworkDir, "tsconfig.tests.json", MIN_TSCONFIG);
  writeFile(frameworkDir, ".gitignore", gitignoreFor(opts.ignoredPaths === undefined ? [] : opts.ignoredPaths));
  writeFile(frameworkDir, "issues/framework-note.md", "# Framework note" + NL + NL + "Stripped from the release tree." + NL);
  applyOverlay(frameworkDir, opts.frameworkBase === undefined ? {} : opts.frameworkBase);
  git(frameworkDir, ["add", "-f", "-A"]);
  git(frameworkDir, ["commit", "-m", "framework old"]);
  const oldSha = git(frameworkDir, ["rev-parse", "HEAD"]);
  const update = opts.frameworkUpdate === undefined ? {} : opts.frameworkUpdate;
  let newSha = oldSha;
  if (Object.keys(update).length > 0) {
    applyOverlay(frameworkDir, update);
    git(frameworkDir, ["add", "-f", "-A"]);
    if (hasChanges(frameworkDir)) {
      git(frameworkDir, ["commit", "-m", "framework new"]);
      newSha = git(frameworkDir, ["rev-parse", "HEAD"]);
    } else {
      git(frameworkDir, ["reset", "--hard", "HEAD"]);
    }
  }
  const releaseSha = opts.publishRelease === false ? null : publishRelease(frameworkDir);
  return { oldSha, newSha, releaseSha };
};

const buildConsumerFromClone = (frameworkDir: string, consumerDir: string, oldSha: string, opts: PairOptions): string => {
  mkdirSync(path.dirname(consumerDir), { recursive: true });
  git(path.dirname(consumerDir), ["clone", "-q", frameworkDir, consumerDir]);
  configRepo(consumerDir);
  git(consumerDir, ["reset", "--hard", "-q", oldSha]);
  git(consumerDir, ["remote", "remove", "origin"]);
  configureFrameworkRemote(consumerDir, frameworkDir, opts.tamdomasourceUrl === undefined ? "ssh" : opts.tamdomasourceUrl);
  if (opts.consumerOrigin !== null) {
    git(consumerDir, ["remote", "add", "origin", opts.consumerOrigin === undefined ? DUMMY_ORIGIN : opts.consumerOrigin]);
  }
  git(consumerDir, ["fetch", "-q", "tamdomasource"]);
  const manifest = JSON.parse(readFileSync(path.join(consumerDir, "package.json"), "utf8")) as Record<string, unknown>;
  manifest["name"] = "fixture-consumer";
  writeFile(consumerDir, "package.json", JSON.stringify(manifest, null, 2) + NL);
  applyOverlay(consumerDir, opts.consumerExtraFiles === undefined ? {} : opts.consumerExtraFiles);
  const issues = opts.consumerIssues === undefined ? "tracked" : opts.consumerIssues;
  if (issues === "tracked") {
    writeFile(consumerDir, "issues/consumer-note.md", "# Consumer note" + NL + NL + "Consumer-owned." + NL);
  } else {
    git(consumerDir, ["rm", "-rq", "issues"]);
  }
  bunInstall(consumerDir);
  commitAll(consumerDir, "consumer customize");
  if (issues === "untracked") {
    writeFile(consumerDir, "issues/scratch.md", "# Scratch" + NL + NL + "Untracked consumer note." + NL);
  }
  const workspaces = opts.consumerWorkspaces === undefined ? [] : opts.consumerWorkspaces;
  for (const ws of workspaces) {
    writeFile(consumerDir, ".spec/workspaces/" + ws.name + "/orchestrator/state.md", ws.content);
  }
  return git(consumerDir, ["rev-parse", "HEAD"]);
};

const buildUnrelatedConsumer = (frameworkDir: string, consumerDir: string, opts: PairOptions): string => {
  mkdirSync(consumerDir, { recursive: true });
  git(consumerDir, ["init", "-b", "main"]);
  configRepo(consumerDir);
  writeFile(consumerDir, "package.json", MIN_PACKAGE_JSON("fixture-consumer"));
  writeFile(consumerDir, "tsconfig.hooks.json", MIN_TSCONFIG);
  writeFile(consumerDir, "tsconfig.skills.json", MIN_TSCONFIG);
  writeFile(consumerDir, "tsconfig.tests.json", MIN_TSCONFIG);
  writeFile(consumerDir, ".gitignore", gitignoreFor(opts.ignoredPaths === undefined ? [] : opts.ignoredPaths));
  const orchestratorTarget = path.join(consumerDir, ".claude/workflow/orchestrator.md");
  mkdirSync(path.dirname(orchestratorTarget), { recursive: true });
  cpSync(path.join(WORKTREE_ROOT, ".claude/workflow/orchestrator.md"), orchestratorTarget);
  configureFrameworkRemote(consumerDir, frameworkDir, opts.tamdomasourceUrl === undefined ? "ssh" : opts.tamdomasourceUrl);
  if (opts.consumerOrigin !== null) {
    git(consumerDir, ["remote", "add", "origin", opts.consumerOrigin === undefined ? DUMMY_ORIGIN : opts.consumerOrigin]);
  }
  git(consumerDir, ["fetch", "-q", "tamdomasource"]);
  bunInstall(consumerDir);
  commitAll(consumerDir, "unrelated consumer root");
  return git(consumerDir, ["rev-parse", "HEAD"]);
};

export const setupPair = (opts: PairOptions = {}): Pair => {
  const tmpRoot = mkdtempSync(path.join(tmpdir(), "factory-"));
  const frameworkDir = path.join(tmpRoot, "framework");
  const consumerDir = path.join(tmpRoot, "consumer");
  const built = buildFramework(frameworkDir, opts);
  const pre = opts.unrelated === true
    ? buildUnrelatedConsumer(frameworkDir, consumerDir, opts)
    : buildConsumerFromClone(frameworkDir, consumerDir, built.oldSha, opts);
  return { tmpRoot, frameworkDir, consumerDir, oldSha: built.oldSha, newSha: built.newSha, releaseSha: built.releaseSha, pre };
};

export const cleanupPair = (pair: Pair): void => {
  rmSync(pair.tmpRoot, { recursive: true, force: true });
};

export type HaltView = { key: string; evidence: Record<string, unknown>; recovery: string; kind: string; stage: string };

export const haltOf = (result: RunResult): HaltView => {
  const json = result.json as { stage?: string; outcome?: string; halt?: { key?: string; evidence?: Record<string, unknown>; recovery?: string; kind?: string } } | null;
  if (json === null || json.halt === undefined) {
    throw new Error("expected halt JSON, got exit=" + String(result.exitCode) + " stdout=" + result.stdout.slice(0, 500));
  }
  const halt = json.halt;
  return {
    key: halt.key === undefined ? "" : halt.key,
    evidence: halt.evidence === undefined ? {} : halt.evidence,
    recovery: halt.recovery === undefined ? "" : halt.recovery,
    kind: halt.kind === undefined ? "" : halt.kind,
    stage: json.stage === undefined ? "" : json.stage,
  };
};

export const reportOf = (result: RunResult): Record<string, unknown> => {
  const json = result.json as { report?: Record<string, unknown> } | null;
  if (json === null || json.report === undefined) {
    throw new Error("expected report JSON, got exit=" + String(result.exitCode) + " stdout=" + result.stdout.slice(0, 500));
  }
  return json.report;
};

export const outcomeOf = (result: RunResult): string => {
  const json = result.json as { outcome?: string } | null;
  if (json === null || json.outcome === undefined) {
    throw new Error("expected outcome JSON, got exit=" + String(result.exitCode) + " stdout=" + result.stdout.slice(0, 500));
  }
  return json.outcome;
};

export type TreeSnapshot = Record<string, string>;

export const snapshotTree = (root: string): TreeSnapshot => {
  const out: TreeSnapshot = {};
  const walk = (dir: string, prefix: string): void => {
    let entries: string[] = [];
    try {
      if (!existsSync(dir)) return;
      if (!statSync(dir).isDirectory()) return;
      entries = readdirSync(dir).sort();
    } catch { return; }
    for (const name of entries) {
      const abs = path.join(dir, name);
      const rel = prefix.length === 0 ? name : prefix + "/" + name;
      let stat = null;
      try { stat = statSync(abs); } catch { continue; }
      if (stat.isDirectory()) { walk(abs, rel); }
      else if (stat.isFile()) { out[rel] = readFileSync(abs).toString("base64"); }
    }
  };
  walk(root, "");
  return out;
};

export const diffTrees = (before: TreeSnapshot, after: TreeSnapshot): string[] => {
  const diffs: string[] = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)].sort());
  for (const key of keys) {
    const a = before[key];
    const b = after[key];
    if (a === undefined) diffs.push("added:" + key);
    else if (b === undefined) diffs.push("removed:" + key);
    else if (a !== b) diffs.push("changed:" + key);
  }
  return diffs;
};

export const mergeHeadOf = (consumerDir: string): string | null => {
  const probe = gitTry(consumerDir, ["rev-parse", "--verify", "MERGE_HEAD"]);
  return probe.ok ? probe.stdout.trim().toLowerCase() : null;
};

if (!existsSync(RUNNER_PATH)) {
  throw new Error("runner not found at " + RUNNER_PATH);
}
