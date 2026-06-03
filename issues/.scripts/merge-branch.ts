// Usage: bun issues/.scripts/merge-branch.ts <name>
// Merge worktree-<name> into the current branch (normally main).
// Detect merge type: fast-forward, merge-commit, or conflict.
// Output: JSON { type: "fast-forward" | "merge-commit" | "conflict", commits: number }
// Exit codes: 0=success (ff or merge-commit), 1=conflict, 2=error
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync } from "child_process";
import { spawnSync } from "child_process";
import { branchForSlug, readConfig } from "./lifecycle.ts";

interface MergeResult {
  type: "fast-forward" | "merge-commit" | "conflict";
  commits: number;
}

class MergeError extends Error {}
class MergeConflictError extends Error {
  constructor(public readonly result: MergeResult) {
    super("Merge conflict");
  }
}

const name = process.argv[2];

function execGit(root: string, args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
}

function isAncestor(root: string, ancestor: string, descendant: string): boolean {
  const result = spawnSync("git", ["-C", root, "merge-base", "--is-ancestor", ancestor, descendant], {
    stdio: ["ignore", "ignore", "ignore"],
  });
  return result.status === 0;
}

function branchExists(root: string, branch: string): boolean {
  const result = spawnSync("git", ["-C", root, "rev-parse", "--verify", branch], {
    stdio: ["ignore", "ignore", "ignore"],
  });
  return result.status === 0;
}

function branchLifecycleDeltas(root: string, branch: string): string[] {
  const base = execGit(root, ["merge-base", "HEAD", branch]);
  const raw = execGit(root, ["diff", "--name-only", base, branch, "--", "issues/open/"]);
  return raw.length === 0 ? [] : raw.split(/\r?\n/);
}

function runMerge(execRoot: string, worktreeName: string): MergeResult {
  const config = readConfig(execRoot);
  const branch = branchForSlug(worktreeName, config);
  if (!branchExists(execRoot, branch)) {
    throw new MergeError(`Branch "${branch}" does not exist.`);
  }

  const lifecycleDeltas = branchLifecycleDeltas(execRoot, branch);
  if (lifecycleDeltas.length > 0) {
    throw new MergeError(`Branch "${branch}" carries unauthorized lifecycle deltas ${JSON.stringify({ paths: lifecycleDeltas, remedy: "author lifecycle state from the primary checkout control root" })}`);
  }

  const commitLog = execGit(execRoot, ["log", `HEAD..${branch}`, "--oneline"]);
  const commits = commitLog ? commitLog.split("\n").length : 0;
  const mergeType = isAncestor(execRoot, branch, "HEAD") || isAncestor(execRoot, "HEAD", branch) ? "fast-forward" : "merge-commit";
  const result = spawnSync("git", ["-C", execRoot, "merge", branch, "--no-edit"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status === 0) {
    return { type: mergeType, commits };
  }

  if (
    result.stderr.includes("CONFLICT") ||
    result.stdout.includes("CONFLICT") ||
    result.stderr.includes("Automatic merge failed")
  ) {
    throw new MergeConflictError({ type: "conflict", commits });
  }

  throw new MergeError(`Merge failed: ${result.stderr || result.stdout}`);
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, "utf8");
}

function createFixtureRepo(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "issues-merge-branch-"));
  writeFixtureFile(root, "issues/config.yaml", [
    "issues_root: issues",
    "scripts_dir: issues/.scripts",
    "worktree_root: issues/worktrees",
    "branch_prefix: worktree-",
    "grounding: none",
    ""
  ].join("\n"));
  writeFixtureFile(root, "issues/open/sample/state.yaml", "slug: sample\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  writeFixtureFile(root, "src/base.txt", "base\n");
  execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  execGit(root, ["config", "user.name", "Fixture"]);
  execGit(root, ["config", "user.email", "fixture@example.com"]);
  execGit(root, ["add", "."]);
  execGit(root, ["commit", "-m", "fixture"]);
  return root;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertThrows(callback: () => void, expectedMessage: string): void {
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}

function runSelfTest(): void {
  const cleanRoot = createFixtureRepo();
  const cleanBaseBranch = execGit(cleanRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGit(cleanRoot, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(cleanRoot, "src/feature.txt", "feature\n");
  execGit(cleanRoot, ["add", "src/feature.txt"]);
  execGit(cleanRoot, ["commit", "-m", "feature"]);
  execGit(cleanRoot, ["checkout", cleanBaseBranch]);
  const cleanResult = runMerge(cleanRoot, "clean");
  assert(cleanResult.type === "fast-forward" && cleanResult.commits === 1, "expected clean branch to merge");

  const blockedRoot = createFixtureRepo();
  const blockedBaseBranch = execGit(blockedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGit(blockedRoot, ["checkout", "-b", "worktree-blocked"]);
  writeFixtureFile(blockedRoot, "issues/open/sample/state.yaml", "slug: sample\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  execGit(blockedRoot, ["add", "issues/open/sample/state.yaml"]);
  execGit(blockedRoot, ["commit", "-m", "state"]);
  execGit(blockedRoot, ["checkout", blockedBaseBranch]);
  assertThrows(() => runMerge(blockedRoot, "blocked"), "unauthorized lifecycle deltas");
  assert(execGit(blockedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]) === blockedBaseBranch, "expected blocked merge to leave current branch unchanged");

  console.log("merge-branch: self-test ok");
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
  process.exit(0);
}

if (!name || process.argv.length !== 3) {
  console.error("Usage: merge-branch.ts <worktree-name>");
  process.exit(2);
}

const execRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
try {
  console.log(JSON.stringify(runMerge(execRoot, name)));
} catch (error) {
  if (error instanceof MergeConflictError) {
    console.log(JSON.stringify(error.result));
    process.exit(1);
  }
  if (!(error instanceof MergeError)) throw error;
  console.error(error.message);
  process.exit(2);
}
