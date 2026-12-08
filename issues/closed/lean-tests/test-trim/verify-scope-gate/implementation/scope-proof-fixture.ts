import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

export { computeGateDecision, scanClosures } from '/home/ivan/.akrogon/worktrees/framework/verify-scope-gate/.claude/hooks/scripts/verify-scope-gate';

export function git(root: string, args: string[]): string {
  const result: SpawnSyncReturns<string> = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(JSON.stringify({ args, status: result.status, stderr: result.stderr }));
  return result.stdout.trim();
}

export function write(root: string, relative: string, content: string): void {
  const destination: string = path.join(root, relative);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content);
}

export function commit(root: string): string {
  git(root, ['add', '-A']);
  git(root, ['commit', '-qm', 'scope proof']);
  return git(root, ['rev-parse', 'HEAD']);
}

export function inFixture(prove: (root: string) => void): void {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-repair-proof-'));
  try {
    git(root, ['init', '-q', '-b', 'main']);
    git(root, ['config', 'user.email', 'scratch@example.test']);
    git(root, ['config', 'user.name', 'scratch']);
    write(root, 'package.json', JSON.stringify({ scripts: {
      'framework:verify:cheap': 'exit 0',
      'framework:verify:core': 'bun run --parallel --no-exit-on-error test:lane-alpha test:lane-beta',
      'test:lane-alpha': 'bun test --timeout=10000 ./.claude/skills/alpha/test/',
      'test:lane-beta': 'bun test --timeout=10000 ./.claude/skills/beta/test/',
    } }));
    const passing: string = 'import {test,expect} from "bun:test"; test("pass case",()=>expect(1).toBe(1));';
    write(root, '.claude/skills/alpha/test/a.test.ts', passing);
    write(root, '.claude/skills/beta/test/b.test.ts', passing);
    prove(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
