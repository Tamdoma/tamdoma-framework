// Usage: bun issues/.scripts/auto-commit-if-dirty.ts <name> --message <finalize-message>
// Check whether the worktree has uncommitted changes. If dirty, stage safe paths and commit.
// Output: reports what happened (clean / auto-committed N files)
// Exit codes: 0=success, 1=error
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync } from "child_process";
import { isOwnedIssueArtifactPath, normalizeRepoPath, readConfig, resolveIssueArtifactOwnership } from "./lifecycle.ts";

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

function execGitText(root: string, args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, "utf8");
}

function createFixtureRepo(worktreeName: string): { root: string; worktreePath: string } {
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
  writeFixtureFile(root, "issues/open/other/state.yaml", "slug: other\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n");
  writeFixtureFile(root, "issues/open/series/state.yaml", "series: series\ncreated: '2026-05-31T08:17:17+02:00'\nleaves:\n  leaf: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }\n  sibling: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }\n");
  writeFixtureFile(root, "issues/open/series/SERIES.md", "# series\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 01 | p | leaf | `01-leaf/01p-leaf/` |\n| 02 | p | sibling | `02-sibling/02p-sibling/` |\n");
  writeFixtureFile(root, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", "# Leaf plan\n");
  writeFixtureFile(root, "issues/open/series/02-sibling/02p-sibling/implementation/plan.md", "# Sibling plan\n");
  execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  execGitText(root, ["config", "user.name", "Fixture"]);
  execGitText(root, ["config", "user.email", "fixture@example.com"]);
  execGitText(root, ["add", "."]);
  execGitText(root, ["commit", "-m", "fixture"]);
  execGitText(root, ["worktree", "add", "-b", `worktree-${worktreeName}`, `issues/worktrees/${worktreeName}`, "HEAD"]);
  return { root, worktreePath: path.join(root, "issues", "worktrees", worktreeName) };
}

function runAutoCommit(execRoot: string, name: string, commitMessage: string): string {
  const config = readConfig(execRoot);
  const worktreePath = path.join(execRoot, config.worktree_root, name);
  if (!fs.existsSync(worktreePath)) {
    throw new AutoCommitError(`Worktree not found at ${worktreePath}`);
  }

  execGitText(worktreePath, ["rev-parse", "--git-dir"]);
  const status = execFileSync("git", ["-C", worktreePath, "status", "--porcelain=v1", "-z"], { encoding: "utf8" });
  const dirtyPaths = parsePorcelainPaths(status);
  if (dirtyPaths.length === 0) {
    return "Worktree is clean - no uncommitted changes.";
  }

  const ownership = resolveIssueArtifactOwnership(execRoot, name);
  const isForeignIssueArtifact = (repoPath: string): boolean => isIssueLifecyclePath(repoPath) && !isOwnedIssueArtifactPath(ownership, repoPath);
  const eligiblePaths = dirtyPaths.filter((repoPath) => !isForeignIssueArtifact(repoPath));
  const skippedIssuePaths = dirtyPaths.filter(isForeignIssueArtifact);
  const skippedReport = skippedIssuePaths.length === 0
    ? ""
    : ` Skipped ${skippedIssuePaths.length} foreign issue-folder path(s): ${JSON.stringify(skippedIssuePaths)}.`;

  if (eligiblePaths.length === 0) {
    return `No eligible deliverable paths to auto-commit in ${worktreePath.replace(/\\/g, "/")}.${skippedReport}`;
  }

  execFileSync("git", ["-C", worktreePath, "add", "--", ...eligiblePaths], { stdio: "inherit" });
  execFileSync("git", ["-C", worktreePath, "commit", "-m", commitMessage], { stdio: "inherit" });
  return `Auto-committed ${eligiblePaths.length} file(s) in ${worktreePath.replace(/\\/g, "/")}.${skippedReport}`;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function runSelfTest(): void {
  const cleanFixture = createFixtureRepo("sample");
  assert(runAutoCommit(cleanFixture.root, "sample", "clean").includes("clean"), "expected clean worktree report");

  const implementationFixture = createFixtureRepo("sample");
  writeFixtureFile(implementationFixture.worktreePath, "src/feature.txt", "feature\n");
  assert(runAutoCommit(implementationFixture.root, "sample", "commit feature").includes("Auto-committed 1 file"), "expected implementation change to commit");
  assert(execGitText(implementationFixture.worktreePath, ["status", "--short"]).length === 0, "expected implementation worktree to be clean after commit");

  const ownDirtFixture = createFixtureRepo("sample");
  writeFixtureFile(ownDirtFixture.worktreePath, "src/feature.txt", "feature\n");
  writeFixtureFile(ownDirtFixture.worktreePath, "issues/open/sample/implementation/plan.md", "worktree plan\n");
  const ownDirtReport = runAutoCommit(ownDirtFixture.root, "sample", "commit feature");
  assert(ownDirtReport.includes("Auto-committed 2 file"), "expected implementation and own issue changes to commit");
  const ownCommittedPaths = execGitText(ownDirtFixture.worktreePath, ["show", "--name-only", "--format=", "HEAD"]);
  assert(ownCommittedPaths.includes("src/feature.txt") && ownCommittedPaths.includes("issues/open/sample/implementation/plan.md"), "expected committed deliverable and own issue paths");
  assert(execGitText(ownDirtFixture.worktreePath, ["status", "--short"]).length === 0, "expected own issue worktree to be clean after commit");

  const crossIssueDirtFixture = createFixtureRepo("sample");
  writeFixtureFile(crossIssueDirtFixture.worktreePath, "src/feature.txt", "feature\n");
  writeFixtureFile(crossIssueDirtFixture.worktreePath, "issues/open/other/implementation/plan.md", "other issue plan\n");
  const crossIssueDirtReport = runAutoCommit(crossIssueDirtFixture.root, "sample", "commit feature");
  assert(crossIssueDirtReport.includes("Auto-committed 1 file"), "expected eligible implementation change to commit with cross-issue dirt present");
  assert(crossIssueDirtReport.includes("Skipped 1 foreign issue-folder path"), "expected cross-issue dirt to be reported as skipped");
  assert(execGitText(crossIssueDirtFixture.worktreePath, ["show", "--name-only", "--format=", "HEAD"]).includes("src/feature.txt"), "expected committed deliverable path with cross-issue dirt present");
  assert(!execGitText(crossIssueDirtFixture.worktreePath, ["show", "--name-only", "--format=", "HEAD"]).includes("issues/open/other"), "expected foreign issue path to stay out of commit");

  const onlyIssueDirtFixture = createFixtureRepo("sample");
  const beforeOnlyIssueDirt = execGitText(onlyIssueDirtFixture.worktreePath, ["rev-parse", "HEAD"]);
  writeFixtureFile(onlyIssueDirtFixture.worktreePath, "issues/open/sample/implementation/plan.md", "worktree plan\n");
  const onlyIssueDirtReport = runAutoCommit(onlyIssueDirtFixture.root, "sample", "commit issue plan");
  const afterOnlyIssueDirt = execGitText(onlyIssueDirtFixture.worktreePath, ["rev-parse", "HEAD"]);
  assert(onlyIssueDirtReport.includes("Auto-committed 1 file"), "expected own issue-only dirt to commit");
  assert(beforeOnlyIssueDirt !== afterOnlyIssueDirt, "expected own issue-only dirt to advance branch tip");
  assert(execGitText(onlyIssueDirtFixture.worktreePath, ["status", "--short"]).length === 0, "expected own issue-only worktree to be clean after commit");

  const seriesLeafFixture = createFixtureRepo("leaf");
  writeFixtureFile(seriesLeafFixture.worktreePath, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", "# Changed leaf plan\n");
  writeFixtureFile(seriesLeafFixture.worktreePath, "issues/open/series/state.yaml", "series: series\ncreated: '2026-05-31T08:17:17+02:00'\nleaves:\n  leaf: { phase: C-ready, created: '2026-05-31T08:17:17+02:00' }\n  sibling: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }\n");
  writeFixtureFile(seriesLeafFixture.worktreePath, "issues/open/series/SERIES.md", "# Changed series snapshot\n");
  writeFixtureFile(seriesLeafFixture.worktreePath, "issues/open/series/02-sibling/02p-sibling/implementation/plan.md", "# Changed sibling plan\n");
  const seriesLeafReport = runAutoCommit(seriesLeafFixture.root, "leaf", "commit leaf artifacts");
  const seriesCommittedPaths = execGitText(seriesLeafFixture.worktreePath, ["show", "--name-only", "--format=", "HEAD"]);
  assert(seriesLeafReport.includes("Auto-committed 3 file") && seriesLeafReport.includes("Skipped 1 foreign issue-folder path"), "expected leaf and shared artifacts committed with sibling skipped");
  assert(seriesCommittedPaths.includes("01-leaf/01p-leaf/implementation/plan.md") && seriesCommittedPaths.includes("issues/open/series/state.yaml") && seriesCommittedPaths.includes("issues/open/series/SERIES.md"), "expected leaf-local and shared artifacts in commit");
  assert(!seriesCommittedPaths.includes("02-sibling/02p-sibling/implementation/plan.md"), "expected sibling leaf artifact excluded from commit");

  const prefixLookalikeFixture = createFixtureRepo("sample");
  writeFixtureFile(prefixLookalikeFixture.worktreePath, "issues/open/sample-extra/implementation/plan.md", "lookalike plan\n");
  const prefixLookalikeReport = runAutoCommit(prefixLookalikeFixture.root, "sample", "do not commit lookalike");
  assert(prefixLookalikeReport.includes("No eligible deliverable paths") && prefixLookalikeReport.includes("Skipped 1 foreign issue-folder path"), "expected prefix lookalike to remain foreign");

  // Boundary-spanning renames are an unsupported finalize input; ordinary issue-folder dirt is skipped without rename reconciliation.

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
