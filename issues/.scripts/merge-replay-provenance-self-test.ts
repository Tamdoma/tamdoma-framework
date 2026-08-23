import assert from 'node:assert/strict';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { MERGE_REPLAY_NOTES_REF, MERGE_REPLAY_PROTOCOL, readMergeReplayProvenance } from './merge-replay-provenance';

interface MergeResult {
  type: 'fast-forward' | 'merge-commit' | 'conflict';
  commits: number;
}

export interface MergeReplayProvenanceSelfTestOperations {
  createFixtureRepo(this: void): string;
  execGitText(this: void, root: string, args: string[]): string;
  runMerge(this: void, execRoot: string, worktreeName: string): MergeResult;
  writeFixtureFile(this: void, root: string, repoPath: string, content: string): void;
}

function testUnrelatedNoteIsolation(operations: MergeReplayProvenanceSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const unreachableCommit = '0'.repeat(40);
  const unrelatedObject = execGitText(root, ['rev-parse', 'HEAD^{tree}']);
  const patchDigest = createHash('sha256').update(Buffer.alloc(0)).digest('hex');
  writeFixtureFile(
    root,
    '.planted-merge-replay-note.json',
    JSON.stringify({
      protocol: MERGE_REPLAY_PROTOCOL,
      records: [
        {
          protocol: MERGE_REPLAY_PROTOCOL,
          recordId: `issue:planted|${unrelatedObject}|${patchDigest}`,
          target: { target: 'issue', slug: 'planted' },
          rootPath: 'issues/open/planted',
          source: { branch: 'worktree-planted', commit: unreachableCommit },
          base: unreachableCommit,
          head: unrelatedObject,
          patch: { encoding: 'base64', sha256: patchDigest, data: '' },
          recordedAt: '2026-08-14T00:00:00.000Z'
        }
      ]
    })
  );
  execGitText(root, [
    'notes',
    `--ref=${MERGE_REPLAY_NOTES_REF}`,
    'add',
    '--force',
    '-F',
    '.planted-merge-replay-note.json',
    unrelatedObject
  ]);
  fs.rmSync(path.join(root, '.planted-merge-replay-note.json'));
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, 'src/isolation.txt', 'isolation\n');
  execGitText(root, ['add', 'src/isolation.txt']);
  execGitText(root, ['commit', '-m', 'isolation source']);
  execGitText(root, ['checkout', baseBranch]);
  const result = runMerge(root, 'clean');
  const head = execGitText(root, ['rev-parse', 'HEAD']);
  assert(result.type === 'fast-forward' && result.commits === 1, 'expected unrelated note merge to succeed');
  assert.throws(() => readMergeReplayProvenance(root), /Merge replay base commit is not reachable/);
  execGitText(root, ['notes', `--ref=${MERGE_REPLAY_NOTES_REF}`, 'remove', unrelatedObject]);
  const replay = readMergeReplayProvenance(root).find(
    (record) => record.target.target === 'issue' && record.target.slug === 'clean' && record.head === head
  );
  assert(replay !== undefined, 'expected unrelated note merge replay provenance to round-trip');
  fs.rmSync(root, { recursive: true, force: true });
}

function testSameHeadRetention(operations: MergeReplayProvenanceSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, 'src/same-head.txt', 'same head\n');
  execGitText(root, ['add', 'src/same-head.txt']);
  execGitText(root, ['commit', '-m', 'same head source']);
  execGitText(root, ['branch', 'worktree-sample']);
  execGitText(root, ['checkout', baseBranch]);
  const firstResult = runMerge(root, 'clean');
  const head = execGitText(root, ['rev-parse', 'HEAD']);
  const firstRecord = readMergeReplayProvenance(root).find(
    (record) => record.target.target === 'issue' && record.target.slug === 'clean' && record.head === head
  );
  assert(firstResult.type === 'fast-forward' && firstRecord !== undefined, 'expected first same-head record');
  const secondResult = runMerge(root, 'sample');
  const records = readMergeReplayProvenance(root).filter((record) => record.head === head);
  const secondRecord = records.find((record) => record.target.target === 'issue' && record.target.slug === 'sample');
  assert(
    secondResult.type === 'fast-forward' &&
      secondResult.commits === 0 &&
      secondRecord !== undefined &&
      records.some((record) => record.recordId === firstRecord.recordId) &&
      records.some((record) => record.recordId === secondRecord.recordId),
    'expected both same-head merge replay records to be retained'
  );
  fs.rmSync(root, { recursive: true, force: true });
}

export function runMergeReplayProvenanceSelfTests(operations: MergeReplayProvenanceSelfTestOperations): void {
  testUnrelatedNoteIsolation(operations);
  testSameHeadRetention(operations);
}
