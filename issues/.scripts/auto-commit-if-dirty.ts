// Usage: bun issues/.scripts/auto-commit-if-dirty.ts <name> --message <finalize-message>
// Check whether the worktree has uncommitted changes. If dirty, stage all and commit.
// Output: reports what happened (clean / auto-committed N files)
// Exit codes: 0=success, 1=error
import { execFileSync, execSync } from "child_process";
import * as path from "path";
import { readConfig } from "./lifecycle.ts";

const name = process.argv[2];
const messageFlag = process.argv[3];
const commitMessage = process.argv[4];
if (!name || messageFlag !== "--message" || !commitMessage || process.argv.length !== 5) {
  console.error("Usage: auto-commit-if-dirty.ts <worktree-name> --message <finalize-message>");
  process.exit(1);
}

const execRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const config = readConfig(execRoot);
const worktreePath = path.join(execRoot, config.worktree_root, name);

try {
  execSync(`git -C ${worktreePath} rev-parse --git-dir`, {
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });
} catch {
  console.error(`Worktree not found at ${worktreePath}`);
  process.exit(1);
}

const status = execSync(`git -C ${worktreePath} status --short`, {
  encoding: "utf-8",
}).trim();

if (!status) {
  console.log("Worktree is clean - no uncommitted changes.");
  process.exit(0);
}

const fileCount = status.split("\n").length;
console.log(`Found ${fileCount} uncommitted file(s). Auto-committing...`);

execSync(`git -C ${worktreePath} add .`, { stdio: "inherit" });
execSync(`git -C ${worktreePath} commit -m ${JSON.stringify(commitMessage)}`, {
  stdio: "inherit",
});

console.log(`Auto-committed ${fileCount} file(s) in ${worktreePath.replace(/\\/g, "/")}.`);
