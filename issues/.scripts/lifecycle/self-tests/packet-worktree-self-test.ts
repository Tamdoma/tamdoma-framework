#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runExecFileSync, runSpawnSync, type SpawnSyncReturns } from '../../child-process';
import { runCliCore } from '../cli/cli-core';
import { clonedFixtureRepo } from '../self-test-support';
import { restoreAndVerifyPacketWorktree, snapshotPacketWorktree, type PacketRestoreResult } from '../packet-worktree';
import { WriteRootEscapeError, resolveWithinWriteRoot, withinWriteRoot } from '../write-root-guard';
import { runPacketScratchSelfTests } from './packet-scratch-self-test';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function git(root: string, ...args: string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trimEnd();
}

function createFixture(base: string, name: string): string {
  const root = path.join(base, name);
  fs.mkdirSync(root, { recursive: true });
  git(root, 'init', '-q');
  git(root, 'config', 'core.autocrlf', 'false');
  git(root, 'config', 'user.name', 'Packet Fixture');
  git(root, 'config', 'user.email', 'packet@example.com');
  fs.writeFileSync(path.join(root, 'staged.txt'), 'base staged\n');
  fs.writeFileSync(path.join(root, 'unstaged.txt'), 'base unstaged\n');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'base');
  return root;
}

function dirtyBaseline(root: string): void {
  fs.writeFileSync(path.join(root, 'staged.txt'), 'baseline staged\n');
  git(root, 'add', 'staged.txt');
  fs.writeFileSync(path.join(root, 'unstaged.txt'), 'baseline unstaged\n');
  fs.writeFileSync(path.join(root, 'untracked.txt'), 'baseline untracked\n');
}

function assertSuccessfulRestore(root: string): void {
  dirtyBaseline(root);
  const beforeStatus = git(root, 'status', '--porcelain');
  const beforeCached = git(root, 'diff', '--cached');
  const baseline = snapshotPacketWorktree(root);
  assert(git(root, 'status', '--porcelain') === beforeStatus, 'snapshot must preserve status');
  assert(git(root, 'diff', '--cached') === beforeCached, 'snapshot must preserve the real index');
  git(root, 'commit', '-qm', 'child moved head');
  fs.writeFileSync(path.join(root, 'unstaged.txt'), 'attempt unstaged\n');
  fs.writeFileSync(path.join(root, 'attempt.txt'), 'attempt untracked\n');
  git(root, 'add', 'unstaged.txt');
  const attempt = snapshotPacketWorktree(root);
  const restored = restoreAndVerifyPacketWorktree(root, baseline, attempt);
  assert(restored.outcome === 'restored', `expected successful restore, got ${JSON.stringify(restored)}`);
  assert(git(root, 'status', '--porcelain') === beforeStatus, 'restore must recover baseline status');
  assert(git(root, 'diff', '--cached') === beforeCached, 'restore must recover baseline index');
}

function assertEmptyReversePatchRestore(root: string): void {
  const baseline = snapshotPacketWorktree(root);
  git(root, 'commit', '--allow-empty', '-qm', 'child moved head without changing content');
  const attempt = snapshotPacketWorktree(root);
  assert(attempt.worktreeTree === baseline.worktreeTree, 'expected an empty reverse patch fixture');
  const restored = restoreAndVerifyPacketWorktree(root, baseline, attempt);
  assert(restored.outcome === 'restored', `expected empty patch restore, got ${JSON.stringify(restored)}`);
}

function assertIgnoreVisibilityRestore(root: string): void {
  fs.writeFileSync(path.join(root, 'ignored-during-attempt.txt'), 'baseline untracked\n');
  const beforeStatus = git(root, 'status', '--porcelain');
  const baseline = snapshotPacketWorktree(root);
  fs.writeFileSync(path.join(root, '.gitignore'), 'ignored-during-attempt.txt\n');
  const attempt = snapshotPacketWorktree(root);
  const restored = restoreAndVerifyPacketWorktree(root, baseline, attempt);
  assert(restored.outcome === 'restored', `expected ignore visibility restore, got ${JSON.stringify(restored)}`);
  assert(git(root, 'status', '--porcelain') === beforeStatus, 'restore must recover ignored baseline content');
}

function assertIgnoreVisibilityRenameRestore(root: string): void {
  fs.writeFileSync(path.join(root, 'hidden.txt'), 'rename candidate\n');
  const beforeStatus = git(root, 'status', '--porcelain');
  const baseline = snapshotPacketWorktree(root);
  fs.writeFileSync(path.join(root, '.gitignore'), 'hidden.txt\n');
  fs.writeFileSync(path.join(root, 'source.txt'), 'rename candidate\n');
  const attempt = snapshotPacketWorktree(root);
  const restored = restoreAndVerifyPacketWorktree(root, baseline, attempt);
  assert(restored.outcome === 'restored', `expected rename-safe restore, got ${JSON.stringify(restored)}`);
  assert(git(root, 'status', '--porcelain') === beforeStatus, 'restore must recover the rename-candidate baseline');
}

function assertSymlinkSafeRestore(base: string): void {
  const root = createFixture(base, 'symlink-safe');
  const external = path.join(base, 'external');
  const linkedDirectory = path.join(root, 'x');
  fs.mkdirSync(linkedDirectory);
  fs.writeFileSync(path.join(linkedDirectory, 'file.txt'), 'baseline\n');
  const baseline = snapshotPacketWorktree(root);
  fs.rmSync(linkedDirectory, { recursive: true });
  fs.mkdirSync(external);
  fs.writeFileSync(path.join(external, 'file.txt'), 'external sentinel\n');
  fs.symlinkSync(external, linkedDirectory, 'dir');
  const attempt = snapshotPacketWorktree(root);
  const restored = restoreAndVerifyPacketWorktree(root, baseline, attempt);
  assert(restored.outcome === 'restored', `expected symlink-safe restore, got ${JSON.stringify(restored)}`);
  assert(fs.readFileSync(path.join(root, 'x', 'file.txt'), 'utf8') === 'baseline\n', 'expected baseline file');
  assert(
    fs.readFileSync(path.join(external, 'file.txt'), 'utf8') === 'external sentinel\n',
    'restore must preserve the external sentinel'
  );
}

function assertPreconditionMismatch(root: string): void {
  const baseline = snapshotPacketWorktree(root);
  fs.writeFileSync(path.join(root, 'unstaged.txt'), 'attempt\n');
  const attempt = snapshotPacketWorktree(root);
  fs.writeFileSync(path.join(root, 'unstaged.txt'), 'interference\n');
  const before = git(root, 'status', '--porcelain');
  const result = restoreAndVerifyPacketWorktree(root, baseline, attempt);
  assertMismatch(result, 'precondition');
  assert(git(root, 'status', '--porcelain') === before, 'precondition mismatch must not mutate the fixture');
}

function writeStatefulFilter(base: string): { script: string; counter: string } {
  const script = path.join(base, 'filter.ts');
  const counter = path.join(base, 'filter-count.txt');
  fs.writeFileSync(
    script,
    `import * as fs from 'fs';\nconst statePath = process.argv[2];\nconst state = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : 'baseline';\nconst input = await Bun.stdin.text();\nif (input.includes('attempt')) fs.writeFileSync(statePath, 'attempt-seen');\nprocess.stdout.write(state === 'attempt-seen' && input.includes('baseline') ? input + '\\nverification-drift\\n' : input);\n`
  );
  return { script, counter };
}

function assertVerificationMismatch(base: string): void {
  const root = createFixture(base, 'verification');
  const { script, counter } = writeStatefulFilter(base);
  fs.writeFileSync(path.join(root, '.gitattributes'), 'filtered.txt filter=packet\n');
  fs.writeFileSync(path.join(root, 'filtered.txt'), 'committed\n');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'filtered base');
  git(
    root,
    'config',
    'filter.packet.clean',
    `bun "${script.replaceAll('\\', '/')}" "${counter.replaceAll('\\', '/')}"`
  );
  fs.writeFileSync(path.join(root, 'filtered.txt'), 'baseline\n');
  const baseline = snapshotPacketWorktree(root);
  fs.writeFileSync(path.join(root, 'filtered.txt'), 'attempt\n');
  const attempt = snapshotPacketWorktree(root);
  assertMismatch(restoreAndVerifyPacketWorktree(root, baseline, attempt), 'verification');
}

function assertMismatch(result: PacketRestoreResult, stage: 'precondition' | 'verification'): void {
  assert(
    result.outcome === 'mismatch' && result.stage === stage,
    `expected ${stage} mismatch, got ${JSON.stringify(result)}`
  );
}

function managedFixture(): { root: string; worktree: string } {
  const fixture = clonedFixtureRepo();
  git(fixture.root, 'config', 'core.autocrlf', 'false');
  const worktree = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  fs.mkdirSync(path.dirname(worktree), { recursive: true });
  git(fixture.root, 'worktree', 'add', '-q', '-b', 'worktree-sample', worktree, 'HEAD');
  return { root: fixture.root, worktree };
}

function cliJson(args: string[], root: string): { exitCode: number; value: Record<string, unknown> } {
  const logs: string[] = [];
  const exitCode = runCliCore(args, root, (message) => logs.push(message));
  assert(logs.length === 1, `expected one CLI JSON line, got ${logs.length}`);
  return { exitCode, value: JSON.parse(logs[0]) as Record<string, unknown> };
}

function assertExactKeys(value: Record<string, unknown>, keys: string[], label: string): void {
  assert(
    JSON.stringify(Object.keys(value)) === JSON.stringify(keys),
    `expected exact ${label} keys, got ${JSON.stringify(value)}`
  );
}

function lifecycleCli(args: string[], root: string): SpawnSyncReturns<string> {
  const script = path.resolve(import.meta.dir, '..', '..', 'lifecycle.ts');
  return runSpawnSync(process.execPath, ['--no-install', script, ...args], {
    cwd: root,
    env: { ...process.env, LIFECYCLE_EXEC_ROOT: root },
    encoding: 'utf8'
  });
}

function assertSnapshotResult(result: ReturnType<typeof cliJson>): void {
  assertExactKeys(result.value, ['protocol', 'head', 'indexTree', 'worktreeTree'], 'snapshot');
  assert(result.exitCode === 0, `expected snapshot exit 0, got ${result.exitCode}`);
  assert(result.value.protocol === 'packet-snapshot/v1', `expected snapshot protocol, got ${JSON.stringify(result)}`);
  for (const field of ['head', 'indexTree', 'worktreeTree'])
    assert(typeof result.value[field] === 'string', `expected snapshot ${field}, got ${JSON.stringify(result)}`);
}

function assertCliMismatch(result: ReturnType<typeof cliJson>, stage: 'precondition' | 'verification'): void {
  assertExactKeys(result.value, ['protocol', 'outcome', 'stage', 'field', 'expected', 'actual'], 'mismatch');
  assert(result.exitCode === 1, `expected mismatch exit 1, got ${result.exitCode}`);
  assert(
    result.value.protocol === 'packet-restore-result/v1',
    `expected mismatch protocol, got ${JSON.stringify(result)}`
  );
  assert(result.value.outcome === 'mismatch', `expected mismatch outcome, got ${JSON.stringify(result)}`);
  assert(result.value.stage === stage, `expected ${stage} mismatch, got ${JSON.stringify(result)}`);
  for (const field of ['field', 'expected', 'actual'])
    assert(typeof result.value[field] === 'string', `expected mismatch ${field}, got ${JSON.stringify(result)}`);
}

function assertCliSuccessAndPreconditionMismatch(): void {
  const fixture = managedFixture();
  try {
    const baseline = cliJson(['packet-snapshot', 'issue', 'sample'], fixture.root);
    assertSnapshotResult(baseline);
    fs.writeFileSync(path.join(fixture.worktree, 'cli-attempt.txt'), 'attempt\n');
    const attempt = cliJson(['packet-snapshot', 'issue', 'sample'], fixture.root).value;
    const restored = cliJson(
      ['packet-restore-and-verify', 'issue', 'sample', JSON.stringify({ baseline: baseline.value, attempt })],
      fixture.root
    );
    assert(
      restored.exitCode === 0 &&
        JSON.stringify(restored.value) ===
          JSON.stringify({ protocol: 'packet-restore-result/v1', outcome: 'restored' }),
      `expected exact restored result, got ${JSON.stringify(restored)}`
    );
    fs.writeFileSync(path.join(fixture.worktree, 'cli-attempt.txt'), 'attempt two\n');
    const secondAttempt = cliJson(['packet-snapshot', 'issue', 'sample'], fixture.root).value;
    fs.writeFileSync(path.join(fixture.worktree, 'cli-interference.txt'), 'interference\n');
    const mismatch = cliJson(
      [
        'packet-restore-and-verify',
        'issue',
        'sample',
        JSON.stringify({ baseline: baseline.value, attempt: secondAttempt })
      ],
      fixture.root
    );
    assertCliMismatch(mismatch, 'precondition');
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function assertCliBoundaryFailures(): void {
  const fixture = managedFixture();
  try {
    const malformed = lifecycleCli(['packet-restore-and-verify', 'issue', 'sample', '{'], fixture.root);
    assert(malformed.status !== 0, 'expected malformed JSON to exit nonzero');
    assert(
      malformed.stderr.includes('Expected packet-restore-and-verify.params to parse as JSON'),
      `expected malformed JSON context, got ${malformed.stderr}`
    );
    assertThrows(
      () =>
        runCliCore(
          ['packet-restore-and-verify', 'issue', 'sample', JSON.stringify({ baseline: {}, attempt: {} })],
          fixture.root
        ),
      'packet-restore-and-verify.params.baseline.protocol'
    );
    const missing = lifecycleCli(['packet-snapshot', 'issue', 'missing'], fixture.root);
    assert(missing.status !== 0, 'expected an unresolvable target to exit nonzero');
    assert(
      missing.stderr.includes('Expected issue state issues/open/missing/state.yaml'),
      `expected unresolvable target context, got ${missing.stderr}`
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function assertCliVerificationMismatch(): void {
  const fixture = managedFixture();
  try {
    const { script, counter } = writeStatefulFilter(fixture.root);
    fs.writeFileSync(path.join(fixture.worktree, '.gitattributes'), 'filtered.txt filter=packet\n');
    fs.writeFileSync(path.join(fixture.worktree, 'filtered.txt'), 'committed\n');
    git(fixture.worktree, 'add', '.');
    git(fixture.worktree, 'commit', '-qm', 'filtered base');
    git(
      fixture.worktree,
      'config',
      'filter.packet.clean',
      `bun "${script.replaceAll('\\', '/')}" "${counter.replaceAll('\\', '/')}"`
    );
    fs.writeFileSync(path.join(fixture.worktree, 'filtered.txt'), 'baseline\n');
    const baseline = cliJson(['packet-snapshot', 'issue', 'sample'], fixture.root).value;
    fs.writeFileSync(path.join(fixture.worktree, 'filtered.txt'), 'attempt\n');
    const attempt = cliJson(['packet-snapshot', 'issue', 'sample'], fixture.root).value;
    const mismatch = cliJson(
      ['packet-restore-and-verify', 'issue', 'sample', JSON.stringify({ baseline, attempt })],
      fixture.root
    );
    assertCliMismatch(mismatch, 'verification');
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function assertCliGitFailureContext(): void {
  const fixture = managedFixture();
  try {
    const indexPath = git(fixture.worktree, 'rev-parse', '--git-path', 'index');
    fs.writeFileSync(path.resolve(fixture.worktree, indexPath), 'not an index');
    const result = lifecycleCli(['packet-snapshot', 'issue', 'sample'], fixture.root);
    assert(result.status !== 0, 'expected a git failure to exit nonzero');
    for (const field of ['command', 'cwd', 'status', 'stdout', 'stderr'])
      assert(result.stderr.includes(field), `expected git failure context field ${field} in ${result.stderr}`);
    assert(!result.stderr.includes('mismatch'), 'expected git failure not to render a mismatch result');
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function assertThrows(operation: () => void, expected: string): void {
  try {
    operation();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expected), `expected error containing ${expected}`);
    return;
  }
  throw new Error(`expected operation to throw ${expected}`);
}

function assertPacketLaneContract(): void {
  const skill = fs.readFileSync(
    path.resolve(import.meta.dir, '..', '..', '..', '..', 'skills', 'implement-issue', 'SKILL.md'),
    'utf8'
  );
  const lane = skill.slice(skill.indexOf('## Packet Execution Lane'), skill.indexOf('## Child Ledger Rows'));
  const forbidden = ['write-tree', 'read-tree', 'GIT_INDEX_FILE', 'git apply', 'git reset', 'mktemp'];
  const required = ['git diff --name-status', 'git diff --binary'];
  assert(
    forbidden.every((token) => !lane.includes(token)) && required.every((token) => lane.includes(token)),
    'expected the Packet Execution Lane to use lifecycle verbs and retain both git diff inspections'
  );
}

// The wrong-root escape class the guard exists for: an absolute control-root target and a `..`
// climb are the two shapes an escaped write arrives in, and both must refuse by naming the path.
function assertWriteRootGuard(base: string): void {
  const worktreeRoot = path.join(base, 'guard', 'worktrees', 'slug');
  assert(withinWriteRoot(worktreeRoot, 'src/module.ts'), 'expected a relative in-root target to be permitted');
  assert(
    withinWriteRoot(worktreeRoot, path.join(worktreeRoot, 'src/module.ts')),
    'expected an in-root absolute target to be permitted'
  );
  assert(
    !withinWriteRoot(worktreeRoot, '../../docs/reference-index.md'),
    'expected a climb above the root to be refused'
  );
  assert(
    !withinWriteRoot(worktreeRoot, path.join(base, 'guard', 'docs', 'reference-index.md')),
    'expected an absolute control-root target to be refused'
  );
  assert(
    resolveWithinWriteRoot(worktreeRoot, 'src/module.ts', 'packet-restore') ===
      path.resolve(worktreeRoot, 'src/module.ts'),
    'expected a permitted target to resolve to its absolute path'
  );
  const escaped = path.join(base, 'guard', 'docs', 'reference-index.md');
  let refusal: unknown;
  try {
    resolveWithinWriteRoot(worktreeRoot, escaped, 'packet-restore');
  } catch (error) {
    refusal = error;
  }
  if (!(refusal instanceof WriteRootEscapeError))
    throw new Error('expected an escaping target to throw WriteRootEscapeError');
  assert(
    refusal.targetPath === escaped &&
      refusal.message.includes(JSON.stringify(escaped)) &&
      refusal.message.includes('packet-restore'),
    'expected the refusal to name the offending path and the write purpose'
  );
}

export function runPacketWorktreeSelfTests(): void {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'packet-worktree-self-test-'));
  try {
    assertWriteRootGuard(base);
    assertSuccessfulRestore(createFixture(base, 'restore'));
    assertEmptyReversePatchRestore(createFixture(base, 'empty-reverse-patch'));
    assertIgnoreVisibilityRestore(createFixture(base, 'ignore-visibility'));
    assertIgnoreVisibilityRenameRestore(createFixture(base, 'ignore-visibility-rename'));
    assertSymlinkSafeRestore(base);
    assertPreconditionMismatch(createFixture(base, 'precondition'));
    assertVerificationMismatch(base);
    assertCliSuccessAndPreconditionMismatch();
    assertCliVerificationMismatch();
    assertCliBoundaryFailures();
    assertCliGitFailureContext();
    runPacketScratchSelfTests();
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
  console.log('packet worktree: self-test ok');
}

if (import.meta.main) {
  assertPacketLaneContract();
  runPacketWorktreeSelfTests();
}
