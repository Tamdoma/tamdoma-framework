import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import assert from 'node:assert/strict';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { computeGateDecision, git, write } from './scope-proof-fixture';

const repo: string = process.cwd();
const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-tree-cost-'));
try {
  const clone: SpawnSyncReturns<string> = spawnSync('git', ['clone', '--quiet', '--shared', '--no-checkout', repo, scratch], { encoding: 'utf8' });
  if (clone.error) throw clone.error;
  assert.equal(clone.status, 0, clone.stderr);
  git(scratch, ['config', 'user.email', 'scratch@example.test']);
  git(scratch, ['config', 'user.name', 'scratch']);
  git(scratch, ['read-tree', 'HEAD']);
  const base: string = git(scratch, ['rev-parse', 'HEAD']);
  const files: string[] = git(scratch, ['ls-files', '-z']).split('\0').filter((file: string): boolean => file !== '');
  const tops: Set<string> = new Set(files.map((file: string): string => file.split('/')[0]));
  for (const top of tops) fs.symlinkSync(path.join(repo, top), path.join(scratch, top));
  write(scratch, 'scope-measurement.json', '{}');
  git(scratch, ['add', '--', 'scope-measurement.json']);
  git(scratch, ['commit', '-qm', 'measure full tree scan on an unplaced change']);
  process.env.AKROGON_BASE = base;
  const decision: ReturnType<typeof computeGateDecision> = computeGateDecision(scratch);
  console.log(JSON.stringify({
    sourceHead: base,
    trackedFiles: files.length,
    reason: decision.runAllReason,
    wouldSkip: decision.wouldSkip,
    unplaced: decision.unplaced,
    unresolved: decision.unresolved.length,
    wallSeconds: decision.scanMs,
  }));
  assert.notEqual(decision.runAllReason, 'covered-root');
  assert.notEqual(decision.runAllReason, 'diff-failed');
  assert.notEqual(decision.runAllReason, 'diff-empty');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
