#!/usr/bin/env bun

// Route B's real-Git contract: a scratch worktree per concurrent packet child, cut from the lane
// branch head, merged back in packet id order, and refused on any conflict. Every case runs against
// an actual managed worktree because the whole point of the route is what Git does with two roots.

import * as fs from 'fs';
import * as path from 'path';
import { runExecFileSync } from '../../child-process';
import { runCliCore } from '../cli/cli-core';
import { assert } from '../repository-discovery';
import { clonedFixtureRepo } from '../self-test-support';
import { packetScratchLocation } from '../packet-scratch-worktree';

interface LaneFixture {
  root: string;
  laneRoot: string;
}

function git(root: string, ...args: string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trimEnd();
}

function laneFixture(): LaneFixture {
  const fixture = clonedFixtureRepo();
  git(fixture.root, 'config', 'core.autocrlf', 'false');
  const laneRoot = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  fs.mkdirSync(path.dirname(laneRoot), { recursive: true });
  git(fixture.root, 'worktree', 'add', '-q', '-b', 'worktree-sample', laneRoot, 'HEAD');
  return { root: fixture.root, laneRoot };
}

function scratchCli(
  fixture: LaneFixture,
  action: string,
  packetId: string,
  params: readonly string[] = []
): { exitCode: number; value: Record<string, unknown> } {
  const logs: string[] = [];
  const exitCode = runCliCore(
    ['packet-scratch', action, 'issue', 'sample', packetId, ...params],
    fixture.root,
    (message) => logs.push(message)
  );
  assert(logs.length === 1, `expected one scratch JSON line, got ${logs.length}`);
  return { exitCode, value: JSON.parse(logs[0]) as Record<string, unknown> };
}

function assertScratchSnapshotAndRestore(fixture: LaneFixture): void {
  scratchCli(fixture, 'create', 'P5');
  const baseline = scratchCli(fixture, 'snapshot', 'P5').value;
  fs.writeFileSync(path.join(scratchPath(fixture, 'P5'), 'failed-attempt.txt'), 'failed attempt\n');
  const attempt = scratchCli(fixture, 'snapshot', 'P5').value;
  assert(
    baseline.worktreeTree !== attempt.worktreeTree,
    'expected scratch snapshots to observe the child worktree rather than the lane'
  );
  const restored = scratchCli(fixture, 'restore-and-verify', 'P5', [JSON.stringify({ baseline, attempt })]);
  assert(
    restored.exitCode === 0 && restored.value.outcome === 'restored',
    `expected the failed scratch attempt restored, got ${JSON.stringify(restored.value)}`
  );
  assert(
    !fs.existsSync(path.join(scratchPath(fixture, 'P5'), 'failed-attempt.txt')),
    'expected scratch restore to remove the failed child delta'
  );
  scratchCli(fixture, 'remove', 'P5');
}

function scratchPath(fixture: LaneFixture, packetId: string): string {
  return packetScratchLocation({ laneRoot: fixture.laneRoot, slug: 'sample', packetId }).path;
}

// Two children, disjoint files, merged back in id order into a lane that already carries its own
// uncommitted accepted work. Both deltas survive and neither child's commit exists, because no
// child commits.
function assertConcurrentMergeBack(fixture: LaneFixture): void {
  fs.writeFileSync(path.join(fixture.laneRoot, 'accepted.txt'), 'accepted packet work\n');
  const laneHead = git(fixture.laneRoot, 'rev-parse', 'HEAD');
  for (const packetId of ['P1', 'P2']) {
    const created = scratchCli(fixture, 'create', packetId);
    assert(
      created.exitCode === 0 && created.value.outcome === 'created' && created.value.head === laneHead,
      `expected ${packetId} scratch cut from the lane head, got ${JSON.stringify(created.value)}`
    );
  }
  fs.writeFileSync(path.join(scratchPath(fixture, 'P1'), 'first.txt'), 'first child\n');
  fs.writeFileSync(path.join(scratchPath(fixture, 'P2'), 'second.txt'), 'second child\n');
  for (const packetId of ['P1', 'P2']) {
    const merged = scratchCli(fixture, 'merge-back', packetId);
    assert(
      merged.exitCode === 0 && merged.value.outcome === 'merged',
      `expected ${packetId} to merge back cleanly, got ${JSON.stringify(merged.value)}`
    );
  }
  assert(
    fs.readFileSync(path.join(fixture.laneRoot, 'first.txt'), 'utf8') === 'first child\n' &&
      fs.readFileSync(path.join(fixture.laneRoot, 'second.txt'), 'utf8') === 'second child\n' &&
      fs.readFileSync(path.join(fixture.laneRoot, 'accepted.txt'), 'utf8') === 'accepted packet work\n',
    'expected both merge-backs and the lane baseline to coexist'
  );
  assert(git(fixture.laneRoot, 'rev-parse', 'HEAD') === laneHead, 'expected merge-back to leave the lane head alone');
  for (const packetId of ['P1', 'P2']) {
    const removed = scratchCli(fixture, 'remove', packetId);
    assert(removed.value.outcome === 'removed', `expected ${packetId} cleanup, got ${JSON.stringify(removed.value)}`);
    assert(!fs.existsSync(scratchPath(fixture, packetId)), `expected ${packetId} scratch directory removed`);
  }
  assert(
    !git(fixture.laneRoot, 'branch', '--list', 'packet-scratch/*').includes('packet-scratch/'),
    'expected the scratch branches removed with their worktrees'
  );
}

// With sets the parallel policy proved disjoint a conflict cannot happen, so a conflict is proof the
// enumeration was wrong. The verb refuses, names the defect, exits nonzero, and leaves the lane as
// it found it — it never resolves.
function assertConflictRefusal(fixture: LaneFixture): void {
  scratchCli(fixture, 'create', 'P3');
  fs.writeFileSync(path.join(scratchPath(fixture, 'P3'), 'contested.txt'), 'child version\n');
  fs.writeFileSync(path.join(fixture.laneRoot, 'contested.txt'), 'lane version\n');
  const conflict = scratchCli(fixture, 'merge-back', 'P3');
  assert(
    conflict.exitCode === 1 &&
      conflict.value.outcome === 'conflict' &&
      typeof conflict.value.defect === 'string' &&
      conflict.value.defect.includes('enumerated path set was wrong'),
    `expected a defect-named conflict refusal, got ${JSON.stringify(conflict.value)}`
  );
  assert(
    fs.readFileSync(path.join(fixture.laneRoot, 'contested.txt'), 'utf8') === 'lane version\n',
    'expected a refused merge-back to leave the lane untouched'
  );
  scratchCli(fixture, 'remove', 'P3');
}

function assertUnchangedAndLaneMoved(fixture: LaneFixture): void {
  scratchCli(fixture, 'create', 'P4');
  const unchanged = scratchCli(fixture, 'merge-back', 'P4');
  assert(
    unchanged.exitCode === 0 && unchanged.value.outcome === 'unchanged',
    `expected an untouched scratch to report unchanged, got ${JSON.stringify(unchanged.value)}`
  );
  git(fixture.laneRoot, 'commit', '--allow-empty', '-qm', 'lane moved under the scratch');
  const moved = scratchCli(fixture, 'merge-back', 'P4');
  assert(
    moved.exitCode === 1 && moved.value.outcome === 'lane-moved',
    `expected a moved lane head to refuse, got ${JSON.stringify(moved.value)}`
  );
  scratchCli(fixture, 'remove', 'P4');
}

export function runPacketScratchSelfTests(): void {
  const fixture = laneFixture();
  try {
    assertConcurrentMergeBack(fixture);
    assertConflictRefusal(fixture);
    assertUnchangedAndLaneMoved(fixture);
    assertScratchSnapshotAndRestore(fixture);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}
