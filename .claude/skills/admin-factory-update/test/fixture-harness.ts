#!/usr/bin/env bun
// Synthetic-repo fixture harness for the snapshot updater.
// Every git mutation happens in os.tmpdir() repos; never the live worktree.
// The consumer clones the local framework dir at the installed revision;
// tamdomasource carries the canonical URL while a per-consumer insteadOf
// redirect sends the fetch to the local framework dir (no network).

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { publishRelease } from "./release-publisher";
import { RELEASE_DROPS, buildReleaseCommit, rewriteCommitParents } from "../scripts/release-build";
import { RESERVED_PATHS } from "../scripts/run-factory-update";
import { GITIGNORE_MARKERS, SHARED_ROOT_PATHS } from "../scripts/root-files";
import { fileURLToPath } from "node:url";

export { publishRelease };
export { RESERVED_PATHS };

const NL = String.fromCharCode(10);
const NUL = String.fromCharCode(0);

export const RUNNER_PATH = fileURLToPath(new URL("../scripts/run-factory-update.ts", import.meta.url));
export const GENESIS_RUNNER_PATH = fileURLToPath(new URL("./run-with-genesis.ts", import.meta.url));
export const WORKTREE_ROOT = path.normalize(fileURLToPath(new URL("../../../..", import.meta.url)));

export const CANONICAL_URL = "https://github.com/Tamdoma/tamdoma-framework.git";
export const PUSH_BLOCK = "no_push://tamdomasource";
export const DUMMY_ORIGIN = "https://example.com/consumer.git";
export const MARKER = ".claude/installed-release";
export const SEED_LINE = "Run /seed-issue with the diff, then rerun with --overwrite";
export const ACCEPT_ENV = "FRAMEWORK_UPDATE_ACCEPT";
// The exact guidance the exit-2 stop prints when local edits are listed,
// mirrored across the test boundary the same way SEED_LINE is.
export const acceptGuidance = (installed: string, incoming: string): string =>
  "The release may already cover some of these edits: for each path the release covers, compare the local diff against the release's change (installed " + installed + ", incoming " + incoming + "), write entries of the form {\"path\": \"<path>\", \"reason\": \"<why the release covers it>\"} as a JSON list in a file outside this repository, and rerun with FRAMEWORK_UPDATE_ACCEPT=<file>. " + SEED_LINE;
// Shared owned-name refusal (design 1a): the reason names the key, the
// release's ownership of the name at the repo root, and the routes out,
// which differ between a dep. key and a scripts. key.
export const OWNED_NAME = "name the release owns at the repo root";
export const DEP_ROUTES = "move the site's own dependencies into the site folder's own package.json, or set the root value to the release value";
export const SCRIPT_ROUTES = "rename the consumer script, or set the release value";

const FIXTURE_EMAIL = "fixtures@example.com";
const FIXTURE_NAME = "Fixture Runner";
export const SPAWN_TIMEOUT_MS = 120000;

export type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };

type ExecFailure = Error & { status?: number | null; stdout?: string | null; stderr?: string | null };

const GIT_MAX_BUFFER: number = 64 * 1024 * 1024;

export const gitTry = (cwd: string, args: readonly string[], env?: NodeJS.ProcessEnv): GitTryResult => {
  try {
    const stdout = execFileSync("git", args as string[], { cwd, encoding: "utf8", maxBuffer: GIT_MAX_BUFFER, env: env === undefined ? process.env : env, stdio: ["ignore", "pipe", "pipe"] });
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

export type RunResult = { exitCode: number; stdout: string; stderr: string };

export const spawnRunner = (script: string, cwd: string, args: readonly string[], opts?: { env?: Record<string, string>; input?: string }): RunResult => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  if (opts !== undefined && opts.env !== undefined) {
    for (const key of Object.keys(opts.env)) { env[key] = opts.env[key]; }
  }
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  const result = spawnSync("bun", [script].concat(args as string[]), { cwd, env, encoding: "utf8", timeout: SPAWN_TIMEOUT_MS, input: opts === undefined ? undefined : opts.input });
  if (result.error !== undefined) {
    throw new Error("runner spawn failed for " + script + ": " + result.error.message);
  }
  const run: RunResult = {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout === null || result.stdout === undefined ? "" : String(result.stdout),
    stderr: result.stderr === null || result.stderr === undefined ? "" : String(result.stderr),
  };
  // Stream contract: a non-zero runner exit writes stderr alone; stdout
  // bytes mean a regression wrote failure text to the wrong stream.
  if (run.exitCode !== 0 && run.stdout !== "") {
    throw new Error("runner " + script + " wrote stdout on non-zero exit (" + String(run.exitCode) + "): " + run.stdout.slice(0, 500));
  }
  return run;
};

export const runRunner = (cwd: string, args: readonly string[], opts?: { env?: Record<string, string>; input?: string }): RunResult => {
  return spawnRunner(RUNNER_PATH, cwd, args, opts);
};

export const runRunnerWithGenesis = (cwd: string, args: readonly string[], genesis: string, opts?: { env?: Record<string, string>; input?: string }): RunResult => {
  return spawnRunner(GENESIS_RUNNER_PATH, cwd, ["--genesis", genesis].concat(args as string[]), opts);
};

export const writeFile = (root: string, rel: string, content: string): void => {
  const target = path.join(root, rel);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
};

export const commitAll = (cwd: string, message: string): string => {
  git(cwd, ["add", "-A"]);
  git(cwd, ["commit", "-m", message]);
  return git(cwd, ["rev-parse", "HEAD"]);
};

const configRepo = (dir: string): void => {
  git(dir, ["config", "user.email", FIXTURE_EMAIL]);
  git(dir, ["config", "user.name", FIXTURE_NAME]);
  git(dir, ["config", "core.autocrlf", "false"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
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

// --- Inventory: sha256 plus mode and symlink target, tracked plus
// untracked plus ignored enumerated separately with -z. node_modules
// is install output, never consumer state, and is always skipped. ---

export type Inventory = Record<string, string>;

const SKIP_TOPS: ReadonlySet<string> = new Set(["node_modules", ".git"]);

export const topOf = (rel: string): string => {
  const slash = rel.indexOf("/");
  return slash === -1 ? rel : rel.slice(0, slash);
};

const sha256File = (full: string): string => createHash("sha256").update(readFileSync(full)).digest("hex");

export const snapshotInventory = (dir: string): Inventory => {
  const out: Inventory = {};
  const tracked = gitTry(dir, ["ls-files", "-s", "-z"]);
  if (!tracked.ok) {
    throw new Error("ls-files -s failed: " + tracked.stderr.slice(0, 1000));
  }
  for (const entry of tracked.stdout.split(NUL)) {
    if (entry.length === 0) continue;
    const tab = entry.indexOf("\t");
    if (tab === -1) continue;
    const meta = entry.slice(0, tab).split(" ");
    const rel = entry.slice(tab + 1);
    if (SKIP_TOPS.has(topOf(rel))) continue;
    let value = "t:" + meta[1] + ":" + meta[0];
    if (meta[0] === "120000") {
      value += ":" + readlinkSync(path.join(dir, rel));
    }
    out[rel] = value;
  }
  const others: Array<{ prefix: string; args: string[] }> = [
    { prefix: "u", args: ["ls-files", "--others", "--exclude-standard", "-z"] },
    { prefix: "i", args: ["ls-files", "--others", "--ignored", "--exclude-standard", "-z"] },
  ];
  for (const kind of others) {
    const res = gitTry(dir, kind.args);
    if (!res.ok) {
      throw new Error("git " + kind.args.join(" ") + " failed: " + res.stderr.slice(0, 1000));
    }
    for (const rel of res.stdout.split(NUL)) {
      if (rel.length === 0) continue;
      if (SKIP_TOPS.has(topOf(rel))) continue;
      const full = path.join(dir, rel);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) {
        out[rel] = kind.prefix + ":link:" + readlinkSync(full);
      } else if (stat.isFile()) {
        out[rel] = kind.prefix + ":" + sha256File(full) + ":" + (stat.mode & 0o777).toString(8);
      }
    }
  }
  return out;
};

export const diffInventory = (before: Inventory, after: Inventory): string[] => {
  const diffs: string[] = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)].sort());
  for (const key of keys) {
    const a = before[key] as string | undefined;
    const b = after[key] as string | undefined;
    if (a === undefined) diffs.push("added:" + key);
    else if (b === undefined) diffs.push("removed:" + key);
    else if (a !== b) diffs.push("changed:" + key);
  }
  return diffs;
};

// Owned set per plan D1 at file granularity: (installed union incoming)
// intersect (HEAD union incoming), minus protected paths (the marker, top
// .spec, top issues). A path in neither HEAD nor incoming never enters a
// git pathspec.
export const ownedFiles = (dir: string, installed: string, incoming: string): string[] => {
  const installedList = git(dir, ["ls-tree", "-r", "--name-only", installed]).split(NL).filter((s) => s.length > 0);
  const incomingList = git(dir, ["ls-tree", "-r", "--name-only", incoming]).split(NL).filter((s) => s.length > 0);
  const headList = git(dir, ["ls-tree", "-r", "--name-only", "HEAD"]).split(NL).filter((s) => s.length > 0);
  const incomingSet = new Set(incomingList);
  const headSet = new Set(headList);
  const shared = new Set(SHARED_ROOT_PATHS);
  const union = new Set([...installedList, ...incomingList]);
  return [...union].filter((rel) => (headSet.has(rel) || incomingSet.has(rel)) && rel !== MARKER && topOf(rel) !== ".spec" && topOf(rel) !== "issues" && !shared.has(rel)).sort();
};

export const assertOutsideOwnedUnchanged = (before: Inventory, after: Inventory, owned: readonly string[]): void => {
  const ownedSet = new Set(owned);
  const diffs = diffInventory(before, after).filter((d) => {
    const rel = d.slice(d.indexOf(":") + 1);
    // The marker sits outside the owned set but is updater-managed; it is
    // asserted separately by assertMarker.
    return rel !== MARKER && !ownedSet.has(rel);
  });
  if (diffs.length > 0) {
    throw new Error("state outside owned set changed (" + String(diffs.length) + "): " + diffs.slice(0, 20).join(", "));
  }
};

export const assertOwnedMatchesRelease = (consumerDir: string, releaseSha: string, owned: readonly string[]): void => {
  // Whole-tree name diff with no owned path on argv: a glob-magic owned
  // path can never become a pathspec, and filtering here keeps exact path
  // semantics. The marker stays excluded exactly as before.
  const diff = gitTry(consumerDir, ["diff", "--name-only", "-z", releaseSha, "HEAD"]);
  if (!diff.ok) {
    throw new Error("release diff failed: " + diff.stderr.slice(0, 1000));
  }
  const ownedSet = new Set(owned);
  const offenders = diff.stdout.split(NUL).filter((s) => s.length > 0 && s !== MARKER && ownedSet.has(s));
  if (offenders.length > 0) {
    throw new Error("owned set differs from release: " + offenders.join(NL).slice(0, 1000));
  }
  // Status without a pathspec, filtered by exact path: retired files no
  // longer exist in the worktree, so naming them as a pathspec would error.
  const dirty = gitTry(consumerDir, ["status", "--porcelain=v1", "-z", "--untracked-files=no"]);
  if (!dirty.ok) {
    throw new Error("status check failed: " + dirty.stderr.slice(0, 1000));
  }
  const dirtyOwned = dirty.stdout.split(NUL).filter((s) => s.length > 0).map((s) => s.slice(3)).filter((p) => ownedSet.has(p));
  if (dirtyOwned.length > 0) {
    throw new Error("owned worktree not clean after run: " + dirtyOwned.slice(0, 10).join(", "));
  }
};

export const assertTreeUnchanged = (dir: string, before: Inventory, beforeHead: string): void => {
  const afterHead = git(dir, ["rev-parse", "HEAD"]);
  if (afterHead !== beforeHead) {
    throw new Error("HEAD moved: " + beforeHead + " -> " + afterHead);
  }
  const diffs = diffInventory(before, snapshotInventory(dir));
  if (diffs.length > 0) {
    throw new Error("tree changed (" + String(diffs.length) + "): " + diffs.slice(0, 20).join(", "));
  }
};

export const assertCommitDelta = (dir: string, beforeHead: string, delta: number): void => {
  const count = Number(git(dir, ["rev-list", "--count", beforeHead + "..HEAD"]));
  if (count !== delta) {
    throw new Error("expected " + String(delta) + " new commits, got " + String(count));
  }
};

export const assertMarker = (dir: string, sha: string): void => {
  const raw = readFileSync(path.join(dir, MARKER), "utf8");
  if (raw !== sha + NL) {
    throw new Error("marker is " + JSON.stringify(raw) + ", expected " + sha);
  }
};

export const mergeHeadOf = (consumerDir: string): string | null => {
  const probe = gitTry(consumerDir, ["rev-parse", "--verify", "MERGE_HEAD"]);
  return probe.ok ? probe.stdout.trim().toLowerCase() : null;
};

// --- Synthetic pair ---

export type WorkspaceFixture = { name: string; content: string };

export type PairOptions = {
  frameworkBase?: Record<string, string | null>;
  frameworkUpdate?: Record<string, string | null>;
  consumerExtraFiles?: Record<string, string | null>;
  consumerIssues?: "tracked" | "untracked" | "none";
  consumerWorkspaces?: WorkspaceFixture[];
  ignoredPaths?: string[];
  consumerOrigin?: string | null;
  marker?: "old" | "release" | "none" | string;
  publishRelease?: boolean;
  oldReleaseDrops?: readonly string[];
};

export type Pair = {
  tmpRoot: string;
  frameworkDir: string;
  consumerDir: string;
  oldSha: string;
  oldReleaseSha: string;
  newSha: string;
  releaseSha: string | null;
  pre: string;
};

// D10 framework defaults: package.json carries the runtime fields the
// merge policy requires, and .gitignore ships inside marker lines.
const EMPTY_PACKAGE_JSON = (name: string): string => JSON.stringify({ name, private: true, type: "commonjs", engines: { bun: ">=1.3.4" } }, null, 2) + NL;

const gitignoreFor = (ignoredPaths: readonly string[]): string => GITIGNORE_MARKERS.begin + NL + [".spec/", "node_modules/"].concat(ignoredPaths as string[]).join(NL) + NL + GITIGNORE_MARKERS.end + NL;

const buildFramework = (frameworkDir: string, opts: PairOptions): { oldSha: string; oldReleaseSha: string; newSha: string; releaseSha: string | null } => {
  mkdirSync(frameworkDir, { recursive: true });
  git(frameworkDir, ["init", "-b", "main"]);
  configRepo(frameworkDir);
  writeFile(frameworkDir, "package.json", EMPTY_PACKAGE_JSON("fixture-framework"));
  writeFile(frameworkDir, ".gitignore", gitignoreFor(opts.ignoredPaths === undefined ? [] : opts.ignoredPaths));
  writeFile(frameworkDir, ".claude/keep.md", "# Framework" + NL + NL + "Owned framework file." + NL);
  writeFile(frameworkDir, "docs/keep.md", "# Docs" + NL + NL + "Owned docs file." + NL);
  writeFile(frameworkDir, "issues/framework-note.md", "# Framework note" + NL + NL + "Stripped from the release tree." + NL);
  applyOverlay(frameworkDir, opts.frameworkBase === undefined ? {} : opts.frameworkBase);
  git(frameworkDir, ["add", "-f", "-A"]);
  git(frameworkDir, ["commit", "-m", "framework old"]);
  const oldSha = git(frameworkDir, ["rev-parse", "HEAD"]);
  const oldReleaseSha = publishRelease(frameworkDir, { drops: opts.oldReleaseDrops });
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
  return { oldSha, oldReleaseSha, newSha, releaseSha };
};

const buildConsumer = (frameworkDir: string, consumerDir: string, oldSha: string, oldReleaseSha: string, releaseSha: string | null, opts: PairOptions): string => {
  mkdirSync(path.dirname(consumerDir), { recursive: true });
  git(path.dirname(consumerDir), ["clone", "-q", frameworkDir, consumerDir]);
  configRepo(consumerDir);
  git(consumerDir, ["reset", "--hard", "-q", oldSha]);
  git(consumerDir, ["remote", "remove", "origin"]);
  git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
  git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
  if (opts.consumerOrigin !== null) {
    git(consumerDir, ["remote", "add", "origin", opts.consumerOrigin === undefined ? DUMMY_ORIGIN : opts.consumerOrigin]);
  }
  git(consumerDir, ["fetch", "-q", "tamdomasource"]);
  const markerOpt = opts.marker === undefined ? "old" : opts.marker;
  if (markerOpt !== "none") {
    const sha = markerOpt === "old" ? oldReleaseSha : markerOpt === "release" ? (releaseSha as string) : markerOpt;
    writeFile(consumerDir, MARKER, sha + NL);
  }
  applyOverlay(consumerDir, opts.consumerExtraFiles === undefined ? {} : opts.consumerExtraFiles);
  const issues = opts.consumerIssues === undefined ? "tracked" : opts.consumerIssues;
  if (issues === "tracked") {
    writeFile(consumerDir, "issues/consumer-note.md", "# Consumer note" + NL + NL + "Consumer-owned." + NL);
  } else {
    git(consumerDir, ["rm", "-rq", "issues"]);
  }
  git(consumerDir, ["add", "-A"]);
  if (hasChanges(consumerDir)) {
    git(consumerDir, ["commit", "-m", "consumer customize"]);
  }
  if (issues === "untracked") {
    writeFile(consumerDir, "issues/scratch.md", "# Scratch" + NL + NL + "Untracked consumer note." + NL);
  }
  const workspaces = opts.consumerWorkspaces === undefined ? [] : opts.consumerWorkspaces;
  for (const ws of workspaces) {
    writeFile(consumerDir, ".spec/workspaces/" + ws.name + "/orchestrator/state.md", ws.content);
  }
  if (existsSync(path.join(consumerDir, "node_modules"))) {
    throw new Error("scratch consumer must not contain node_modules");
  }
  return git(consumerDir, ["rev-parse", "HEAD"]);
};

export const setupPair = (opts: PairOptions = {}): Pair => {
  const tmpRoot = mkdtempSync(path.join(tmpdir(), "factory-"));
  const frameworkDir = path.join(tmpRoot, "framework");
  const consumerDir = path.join(tmpRoot, "consumer");
  const built = buildFramework(frameworkDir, opts);
  const pre = buildConsumer(frameworkDir, consumerDir, built.oldSha, built.oldReleaseSha, built.releaseSha, opts);
  return { tmpRoot, frameworkDir, consumerDir, oldSha: built.oldSha, oldReleaseSha: built.oldReleaseSha, newSha: built.newSha, releaseSha: built.releaseSha, pre };
};

export const cleanupPair = (pair: Pair): void => {
  rmSync(pair.tmpRoot, { recursive: true, force: true });
};

if (!existsSync(RUNNER_PATH)) {
  throw new Error("runner not found at " + RUNNER_PATH);
}
if (!existsSync(GENESIS_RUNNER_PATH)) {
  throw new Error("genesis runner not found at " + GENESIS_RUNNER_PATH);
}

// --- Live-tree fixtures (D1, D2): --shared clones of this worktree copy no
// objects, and the fixture release drops the updater's reserved record on
// top of RELEASE_DROPS so a consumer-shaped clone publishes cleanly. ---

export class FixtureSkip extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FixtureSkip";
  }
}

export const cloneShared = (src: string, dest: string): void => {
  mkdirSync(path.dirname(dest), { recursive: true });
  git(path.dirname(dest), ["clone", "-q", "--shared", "--no-checkout", src, dest]);
};

export const cloneSharedFramework = (frameworkDir: string, checkout: string): void => {
  cloneShared(WORKTREE_ROOT, frameworkDir);
  configRepo(frameworkDir);
  git(frameworkDir, ["checkout", "-qB", "main", checkout]);
};

export const publishFixtureRelease = (dir: string): string => {
  return publishRelease(dir, { drops: [...RELEASE_DROPS, ...RESERVED_PATHS] });
};

// Pre-rewrite world builder (release-only-history): the leaf builder
// writes release-only parents, so fixtures replaying the old chain — the
// consumer transitions the leaf retires — hand-craft the old shape the
// builder used to write: same tree and message as buildReleaseCommit, but
// the parents are [previous release, main commit].
export const publishOldStyleFixtureRelease = (dir: string): string => {
  const head: string = git(dir, ["rev-parse", "HEAD"]);
  const drops: readonly string[] = [...RELEASE_DROPS, ...RESERVED_PATHS];
  const built: string = buildReleaseCommit({ repoDir: dir, ref: "HEAD", previousRef: "refs/heads/release", drops });
  const prevProbe: GitTryResult = gitTry(dir, ["rev-parse", "-q", "--verify", "refs/heads/release"]);
  const prev: string | null = prevProbe.ok ? prevProbe.stdout.trim() : null;
  if (prev !== null && built === prev) {
    return built;
  }
  const parents: string[] = prev === null ? [head] : [prev, head];
  const crafted: string = rewriteCommitParents(dir, built, parents);
  git(dir, ["update-ref", "refs/heads/release", crafted]);
  return crafted;
};

export const requirePinned = (dir: string, commits: readonly string[]): void => {
  for (const sha of commits) {
    const probe: GitTryResult = gitTry(dir, ["cat-file", "-e", sha + "^{commit}"]);
    if (!probe.ok) {
      throw new FixtureSkip("pinned commit absent: " + sha);
    }
  }
};
