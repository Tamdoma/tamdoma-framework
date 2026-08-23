// Usage: bun issues/.scripts/resolve-worktree.ts <name>
// Validate the named managed worktree exists.
// Output (on success): JSON with { name, path, branch }
// Exit codes: 0=success, 1=error
import { runExecFileSync } from './child-process';
import { listManagedWorktrees, readConfig, resolveManagedWorktree } from './lifecycle.ts';

const name = process.argv[2];
const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const config = readConfig(execRoot);

if (!name) {
  // `console.error` colours its output red, pipe or not, so a caller parsing this CLI's stderr
  // only receives the message itself when it is written directly.
  process.stderr.write('Usage: resolve-worktree.ts <worktree-name>\n');
  process.exit(1);
}

const match = resolveManagedWorktree(execRoot, config, name);

if (!match) {
  process.stderr.write(`Worktree "${name}" not found in git worktree list.\n`);
  const managed = listManagedWorktrees(execRoot, config);
  if (managed.length > 0) {
    process.stderr.write('Available:\n');
    for (const wt of managed) {
      process.stderr.write(`  ${wt.name}\n`);
    }
  }
  process.exit(1);
}

console.log(
  JSON.stringify({
    name: match.name,
    path: match.path,
    branch: match.branch
  })
);
