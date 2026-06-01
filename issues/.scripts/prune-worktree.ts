// Usage: bun issues/.scripts/prune-worktree.ts <name>
// Remove the configured managed worktree for the issue name.
// Exit codes: 0=success, 1=error
import { execFileSync, spawnSync } from "child_process";
import * as path from "path";
import { branchForSlug, readConfig } from "./lifecycle.ts";

const name = process.argv[2];
if (!name || process.argv.length !== 3) {
  console.error("Usage: prune-worktree.ts <worktree-name>");
  process.exit(1);
}

const execRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const config = readConfig(execRoot);
const branch = branchForSlug(name, config);
const dir = path.join(execRoot, config.worktree_root, name);
const result = spawnSync("git", ["worktree", "remove", dir], { stdio: "inherit" });

if (result.status !== 0) {
  throw new Error(`git worktree remove failed for worktree "${name}" at ${dir} on branch "${branch}"`);
}

console.log(JSON.stringify({ name, path: dir.replace(/\\/g, "/"), branch }));
