// Usage: bun issues/.scripts/auto-commit-if-dirty.ts <name> --message <finalize-message>
// Check whether the worktree has uncommitted changes. If dirty, stage safe paths and commit.
// Output: reports what happened (clean / auto-committed N files)
// Exit codes: 0=success, 1=error
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync } from "child_process";
import { normalizeRepoPath, readConfig } from "./lifecycle.ts";

class AutoCommitError extends Error {}

function parsePorcelainPaths(raw: string): string[] {
  const parts = raw.split("\0").filter((part) => part.length > 0);
  const paths: string[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const entry = parts[index];
    const status = entry.slice(0, 2);
    paths.push(normalizeRepoPath(entry.slice(3)));
    if (status.includes("R") || status.includes("C")) {
      index += 1;
      paths.push(normalizeRepoPath(parts[index]));
    }
  }
  return Array.from(new Set(paths));
}

function isIssueLifecyclePath(repoPath: string): boolean {
  return repoPath === "issues/open" || repoPath.startsWith("issues/open/");
}

function execGit(root: string, args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, "utf8");
}

function createFixtureRepo(): { root: string; worktreePath: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "issues-auto-commit-"));
  writeFixtureFile(root, "issues/config.yaml", [
    "issues_root: issues",
    "scripts_dir: issues/.scripts",
    "worktree_root: issues/worktrees",
    "branch_prefix: worktree-",
    "grounding: none",
    ""
  ].join("\n"));
  writeFixtureFile(root, "issues/open/sample/state.yaml", "slug: sample\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  execGit(root, ["config", "user.name", "Fixture"]);
  execGit(root, ["config", "user.email", "fixture@example.com"]);
  execGit(root, ["add", "."]);
  execGit(root, ["commit", "-m", "fixture"]);
  execGit(root, ["worktree", "add", "-b", "worktree-sample", "issues/worktrees/sample", "HEAD"]);
  return { root, worktreePath: path.join(root, "issues", "worktrees", "sample") };
}

function runAutoCommit(execRoot: string, name: string, commitMessage: string): string {
  const config = readConfig(execRoot);
  const worktreePath = path.join(execRoot, config.worktree_root, name);
  if (!fs.existsSync(worktreePath)) {
    throw new AutoCommitError(`Worktree not found at ${worktreePath}`);
  }

  execGit(worktreePath, ["rev-parse", "--git-dir"]);
  const status = execFileSync("git", ["-C", worktreePath, "status", "--porcelain=v1", "-z"], { encoding: "utf8" });
  const dirtyPaths = parsePorcelainPaths(status);
  if (dirtyPaths.length === 0) {
    return "Worktree is clean - no uncommitted changes.";
  }

  const lifecyclePaths = dirtyPaths.filter(isIssueLifecyclePath);
  if (lifecyclePaths.length > 0) {
    throw new AutoCommitError(`Refusing to auto-commit lifecycle state from implementation worktree ${JSON.stringify({ paths: lifecyclePaths, remedy: "author lifecycle state from the primary checkout control root" })}`);
  }

  execFileSync("git", ["-C", worktreePath, "add", "--", ...dirtyPaths], { stdio: "inherit" });
  execFileSync("git", ["-C", worktreePath, "commit", "-m", commitMessage], { stdio: "inherit" });
  return `Auto-committed ${dirtyPaths.length} file(s) in ${worktreePath.replace(/\\/g, "/")}.`;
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
  const cleanFixture = createFixtureRepo();
  assert(runAutoCommit(cleanFixture.root, "sample", "clean").includes("clean"), "expected clean worktree report");

  const implementationFixture = createFixtureRepo();
  writeFixtureFile(implementationFixture.worktreePath, "src/feature.txt", "feature\n");
  assert(runAutoCommit(implementationFixture.root, "sample", "commit feature").includes("Auto-committed 1 file"), "expected implementation change to commit");
  assert(execGit(implementationFixture.worktreePath, ["status", "--short"]).length === 0, "expected implementation worktree to be clean after commit");

  const lifecycleFixture = createFixtureRepo();
  writeFixtureFile(lifecycleFixture.worktreePath, "issues/open/sample/state.yaml", "slug: sample\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  assertThrows(() => runAutoCommit(lifecycleFixture.root, "sample", "commit state"), "Refusing to auto-commit lifecycle state");

  const renameFixture = createFixtureRepo();
  execGit(renameFixture.worktreePath, ["mv", "issues/open/sample/state.yaml", "issues/open/sample/state-renamed.yaml"]);
  assertThrows(() => runAutoCommit(renameFixture.root, "sample", "commit renamed state"), "Refusing to auto-commit lifecycle state");

  console.log("auto-commit-if-dirty: self-test ok");
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
  process.exit(0);
}

const name = process.argv[2];
const messageFlag = process.argv[3];
const commitMessage = process.argv[4];
if (!name || messageFlag !== "--message" || !commitMessage || process.argv.length !== 5) {
  console.error("Usage: auto-commit-if-dirty.ts <worktree-name> --message <finalize-message>");
  process.exit(1);
}

const execRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
try {
  console.log(runAutoCommit(execRoot, name, commitMessage));
} catch (error) {
  if (!(error instanceof AutoCommitError)) throw error;
  console.error(error.message);
  process.exit(1);
}
