// Usage: bun issues/.scripts/merge-branch.ts <name>
// Merge worktree-<name> into the current branch (normally main).
// Detect merge type: fast-forward, merge-commit, or conflict.
// Output: JSON { type: "fast-forward" | "merge-commit" | "conflict", commits: number }
// Exit codes: 0=success (ff or merge-commit), 1=conflict, 2=error
import { execFileSync, execSync } from "child_process";
import { spawnSync } from "child_process";
import { branchForSlug, readConfig } from "./lifecycle.ts";

const name = process.argv[2];
if (!name) {
  console.error("Usage: merge-branch.ts <worktree-name>");
  process.exit(1);
}

const execRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const config = readConfig(execRoot);
const branch = branchForSlug(name, config);

function isAncestor(ancestor: string, descendant: string): boolean {
  const result = spawnSync("git", ["merge-base", "--is-ancestor", ancestor, descendant], {
    stdio: ["ignore", "ignore", "ignore"],
  });
  return result.status === 0;
}

try {
  execSync(`git rev-parse --verify ${branch}`, {
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });
} catch {
  console.error(`Branch "${branch}" does not exist.`);
  process.exit(2);
}

const commitLog = execSync(`git log HEAD..${branch} --oneline`, {
  encoding: "utf-8",
}).trim();
const commits = commitLog ? commitLog.split("\n").length : 0;
const mergeType = isAncestor(branch, "HEAD") || isAncestor("HEAD", branch) ? "fast-forward" : "merge-commit";

try {
  execSync(`git merge ${branch} --no-edit`, {
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });

  console.log(JSON.stringify({ type: mergeType, commits }));
} catch (err: any) {
  const stderr = err.stderr?.toString() || "";
  const stdout = err.stdout?.toString() || "";
  if (
    stderr.includes("CONFLICT") ||
    stdout.includes("CONFLICT") ||
    stderr.includes("Automatic merge failed")
  ) {
    console.log(JSON.stringify({ type: "conflict", commits }));
    process.exit(1);
  }

  console.error(`Merge failed: ${stderr || stdout}`);
  process.exit(2);
}
