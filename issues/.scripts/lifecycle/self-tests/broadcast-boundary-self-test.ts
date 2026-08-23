#!/usr/bin/env bun

import { runExecFileSync } from '../../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assertLifecycleBroadcastTargetAllowed, parseLifecycleBroadcastTarget } from '../broadcast-boundary';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function write(root: string, repoPath: string, content: string): void {
  const filePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

export function runBroadcastBoundarySelfTest(): void {
  assertThrows(() => parseLifecycleBroadcastTarget(undefined), 'Broadcast target is required');
  assertThrows(() => parseLifecycleBroadcastTarget('issue:bad/name'), 'Malformed broadcast target');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'broadcast-boundary-'));
  try {
    write(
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
    write(root, 'issues/open/normal/state.yaml', "slug: normal\nphase: C-ready\ncreated: '2026-08-14T00:00:00Z'\n");
    write(
      root,
      'issues/open/drill/state.yaml',
      "slug: drill\nphase: C-ready\ncreated: '2026-08-14T00:00:00Z'\ndrill: true\n"
    );
    const normal = assertLifecycleBroadcastTargetAllowed(root, 'issue:normal');
    assert(normal.target === 'issue' && normal.slug === 'normal', 'expected ordinary target approval');
    assertThrows(
      () => assertLifecycleBroadcastTargetAllowed(root, 'issue:drill'),
      'Broadcast refuses typed drill target'
    );
    assertThrows(
      () => assertLifecycleBroadcastTargetAllowed(root, 'issue:absent'),
      'Broadcast target state is missing'
    );
    const git = (...args: string[]): string => runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    git('init', '--initial-branch=main');
    git('-c', 'user.email=self-test@example.invalid', '-c', 'user.name=self-test', 'add', '--all');
    git('-c', 'user.email=self-test@example.invalid', '-c', 'user.name=self-test', 'commit', '-m', 'states');
    fs.rmSync(path.join(root, 'issues/open/normal'), { recursive: true, force: true });
    fs.rmSync(path.join(root, 'issues/open/drill'), { recursive: true, force: true });
    const merged = assertLifecycleBroadcastTargetAllowed(root, 'issue:normal');
    assert(merged.target === 'issue' && merged.slug === 'normal', 'expected merged-and-deleted target approval');
    assertThrows(
      () => assertLifecycleBroadcastTargetAllowed(root, 'issue:drill'),
      'Broadcast refuses typed drill target'
    );
    assertThrows(
      () => assertLifecycleBroadcastTargetAllowed(root, 'issue:absent'),
      'Broadcast target state is missing'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertThrows(action: () => void, expected: string): void {
  try {
    action();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expected), `expected throw containing ${expected}`);
    return;
  }
  throw new Error(`expected throw containing ${expected}`);
}

if (import.meta.main) {
  runBroadcastBoundarySelfTest();
  console.log('broadcast-boundary: self-test ok');
}
