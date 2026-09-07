// Self-test suite for prune-worktree.ts, loaded through its --self-test entry.
import { runExecFileSync, runSpawn, runSpawnSync } from './child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createHash } from 'node:crypto';
import { gateRunStoreDir } from './quality/gate-memo';
import {
  readArtifactRegistry,
  recordArtifact,
  retireArtifact,
  resolveIssueArtifactOwnership,
  type ArtifactTarget
} from './lifecycle.ts';
import { parseWorktrees } from './create-worktree';
import { dirtOutsideBoundary, gitText, removeManagedWorktree } from './prune-worktree';

function execGit(root: string, args: string[], env: NodeJS.ProcessEnv = process.env): void {
  runExecFileSync('git', ['-C', root, ...args], { stdio: 'ignore', env });
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, 'utf8');
}

function createFixtureRepo(): { root: string; created: string; env: NodeJS.ProcessEnv } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-prune-'));
  const created = '2026-05-31T08:17:17+02:00';
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.com',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.com',
    GIT_AUTHOR_DATE: created,
    GIT_COMMITTER_DATE: created
  };
  writeFixtureFile(
    root,
    'issues/config.yaml',
    [
      'issues_root: issues',
      'scripts_dir: issues/.scripts',
      'worktree_root: issues/worktrees',
      'branch_prefix: worktree-',
      'grounding: none',
      ''
    ].join('\n')
  );
  writeFixtureFile(root, 'issues/open/sample/state.yaml', `slug: sample\nphase: I-ready\ncreated: '${created}'\n`);
  writeFixtureFile(root, 'issues/open/other/state.yaml', `slug: other\nphase: I-ready\ncreated: '${created}'\n`);
  writeFixtureFile(
    root,
    'issues/open/series/state.yaml',
    `series: series\ncreated: '${created}'\nleaves:\n  leaf: { phase: I-ready, created: '${created}' }\n  sibling: { phase: I-ready, created: '${created}' }\n`
  );
  writeFixtureFile(
    root,
    'issues/open/series/SERIES.md',
    '# series\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 01 | p | leaf | `01-leaf/01p-leaf/` |\n| 02 | p | sibling | `02-sibling/02p-sibling/` |\n'
  );
  writeFixtureFile(root, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md', '# Leaf plan\n');
  writeFixtureFile(root, 'issues/open/series/02-sibling/02p-sibling/implementation/plan.md', '# Sibling plan\n');
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execGit(root, ['config', 'user.name', 'Fixture']);
  execGit(root, ['config', 'user.email', 'fixture@example.com']);
  execGit(root, ['add', '.']);
  execGit(root, ['commit', '-m', 'fixture'], env);
  return { root, created, env };
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertThrows(callback: () => void, expectedMessage: string): void {
  try {
    callback();
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes(expectedMessage),
      `Expected throw containing ${expectedMessage}`
    );
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}

function assertBoundaryMatching(root: string): void {
  const ownership = resolveIssueArtifactOwnership(root, 'sample');
  assert(dirtOutsideBoundary(' M issues/open/sample/state.yaml\0', ownership).length === 0, 'expected owned dirt');
  assert(
    dirtOutsideBoundary(' M issues/open/sample-extra/state.yaml\0', ownership).join('\n') ===
      'issues/open/sample-extra/state.yaml',
    'expected segment-aware boundary match'
  );
}

function registerFixtureWorktree(root: string, name: string, series?: string): void {
  recordArtifact({
    execRoot: root,
    target: series === undefined ? { target: 'issue', slug: name } : { target: 'series', series, leaf: name },
    artifact: {
      kind: 'worktree',
      path: path.resolve(root, 'issues', 'worktrees', name).replace(/\\/g, '/'),
      branch: `worktree-${name}`
    }
  });
}

function runMissingRecordPruneSelfTest(): void {
  const missingRecordFixture = createFixtureRepo();
  execGit(
    missingRecordFixture.root,
    ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'],
    missingRecordFixture.env
  );
  assertThrows(() => removeManagedWorktree(missingRecordFixture.root, 'sample'), 'record-artifact issue sample');
  assert(
    fs.existsSync(path.join(missingRecordFixture.root, 'issues', 'worktrees', 'sample')),
    'expected missing record refusal to preserve worktree'
  );
  execGit(missingRecordFixture.root, ['worktree', 'remove', '--force', 'issues/worktrees/sample']);
  fs.rmSync(missingRecordFixture.root, { recursive: true, force: true });
}

function runUnprovenRecordPruneSelfTest(): void {
  const unprovenRecordFixture = createFixtureRepo();
  execGit(
    unprovenRecordFixture.root,
    ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'],
    unprovenRecordFixture.env
  );
  recordArtifact({
    execRoot: unprovenRecordFixture.root,
    target: { target: 'issue', slug: 'sample' },
    artifact: {
      kind: 'worktree',
      path: path.resolve(unprovenRecordFixture.root, 'issues', 'worktrees', 'sample').replace(/\\/g, '/'),
      branch: 'different-branch'
    }
  });
  assertThrows(
    () => removeManagedWorktree(unprovenRecordFixture.root, 'sample'),
    'Refusing to remove unproven recorded worktree'
  );
  assert(
    readArtifactRegistry(unprovenRecordFixture.root, { target: 'issue', slug: 'sample' }) !== undefined,
    'expected unproven record refusal to preserve registry'
  );
  execGit(unprovenRecordFixture.root, ['worktree', 'remove', '--force', 'issues/worktrees/sample']);
  fs.rmSync(unprovenRecordFixture.root, { recursive: true, force: true });
}

function runRecordedForcePruneSelfTest(): void {
  const forceFixture = createFixtureRepo();
  assertBoundaryMatching(forceFixture.root);
  execGit(
    forceFixture.root,
    ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'],
    forceFixture.env
  );
  registerFixtureWorktree(forceFixture.root, 'sample');
  writeFixtureFile(
    path.join(forceFixture.root, 'issues', 'worktrees', 'sample'),
    'issues/open/sample/state.yaml',
    `slug: sample\nphase: C-ready\ncreated: '${forceFixture.created}'\n`
  );
  const forceResult = removeManagedWorktree(forceFixture.root, 'sample');
  assert(
    forceResult.forced && !fs.existsSync(path.join(forceFixture.root, 'issues', 'worktrees', 'sample')),
    'expected owned snapshot dirt to force-remove worktree'
  );
  assert(
    readArtifactRegistry(forceFixture.root, { target: 'issue', slug: 'sample' }) === undefined,
    'expected successful removal to retire worktree record'
  );
  fs.rmSync(forceFixture.root, { recursive: true, force: true });
}

function runMergedProofPruneSelfTest(): void {
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  writeFixtureFile(fixture.root, 'issues/certificates/gate.jsonl', '{}\n');
  execGit(fixture.root, ['add', 'issues/certificates/gate.jsonl']);
  execGit(fixture.root, ['commit', '-m', 'tracked certificate'], fixture.env);
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  const tab = { kind: 'tab' as const, workspaceId: 'workspace', tabId: 'tab' };
  recordArtifact({ execRoot: fixture.root, target, artifact: tab });
  const commit = gitText(fixture.root, ['rev-parse', 'worktree-sample']).trim();
  writeFixtureFile(
    path.join(fixture.root, 'issues/worktrees/sample'),
    'issues/certificates/gate.jsonl',
    '{"fresh":true}\n'
  );
  removeManagedWorktree(fixture.root, 'sample');
  const registry = readArtifactRegistry(fixture.root, target);
  assert(
    registry?.terminalProof?.kind === 'merged-commit' && registry.terminalProof.commit === commit,
    'expected exact contained branch tip to survive worktree retirement'
  );
  execGit(fixture.root, ['branch', '-d', 'worktree-sample']);
  assert(
    readArtifactRegistry(fixture.root, target)?.terminalProof?.commit === commit,
    'expected branch deletion to preserve the bounded receipt'
  );
  retireArtifact({ execRoot: fixture.root, target, artifact: tab });
  assert(readArtifactRegistry(fixture.root, target) === undefined, 'expected final retirement to delete the receipt');
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runNonMergedPruneSelfTest(): void {
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  const tab = { kind: 'tab' as const, workspaceId: 'workspace', tabId: 'tab' };
  recordArtifact({ execRoot: fixture.root, target, artifact: tab });
  writeFixtureFile(path.join(fixture.root, 'issues', 'worktrees', 'sample'), 'branch-only.txt', 'branch only\n');
  execGit(path.join(fixture.root, 'issues', 'worktrees', 'sample'), ['add', 'branch-only.txt']);
  execGit(path.join(fixture.root, 'issues', 'worktrees', 'sample'), ['commit', '-m', 'branch only'], fixture.env);
  const certificate: string = path.join(fixture.root, 'issues/worktrees/sample/issues/certificates/gate.jsonl');
  writeFixtureFile(path.join(fixture.root, 'issues/worktrees/sample'), 'issues/certificates/gate.jsonl', '{}\n');
  assertThrows(() => removeManagedWorktree(fixture.root, 'sample'), 'Refusing to remove dirty worktree');
  fs.unlinkSync(certificate);
  removeManagedWorktree(fixture.root, 'sample');
  const registry = readArtifactRegistry(fixture.root, target);
  assert(
    registry?.artifacts.length === 1 && registry.terminalProof === undefined,
    'expected no receipt for non-merged prune'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runMergeProofCommandErrorSelfTest(): void {
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const worktreePath = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  const currentBranch = gitText(fixture.root, ['symbolic-ref', '--short', 'HEAD']).trim();
  execGit(fixture.root, ['update-ref', '-d', `refs/heads/${currentBranch}`]);
  assertThrows(() => removeManagedWorktree(fixture.root, 'sample'), 'Worktree merge proof failed');
  assert(fs.existsSync(worktreePath), 'expected merge-proof command error to preserve the worktree');
  assert(
    readArtifactRegistry(fixture.root, target) !== undefined,
    'expected merge-proof command error to preserve registry'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runPinnedDirectoryPruneSelfTest(): void {
  if (process.platform !== 'win32') return;
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  const worktreePath = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  // A process whose cwd pins the worktree makes git deregister it yet exit nonzero on the
  // directory delete — the exact Windows failure removeManagedWorktree must converge through.
  const readyPath = path.join(fixture.root, 'pin-ready');
  const pin = runSpawn(
    process.execPath,
    ['-e', "require('fs').writeFileSync(process.argv[1], 'ready'); setTimeout(() => {}, 60000)", readyPath],
    { cwd: worktreePath, detached: true, stdio: 'ignore' }
  );
  const readyDeadline = Date.now() + 15000;
  while (!fs.existsSync(readyPath)) {
    if (Date.now() > readyDeadline) throw new Error('Pin process never signaled readiness');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  }
  try {
    removeManagedWorktree(fixture.root, 'sample');
  } finally {
    pin.kill();
  }
  assert(fs.existsSync(worktreePath), 'expected the pinned directory to survive the failed delete');
  assert(
    !parseWorktrees(gitText(fixture.root, ['worktree', 'list', '--porcelain'])).some(
      (entry) => path.resolve(entry.path) === path.resolve(worktreePath)
    ),
    'expected pinned-directory removal to deregister the worktree'
  );
  assert(
    readArtifactRegistry(fixture.root, target)?.artifacts.some((artifact) => artifact.kind === 'worktree') !== true,
    'expected pinned-directory removal to retire the worktree record'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runFailedRemovalStillRegisteredPruneSelfTest(): void {
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const worktreePath = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  // A locked worktree makes git worktree remove fail while the entry stays registered.
  execGit(fixture.root, ['worktree', 'lock', 'issues/worktrees/sample']);
  try {
    removeManagedWorktree(fixture.root, 'sample');
    throw new Error('Expected locked-worktree removal to throw');
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes('git worktree remove failed'),
      `expected removal failure diagnostic, received ${String(error)}`
    );
    assert(
      error instanceof Error && error.message.includes('locked'),
      `expected the raised error to carry the underlying git output, received ${String(error)}`
    );
  }
  assert(fs.existsSync(worktreePath), 'expected failed removal to preserve the worktree');
  assert(
    readArtifactRegistry(fixture.root, target)?.artifacts.some((artifact) => artifact.kind === 'worktree') === true,
    'expected failed removal with a surviving entry to preserve the record'
  );
  execGit(fixture.root, ['worktree', 'unlock', 'issues/worktrees/sample']);
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runFailedRemovalEntryGonePruneSelfTest(): void {
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const worktreePath = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  // The real removal deregisters and deletes, but the reported status simulates the command
  // failing after its work landed — the partial-success mode retirement must converge through.
  removeManagedWorktree(fixture.root, 'sample', (execRoot, args) => {
    const result = runSpawnSync('git', ['-C', execRoot, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
    return { status: 1, signal: result.signal, stdout: result.stdout, stderr: result.stderr };
  });
  assert(!fs.existsSync(worktreePath), 'expected the delegated removal to delete the worktree');
  assert(
    readArtifactRegistry(fixture.root, target) === undefined,
    'expected failed-status removal with the entry gone to retire the record'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runRerunAbsentArtifactPruneSelfTest(): void {
  const fixture = createFixtureRepo();
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  execGit(fixture.root, ['worktree', 'remove', 'issues/worktrees/sample']);
  const result = removeManagedWorktree(fixture.root, 'sample');
  assert(
    result.name === 'sample' && result.forced === false,
    'expected prune of a provably absent worktree to succeed'
  );
  assert(
    readArtifactRegistry(fixture.root, target) === undefined,
    'expected prune of a provably absent worktree to retire the stranded record'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runForeignDirtPruneSelfTest(): void {
  const foreignFixture = createFixtureRepo();
  execGit(
    foreignFixture.root,
    ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'],
    foreignFixture.env
  );
  registerFixtureWorktree(foreignFixture.root, 'sample');
  writeFixtureFile(
    path.join(foreignFixture.root, 'issues', 'worktrees', 'sample'),
    'issues/open/other/state.yaml',
    `slug: other\nphase: C-ready\ncreated: '${foreignFixture.created}'\n`
  );
  assertThrows(() => removeManagedWorktree(foreignFixture.root, 'sample'), 'Refusing to remove dirty worktree');
  assert(
    fs.existsSync(path.join(foreignFixture.root, 'issues', 'worktrees', 'sample')),
    'expected foreign dirt to leave worktree in place'
  );
  fs.rmSync(foreignFixture.root, { recursive: true, force: true });
}

function runCertificatePruneSelfTest(): void {
  const fixture = createFixtureRepo();
  const dir: string = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  const certificate: string = 'issues/certificates/gate.jsonl';
  const bytes: string = '{"digest":"preserved-measurement"}\n';
  execGit(fixture.root, ['worktree', 'add', '-b', 'worktree-sample', dir, 'HEAD'], fixture.env);
  registerFixtureWorktree(fixture.root, 'sample');
  writeFixtureFile(dir, certificate, bytes);
  writeFixtureFile(dir, 'foreign.txt', 'must survive\n');
  assertThrows(() => removeManagedWorktree(fixture.root, 'sample'), 'Refusing to remove dirty worktree');
  assert(fs.readFileSync(path.join(dir, certificate), 'utf8') === bytes, 'refusal preserves original certificate');
  fs.unlinkSync(path.join(dir, 'foreign.txt'));
  execGit(dir, ['add', certificate]);
  assertThrows(() => removeManagedWorktree(fixture.root, 'sample'), 'Refusing to remove dirty worktree');
  execGit(dir, ['reset', 'HEAD', '--', certificate]);
  const digest: string = createHash('sha256').update(bytes).digest('hex');
  const backup: string = path.join(gateRunStoreDir(dir), 'certificate-sync', `${digest}.jsonl`);
  const result = removeManagedWorktree(fixture.root, 'sample');
  assert(result.forced && !fs.existsSync(dir), 'merged certificate-only worktree retires');
  assert(fs.readFileSync(backup, 'utf8') === bytes, 'certificate bytes survive outside retired worktree');
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runSeriesForcePruneSelfTest(): void {
  const seriesForceFixture = createFixtureRepo();
  execGit(
    seriesForceFixture.root,
    ['worktree', 'add', '-b', 'worktree-leaf', 'issues/worktrees/leaf', 'HEAD'],
    seriesForceFixture.env
  );
  registerFixtureWorktree(seriesForceFixture.root, 'leaf', 'series');
  const seriesForceWorktree = path.join(seriesForceFixture.root, 'issues', 'worktrees', 'leaf');
  writeFixtureFile(
    seriesForceWorktree,
    'issues/open/series/01-leaf/01p-leaf/implementation/plan.md',
    '# Changed leaf plan\n'
  );
  writeFixtureFile(
    seriesForceWorktree,
    'issues/open/series/state.yaml',
    `series: series\ncreated: '${seriesForceFixture.created}'\nleaves:\n  leaf: { phase: C-ready, created: '${seriesForceFixture.created}' }\n  sibling: { phase: I-ready, created: '${seriesForceFixture.created}' }\n`
  );
  writeFixtureFile(seriesForceWorktree, 'issues/open/series/SERIES.md', '# Changed series snapshot\n');
  const seriesForceResult = removeManagedWorktree(seriesForceFixture.root, 'leaf');
  assert(
    seriesForceResult.forced && !fs.existsSync(seriesForceWorktree),
    'expected leaf-local and shared-file dirt to force-remove series worktree'
  );
  fs.rmSync(seriesForceFixture.root, { recursive: true, force: true });
}

function runSiblingDirtPruneSelfTest(): void {
  const siblingDirtFixture = createFixtureRepo();
  execGit(
    siblingDirtFixture.root,
    ['worktree', 'add', '-b', 'worktree-leaf', 'issues/worktrees/leaf', 'HEAD'],
    siblingDirtFixture.env
  );
  registerFixtureWorktree(siblingDirtFixture.root, 'leaf', 'series');
  const siblingDirtWorktree = path.join(siblingDirtFixture.root, 'issues', 'worktrees', 'leaf');
  const siblingPath = 'issues/open/series/02-sibling/02p-sibling/implementation/plan.md';
  writeFixtureFile(siblingDirtWorktree, siblingPath, '# Changed sibling plan\n');
  assertThrows(() => removeManagedWorktree(siblingDirtFixture.root, 'leaf'), siblingPath);
  assert(fs.existsSync(siblingDirtWorktree), 'expected sibling-leaf dirt to leave worktree in place');
  fs.rmSync(siblingDirtFixture.root, { recursive: true, force: true });
}

export function runSelfTest(): void {
  runMissingRecordPruneSelfTest();
  runUnprovenRecordPruneSelfTest();
  runRecordedForcePruneSelfTest();
  runMergedProofPruneSelfTest();
  runNonMergedPruneSelfTest();
  runMergeProofCommandErrorSelfTest();
  runPinnedDirectoryPruneSelfTest();
  runFailedRemovalStillRegisteredPruneSelfTest();
  runFailedRemovalEntryGonePruneSelfTest();
  runRerunAbsentArtifactPruneSelfTest();
  runForeignDirtPruneSelfTest();
  runCertificatePruneSelfTest();
  runSeriesForcePruneSelfTest();
  runSiblingDirtPruneSelfTest();
  console.log('prune-worktree: self-test ok');
}
