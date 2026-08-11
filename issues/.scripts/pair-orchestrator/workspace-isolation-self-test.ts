#!/usr/bin/env bun

import * as path from 'path';
import { asArray, required } from './command-boundaries';
import { discoverPairOutcomes, parseSnapshotEnvelope } from './pair-discovery';
import { candidateControlRoots } from './reconciliation-scheduler';
import { cloneFixture, fixtureSnapshotRecord } from './self-test-fixtures';
import { assert } from './test-harness';

// Discovery is confined to one workspace: valid pairs in workspaces A and B under the same repo
// root never leak into each other's outcomes.
export function runWorkspaceIsolationSelfTest(): void {
  const twoWorkspaces = cloneFixture();
  const snapshot = fixtureSnapshotRecord(twoWorkspaces);
  asArray(required(snapshot, 'agents', 'snapshot'), 'agents').push(
    {
      agent: 'claude',
      agent_session: { value: 'claude-session-b' },
      agent_status: 'idle',
      cwd: 'D:\\repo',
      pane_id: 'pane-c',
      tab_id: 'tab-b',
      workspace_id: 'workspace-2',
      revision: 61,
      state_change_seq: 71
    },
    {
      agent: 'pi',
      agent_session: { value: 'pi-session-b' },
      agent_status: 'idle',
      cwd: 'D:\\repo',
      pane_id: 'pane-d',
      tab_id: 'tab-b',
      workspace_id: 'workspace-2',
      revision: 62,
      state_change_seq: 72
    }
  );
  asArray(required(snapshot, 'tabs', 'snapshot'), 'tabs').push({
    tab_id: 'tab-b',
    workspace_id: 'workspace-2',
    label: 'sample-b'
  });
  asArray(required(snapshot, 'layouts', 'snapshot'), 'layouts').push({
    tab_id: 'tab-b',
    workspace_id: 'workspace-2',
    panes: [
      { pane_id: 'pane-c', rect: { x: 18, y: 1, width: 65, height: 38 } },
      { pane_id: 'pane-d', rect: { x: 83, y: 1, width: 64, height: 38 } }
    ]
  });
  const parsed = parseSnapshotEnvelope(JSON.stringify(twoWorkspaces));
  const outcomesA = discoverPairOutcomes(parsed, 'D:\\repo', 'workspace-1');
  const outcomesB = discoverPairOutcomes(parsed, 'D:\\repo', 'workspace-2');
  assert(
    outcomesA.length === 1 && outcomesA[0].kind === 'pair' && outcomesA[0].pair.tabId === 'tab-1',
    "expected workspace-1 discovery to return only workspace-1's pair"
  );
  assert(
    outcomesB.length === 1 && outcomesB[0].kind === 'pair' && outcomesB[0].pair.workspaceId === 'workspace-2',
    "expected workspace-2 discovery to return only workspace-2's pair"
  );
}

// The wake host derives candidate control roots from agent cwds: agents in a foreign
// workspace contribute no candidate roots to this driver's sweep.
export function runControlRootWorkspaceIsolationSelfTest(): void {
  const twoWorkspaces = cloneFixture();
  asArray(required(fixtureSnapshotRecord(twoWorkspaces), 'agents', 'snapshot'), 'agents').push({
    agent: 'claude',
    agent_session: { value: 'foreign-session' },
    agent_status: 'idle',
    cwd: 'D:\\foreign-root',
    pane_id: 'pane-f',
    tab_id: 'tab-f',
    workspace_id: 'workspace-2',
    revision: 63,
    state_change_seq: 73
  });
  const parsed = parseSnapshotEnvelope(JSON.stringify(twoWorkspaces));
  const rootsA = candidateControlRoots(parsed, 'D:\\repo', 'workspace-1');
  assert(
    rootsA.length === 1 && rootsA[0] === path.resolve('D:\\repo'),
    "expected workspace-1's control-root sweep to exclude the foreign workspace's agent cwd"
  );
  const rootsB = candidateControlRoots(parsed, 'D:\\repo', 'workspace-2');
  assert(
    rootsB.some((root) => root === path.resolve('D:\\foreign-root')),
    "expected workspace-2's control-root sweep to retain its own agent cwd"
  );
}
