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

function execGitText(root: string, args: string[]): string {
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

interface BranchIssueArtifactDeltas {
  own: string[];
  cross: string[];
}

// Branch issue artifacts may carry only this worktree's own issue root.
function branchIssueArtifactDeltas(root: string, branch: string, worktreeName: string): BranchIssueArtifactDeltas {
  const base = execGitText(root, ["merge-base", "HEAD", branch]);
  const raw = execGitText(root, ["diff", "--name-only", base, branch, "--", "issues/open/"]);
  const paths = raw.length === 0 ? [] : raw.split(/\r?\n/);
  const ownPrefix = `issues/open/${worktreeName}/`;
  return {
    own: paths.filter((repoPath) => repoPath.startsWith(ownPrefix)),
    cross: paths.filter((repoPath) => !repoPath.startsWith(ownPrefix))
  };
}

function mergeFailedWithConflict(result: ReturnType<typeof spawnSync>): boolean {
  return (
    result.stderr.includes("CONFLICT") ||
    result.stdout.includes("CONFLICT") ||
    result.stderr.includes("Automatic merge failed")
  );
}

function conflictedPaths(root: string): string[] {
  const raw = execGitText(root, ["diff", "--name-only", "--diff-filter=U"]);
  return raw.length === 0 ? [] : raw.split(/\r?\n/);
}

function restoreOwnIssueRoot(root: string, preMergeHead: string, worktreeName: string): void {
  const ownRoot = `issues/open/${worktreeName}`;
  execGitText(root, ["rm", "-r", "--cached", "--ignore-unmatch", "--", ownRoot]);
  fs.rmSync(path.join(root, ownRoot), { recursive: true, force: true });
  execGitText(root, ["checkout", preMergeHead, "--", ownRoot]);
}

function runMerge(execRoot: string, worktreeName: string): MergeResult {
  const config = readConfig(execRoot);
  const branch = branchForSlug(worktreeName, config);
  if (!branchExists(execRoot, branch)) {
    throw new MergeError(`Branch "${branch}" does not exist.`);
  }

  const issueArtifactDeltas = branchIssueArtifactDeltas(execRoot, branch, worktreeName);
  if (issueArtifactDeltas.cross.length > 0) {
    throw new MergeError(`Branch "${branch}" carries cross-issue artifact deltas ${JSON.stringify({ paths: issueArtifactDeltas.cross, remedy: "move or author those issue artifacts from the primary checkout control root" })}`);
  }

  const commitLog = execGitText(execRoot, ["log", `HEAD..${branch}`, "--oneline"]);
  const commits = commitLog ? commitLog.split("\n").length : 0;
  const mergeType = isAncestor(execRoot, branch, "HEAD") || isAncestor(execRoot, "HEAD", branch) ? "fast-forward" : "merge-commit";
  if (issueArtifactDeltas.own.length > 0) {
    const preMergeHead = execGitText(execRoot, ["rev-parse", "HEAD"]);
    const result = spawnSync("git", ["-C", execRoot, "merge", branch, "--no-edit", "--no-ff", "--no-commit"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    if (result.status !== 0) {
      if (!mergeFailedWithConflict(result)) {
        throw new MergeError(`Merge failed: ${result.stderr || result.stdout}`);
      }
      const ownPrefix = `issues/open/${worktreeName}/`;
      const conflicts = conflictedPaths(execRoot);
      if (!conflicts.every((repoPath) => repoPath.startsWith(ownPrefix))) {
        execGitText(execRoot, ["merge", "--abort"]);
        throw new MergeConflictError({ type: "conflict", commits });
      }
    }

    restoreOwnIssueRoot(execRoot, preMergeHead, worktreeName);
    execGitText(execRoot, ["commit", "--no-edit"]);
    return { type: "merge-commit", commits };
  }

  const result = spawnSync("git", ["-C", execRoot, "merge", branch, "--no-edit"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status === 0) {
    return { type: mergeType, commits };
  }

  if (mergeFailedWithConflict(result)) {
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
  writeFixtureFile(root, "issues/open/sample/implementation/plan.md", "# Plan\n\nControl-root plan.\n");
  writeFixtureFile(root, "src/base.txt", "base\n");
  execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  execGitText(root, ["config", "user.name", "Fixture"]);
  execGitText(root, ["config", "user.email", "fixture@example.com"]);
  execGitText(root, ["add", "."]);
  execGitText(root, ["commit", "-m", "fixture"]);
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
  const cleanBaseBranch = execGitText(cleanRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText(cleanRoot, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(cleanRoot, "src/feature.txt", "feature\n");
  execGitText(cleanRoot, ["add", "src/feature.txt"]);
  execGitText(cleanRoot, ["commit", "-m", "feature"]);
  execGitText(cleanRoot, ["checkout", cleanBaseBranch]);
  const cleanResult = runMerge(cleanRoot, "clean");
  assert(cleanResult.type === "fast-forward" && cleanResult.commits === 1, "expected clean branch to merge");

  const ownRoot = createFixtureRepo();
  const ownBaseBranch = execGitText(ownRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const ownPreMergeHead = execGitText(ownRoot, ["rev-parse", "HEAD"]);
  execGitText(ownRoot, ["checkout", "-b", "worktree-sample"]);
  writeFixtureFile(ownRoot, "issues/open/sample/state.yaml", "slug: sample\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  writeFixtureFile(ownRoot, "issues/open/sample/implementation/plan.md", "# Plan\n\nWorktree plan.\n");
  writeFixtureFile(ownRoot, "issues/open/sample/implementation/codex.md", "# Codex\n");
  execGitText(ownRoot, ["add", "issues/open/sample"]);
  execGitText(ownRoot, ["commit", "-m", "own artifacts"]);
  const ownBranchTip = execGitText(ownRoot, ["rev-parse", "HEAD"]);
  execGitText(ownRoot, ["checkout", ownBaseBranch]);
  const ownResult = runMerge(ownRoot, "sample");
  assert(ownResult.type === "merge-commit" && ownResult.commits === 1, "expected own artifacts to force a merge commit");
  assert(execGitText(ownRoot, ["rev-parse", "HEAD"]) !== ownBranchTip, "expected own artifact merge not to fast-forward");
  assert(isAncestor(ownRoot, ownBranchTip, "HEAD"), "expected own artifact branch to be merged");
  assert(execGitText(ownRoot, ["show", `${ownPreMergeHead}:issues/open/sample/state.yaml`]) === execGitText(ownRoot, ["show", "HEAD:issues/open/sample/state.yaml"]), "expected own state to keep control-root content");
  assert(execGitText(ownRoot, ["show", `${ownPreMergeHead}:issues/open/sample/implementation/plan.md`]) === execGitText(ownRoot, ["show", "HEAD:issues/open/sample/implementation/plan.md"]), "expected own plan to keep control-root content");
  assert(!fs.existsSync(path.join(ownRoot, "issues/open/sample/implementation/codex.md")), "expected branch-added own artifact to be discarded");

  const blockedRoot = createFixtureRepo();
  const blockedBaseBranch = execGitText(blockedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText(blockedRoot, ["checkout", "-b", "worktree-blocked"]);
  writeFixtureFile(blockedRoot, "issues/open/sample/state.yaml", "slug: sample\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  execGitText(blockedRoot, ["add", "issues/open/sample/state.yaml"]);
  execGitText(blockedRoot, ["commit", "-m", "state"]);
  execGitText(blockedRoot, ["checkout", blockedBaseBranch]);
  assertThrows(() => runMerge(blockedRoot, "blocked"), "cross-issue artifact deltas");
  assert(execGitText(blockedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]) === blockedBaseBranch, "expected blocked merge to leave current branch unchanged");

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
