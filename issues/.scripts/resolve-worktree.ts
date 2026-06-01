// Usage: bun issues/.scripts/resolve-worktree.ts <name>
// Validate the named managed worktree exists.
// Output (on success): JSON with { name, path, branch }
// Exit codes: 0=success, 1=error
import { execFileSync, execSync } from "child_process";
import * as path from "path";
import { readConfig } from "./lifecycle.ts";

const name = process.argv[2];
const execRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const config = readConfig(execRoot);

function normalizePath(value: string): string {
  return value.replace(/\\/g, "/").replace(/\/$/, "");
}

function getWorktrees(): Array<{ path: string; branch: string }> {
  const raw = execSync("git worktree list --porcelain", { encoding: "utf-8" });
  const entries: Array<{ path: string; branch: string }> = [];
  let current: { path?: string; branch?: string } = {};

  for (const line of raw.split("\n")) {
    if (line.startsWith("worktree ")) {
      current = { path: line.slice("worktree ".length).trim() };
    } else if (line.startsWith("branch ")) {
      current.branch = line.slice("branch ".length).trim();
    } else if (line === "") {
      if (current.path && current.branch) {
        entries.push({ path: current.path, branch: current.branch });
      }
      current = {};
    }
  }

  if (current.path && current.branch) {
    entries.push({ path: current.path, branch: current.branch });
  }

  return entries;
}

const worktrees = getWorktrees();
const managedRoot = normalizePath(path.resolve(execRoot, config.worktree_root));
const managed = worktrees.filter((wt) =>
  normalizePath(path.resolve(wt.path)).startsWith(`${managedRoot}/`)
  && wt.branch.replace("refs/heads/", "").startsWith(config.branch_prefix)
);

if (!name) {
  console.error("Usage: resolve-worktree.ts <worktree-name>");
  process.exit(1);
}

const match = managed.find((wt) => {
  const wtName = wt.path.replace(/\\/g, "/").split("/").pop();
  return wtName === name;
});

if (!match) {
  console.error(`Worktree "${name}" not found in git worktree list.`);
  if (managed.length > 0) {
    console.error("Available:");
    for (const wt of managed) {
      console.error(`  ${wt.path.replace(/\\/g, "/").split("/").pop()}`);
    }
  }
  process.exit(1);
}

const resolvedName = normalizePath(match.path).split("/").pop()!;
const resolvedBranch = match.branch.replace("refs/heads/", "");
const resolvedPath = normalizePath(path.relative(execRoot, match.path));

console.log(
  JSON.stringify({
    name: resolvedName,
    path: resolvedPath,
    branch: resolvedBranch,
  })
);
