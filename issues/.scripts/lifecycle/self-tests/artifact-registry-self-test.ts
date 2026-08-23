#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runExecFileSync } from '../../child-process';
import { parseArtifactRecord, parseArtifactRegistryDocument, parseArtifactTarget } from '../artifact-registry-codec';
import {
  artifactRegistryFileName,
  artifactTargetKey,
  type AgentArtifactRecord,
  type PaneArtifactRecord,
  type TabArtifactRecord,
  type ArtifactTarget,
  type WorktreeArtifactRecord
} from '../artifact-registry-model';
import {
  readArtifactRegistry,
  recordArtifact,
  retireArtifact,
  retireMergedWorktreeArtifact
} from '../artifact-registry-store';
import { runCliCore } from '../cli/cli-core';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function throws(operation: () => void, message: string): void {
  try {
    operation();
  } catch {
    return;
  }
  throw new Error(message);
}

function createFixtureRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-registry-'));
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  runExecFileSync('git', ['init', '-q', root]);
  return root;
}

interface HerdrArtifacts {
  tab: TabArtifactRecord;
  pane: PaneArtifactRecord;
  agent: AgentArtifactRecord;
}

function recordAgentArtifact(root: string, target: ArtifactTarget): AgentArtifactRecord {
  const agent = parseArtifactRecord({
    kind: 'agent',
    workspace_id: 'workspace-a',
    tab_id: 'tab-a',
    pane_id: 'pane-a',
    agent_id: 'agent-a'
  }) as AgentArtifactRecord;
  assert(recordArtifact({ execRoot: root, target, artifact: agent }).outcome === 'recorded', 'expected agent record');
  const sameRuntimeOtherPane: AgentArtifactRecord = {
    ...agent,
    paneId: 'pane-b'
  };
  assert(
    recordArtifact({ execRoot: root, target, artifact: sameRuntimeOtherPane }).outcome === 'recorded',
    'expected the same technical name in a different pane to have a distinct registry identity'
  );
  assert(
    retireArtifact({ execRoot: root, target, artifact: sameRuntimeOtherPane }).outcome === 'retired',
    'expected distinct agent location retirement'
  );
  throws(
    () =>
      recordArtifact({
        execRoot: root,
        target,
        artifact: {
          kind: 'agent',
          workspaceId: 'workspace-a',
          tabId: 'tab-a',
          paneId: 'pane-a',
          agentId: 'agent-b'
        }
      }),
    'expected a different technical name at the same location to conflict'
  );
  return agent;
}

function recordHerdrArtifacts(root: string, target: ArtifactTarget): HerdrArtifacts {
  const tab = parseArtifactRecord({ kind: 'tab', workspace_id: 'workspace-a', tab_id: 'tab-a' }) as TabArtifactRecord;
  assert(recordArtifact({ execRoot: root, target, artifact: tab }).outcome === 'recorded', 'expected tab record');
  throws(
    () =>
      recordArtifact({
        execRoot: root,
        target,
        artifact: { kind: 'tab', workspaceId: 'workspace-b', tabId: 'tab-a' }
      }),
    'expected tab parent conflict'
  );
  const pane = parseArtifactRecord({
    kind: 'pane',
    workspace_id: 'workspace-a',
    tab_id: 'tab-a',
    pane_id: 'pane-a'
  }) as PaneArtifactRecord;
  assert(recordArtifact({ execRoot: root, target, artifact: pane }).outcome === 'recorded', 'expected pane record');
  throws(
    () =>
      recordArtifact({
        execRoot: root,
        target,
        artifact: { kind: 'pane', workspaceId: 'workspace-a', tabId: 'tab-b', paneId: 'pane-a' }
      }),
    'expected pane parent conflict'
  );
  return { tab, pane, agent: recordAgentArtifact(root, target) };
}

function runStoreSelfTests(root: string): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'reserved/name' };
  const artifact = parseArtifactRecord({
    kind: 'worktree',
    path: 'observed/path',
    branch: 'observed-branch'
  }) as WorktreeArtifactRecord;
  assert(artifactTargetKey(target) === 'issue:reserved/name', 'expected canonical issue target key');
  assert(artifactRegistryFileName(target) === 'issue%3Areserved%2Fname.json', 'expected encoded filename');
  assert(recordArtifact({ execRoot: root, target, artifact }).outcome === 'recorded', 'expected first record');
  assert(recordArtifact({ execRoot: root, target, artifact }).outcome === 'unchanged', 'expected identical no-op');
  throws(
    () => recordArtifact({ execRoot: root, target, artifact: { ...artifact, branch: 'other' } }),
    'expected conflict'
  );
  const { tab, pane, agent } = recordHerdrArtifacts(root, target);
  assert(readArtifactRegistry(root, target)?.artifacts.length === 4, 'expected stored records');
  assert(
    retireArtifact({ execRoot: root, target, artifact: agent }).outcome === 'retired',
    'expected agent retirement'
  );
  assert(retireArtifact({ execRoot: root, target, artifact: pane }).outcome === 'retired', 'expected pane retirement');
  assert(retireArtifact({ execRoot: root, target, artifact: tab }).outcome === 'retired', 'expected tab retirement');
  assert(retireArtifact({ execRoot: root, target, artifact }).outcome === 'retired', 'expected worktree retirement');
  assert(readArtifactRegistry(root, target) === undefined, 'expected empty document deletion');
  assert(retireArtifact({ execRoot: root, target, artifact }).outcome === 'absent', 'expected absent no-op');
}

function runTerminalProofStoreSelfTests(root: string): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'terminal-proof' };
  const worktree: WorktreeArtifactRecord = { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' };
  const tab: TabArtifactRecord = { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' };
  const pane: PaneArtifactRecord = { kind: 'pane', workspaceId: 'workspace', tabId: 'tab', paneId: 'pane' };
  const proof = { kind: 'merged-commit' as const, commit: '0123456789abcdef0123456789abcdef01234567' };
  recordArtifact({ execRoot: root, target, artifact: worktree });
  recordArtifact({ execRoot: root, target, artifact: tab });
  assert(
    retireMergedWorktreeArtifact({ execRoot: root, target, artifact: worktree, proof }).outcome === 'retired',
    'expected atomic merged-worktree retirement'
  );
  assert(
    readArtifactRegistry(root, target)?.terminalProof?.commit === proof.commit,
    'expected terminal proof to survive with sibling artifacts'
  );
  recordArtifact({ execRoot: root, target, artifact: pane });
  assert(
    readArtifactRegistry(root, target)?.terminalProof?.commit === proof.commit,
    'expected recording to preserve proof'
  );
  retireArtifact({ execRoot: root, target, artifact: pane });
  assert(
    readArtifactRegistry(root, target)?.terminalProof?.commit === proof.commit,
    'expected retirement to preserve proof'
  );
  retireArtifact({ execRoot: root, target, artifact: tab });
  assert(readArtifactRegistry(root, target) === undefined, 'expected final retirement to delete the proof document');
}

function runCliSelfTests(root: string): void {
  const tabJson = JSON.stringify({ kind: 'tab', workspace_id: 'w', tab_id: 't' });
  const logs: string[] = [];
  assert(
    runCliCore(['record-artifact', 'series', 'group', 'leaf', tabJson], root, (message) => logs.push(message)) === 0,
    'expected explicit series CLI record'
  );
  assert(
    logs.some((message) => message.includes('"outcome":"recorded"')),
    'expected CLI record output'
  );
  runCliCore(['record-artifact', 'series', 'group', 'leaf', tabJson], root, (message) => logs.push(message));
  assert(
    logs.some((message) => message.includes('"outcome":"unchanged"')),
    'expected CLI unchanged output'
  );
  const worktreeJson = (branch: string): string => JSON.stringify({ kind: 'worktree', path: 'observed/path', branch });
  runCliCore(['record-artifact', 'series', 'group', 'leaf', worktreeJson('observed-branch')], root, () => undefined);
  throws(
    () => runCliCore(['record-artifact', 'series', 'group', 'leaf', worktreeJson('other-branch')], root),
    'expected CLI conflict'
  );
  const statePath = path.join(root, 'issues', 'open', 'group', 'state.yaml');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, 'series: group\n', 'utf8');
  fs.unlinkSync(statePath);
  assert(
    runCliCore(['retire-artifact', 'series', 'group', 'leaf', tabJson], root, () => undefined) === 0,
    'expected retire'
  );
  const absentLogs: string[] = [];
  runCliCore(['retire-artifact', 'series', 'group', 'leaf', tabJson], root, (message) => absentLogs.push(message));
  assert(
    absentLogs.some((message) => message.includes('"outcome":"absent"')),
    'expected CLI absent output'
  );
  throws(() => runCliCore(['record-artifact', 'leaf', tabJson], root), 'expected shorthand rejection');
}

function registryJson(target: ArtifactTarget, protocol: string, artifacts: object[], terminalProof?: object): string {
  return JSON.stringify({
    protocol,
    target,
    target_key: artifactTargetKey(target),
    artifacts,
    ...(terminalProof === undefined ? {} : { terminal_proof: terminalProof })
  });
}

function runStoreAliasSelfTests(root: string): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'reserved/name' };
  const directory = path.join(root, 'issues', 'run', 'lifecycle');
  const alias = artifactRegistryFileName(target).toLowerCase();
  const artifact: WorktreeArtifactRecord = { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' };
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, alias), registryJson(target, 'artifact-registry/v1', []));
  throws(() => readArtifactRegistry(root, target), 'expected targeted read alias rejection');
  throws(() => recordArtifact({ execRoot: root, target, artifact }), 'expected targeted record alias rejection');
  throws(() => retireArtifact({ execRoot: root, target, artifact }), 'expected targeted retire alias rejection');
}

function runCodecSelfTests(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'reserved/name' };
  throws(
    () => parseArtifactRecord({ kind: 'tab', workspace_id: 'w', tab_id: 't', session_id: 's' }),
    'expected session id rejection'
  );
  throws(() => parseArtifactTarget({ target: 'issue', slug: '' }), 'expected empty target rejection');
  throws(
    () => artifactTargetKey({ target: 'series', series: 'a:b', leaf: 'c' }),
    'expected colon-bearing series target rejection'
  );
  throws(
    () => artifactTargetKey({ target: 'series', series: 'a', leaf: 'b:c' }),
    'expected colon-bearing leaf target rejection'
  );
  throws(
    () => parseArtifactRecord({ kind: 'pane', workspace_id: 'w', tab_id: 't' }),
    'expected missing pane id rejection'
  );
  throws(
    () => parseArtifactRecord({ kind: 'agent', workspace_id: 'w', tab_id: 't', pane_id: 'p', agent_id: 1 }),
    'expected non-string agent id rejection'
  );
  throws(
    () =>
      parseArtifactRecord({
        kind: 'agent',
        workspace_id: 'w',
        tab_id: 't',
        pane_id: 'p',
        agent_id: 'creator-name',
        runtime_kind: 'pi'
      }),
    'expected runtime kind rejection'
  );
  throws(
    () =>
      parseArtifactRegistryDocument(registryJson(target, 'artifact-registry/v1', []), 'issue%3areserved%2fname.json'),
    'expected alias rejection'
  );
  const duplicate = { kind: 'tab', workspace_id: 'one', tab_id: 'same' };
  throws(
    () =>
      parseArtifactRegistryDocument(
        registryJson(target, 'artifact-registry/v1', [duplicate, duplicate]),
        artifactRegistryFileName(target)
      ),
    'expected duplicate identity rejection'
  );
  throws(
    () =>
      parseArtifactRegistryDocument(registryJson(target, 'artifact-registry/v0', []), artifactRegistryFileName(target)),
    'expected protocol rejection'
  );
}

function runTerminalProofCodecSelfTests(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'reserved/name' };
  const proof = { kind: 'merged-commit', commit: '0123456789abcdef0123456789abcdef01234567' };
  assert(
    parseArtifactRegistryDocument(
      registryJson(target, 'artifact-registry/v1', [], proof),
      artifactRegistryFileName(target)
    ).terminalProof?.commit === proof.commit,
    'expected terminal proof parsing'
  );
  throws(
    () =>
      parseArtifactRegistryDocument(
        registryJson(target, 'artifact-registry/v1', [], { kind: 'branch-name', commit: proof.commit }),
        artifactRegistryFileName(target)
      ),
    'expected terminal proof kind rejection'
  );
  throws(
    () =>
      parseArtifactRegistryDocument(
        registryJson(target, 'artifact-registry/v1', [], { ...proof, branch: 'forbidden' }),
        artifactRegistryFileName(target)
      ),
    'expected terminal proof extra-field rejection'
  );
  throws(
    () =>
      parseArtifactRegistryDocument(
        registryJson(target, 'artifact-registry/v1', [], { kind: 'merged-commit', commit: 'short' }),
        artifactRegistryFileName(target)
      ),
    'expected terminal proof commit rejection'
  );
}

export function runArtifactRegistrySelfTests(): void {
  const root = createFixtureRoot();
  try {
    runStoreSelfTests(root);
    runTerminalProofStoreSelfTests(root);
    runStoreAliasSelfTests(root);
    runCliSelfTests(root);
    runCodecSelfTests();
    runTerminalProofCodecSelfTests();
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
