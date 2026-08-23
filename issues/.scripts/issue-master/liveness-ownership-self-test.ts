import { parseLivenessState } from './liveness-codec';
import { classifyIssueMasterTopology, deriveLaneHealth, workspaceIssueMasterLane } from './liveness-ownership';
import { nextState } from './liveness-policy';
import { renderLivenessState } from './liveness-persistence';
import { assert, declaration, workspaceSnapshot } from './liveness-registry-self-test-fixtures';
import { baseObservation, FIXTURE_WORKSPACE_ID } from './liveness-self-test-fixtures';
import { normalizePath } from './path-normalization';
import type { SessionDeclaration } from './session-registry-model';

// gitRoot returns normalizePath output while callers pass controlRoot raw; the topology
// comparison must normalize both sides or real lanes classify wrong-root (on win32 the
// drive-letter case alone breaks raw equality).
export function assertTopologyRootNormalization(): void {
  const snapshot = workspaceSnapshot();
  assert(
    classifyIssueMasterTopology({
      controlRoot: 'D:/repo/',
      resolveGitRoot: (): string => normalizePath('D:/repo'),
      resolveProcessCwd: (): string => 'D:/repo',
      snapshot,
      workspaceId: 'workspace-a'
    }).selection === 'matched',
    'expected a normalized git root to match an unnormalized controlRoot'
  );
  if (process.platform === 'win32')
    assert(
      classifyIssueMasterTopology({
        controlRoot: 'D:/Repo',
        resolveGitRoot: (): string => 'd:\\repo',
        resolveProcessCwd: (): string => 'D:/repo',
        snapshot,
        workspaceId: 'workspace-a'
      }).selection === 'matched',
      'expected win32 topology matching to ignore path case'
    );
}

// Root ownership must come from the live process's working directory, not the
// snapshot's pane-level cwd: the pane attribute records where the shell was opened
// and never changes, so an agent started in the control root from a pane opened
// elsewhere would otherwise classify wrong-root permanently.
export function assertProcessCwdOwnership(): void {
  const paneOpenedElsewhere = {
    ...workspaceSnapshot(),
    agents: workspaceSnapshot().agents.map((agent) => ({ ...agent, cwd: 'D:/elsewhere' }))
  };
  const divergent = classifyIssueMasterTopology({
    controlRoot: 'D:/repo',
    resolveGitRoot: (cwd): string | null => (cwd === 'D:/repo' ? 'D:/repo' : null),
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot: paneOpenedElsewhere,
    workspaceId: 'workspace-a'
  });
  assert(
    divergent.selection === 'matched' && divergent.rootRefusal === null,
    'expected an agent process working in the control root to match despite divergent pane provenance'
  );
  const wrongRoot = classifyIssueMasterTopology({
    controlRoot: 'D:/repo',
    resolveGitRoot: (cwd): string | null => (cwd === 'D:/other' ? 'D:/other' : null),
    resolveProcessCwd: (): string => 'D:/other',
    snapshot: workspaceSnapshot(),
    workspaceId: 'workspace-a'
  });
  assert(
    wrongRoot.selection === 'wrong-root' &&
      wrongRoot.rootRefusal?.processCwd === 'D:/other' &&
      wrongRoot.rootRefusal.controlRoot === 'D:/repo',
    'expected an agent process working elsewhere to refuse with legible cwd evidence'
  );
  assert(
    deriveLaneHealth(wrongRoot, { kind: 'absent' }, ['wrong-root']).kind === 'dead',
    'expected a genuine wrong-root process verdict to stay dead'
  );
  const inconclusive = classifyIssueMasterTopology({
    controlRoot: 'D:/repo',
    resolveGitRoot: (): never => {
      throw new Error('inconclusive process cwd must not resolve a git root');
    },
    resolveProcessCwd: (): null => null,
    snapshot: workspaceSnapshot(),
    workspaceId: 'workspace-a'
  });
  assert(
    inconclusive.selection === 'root-inconclusive' &&
      inconclusive.rootRefusal?.processCwd === null &&
      inconclusive.rootRefusal.controlRoot === 'D:/repo',
    'expected an unavailable process cwd to classify inconclusive, not wrong-root'
  );
  assert(
    deriveLaneHealth(inconclusive, { kind: 'absent' }, ['root-inconclusive']).kind === 'ambiguous',
    'expected an inconclusive ownership verdict to invite retry instead of reading dead'
  );
  const refusalRoundTrip = parseLivenessState(
    renderLivenessState(
      nextState(null, {
        ...baseObservation([]),
        lanes: {
          [FIXTURE_WORKSPACE_ID]: {
            degradedReasons: ['wrong-root'],
            health: { kind: 'dead', reasons: ['wrong-root'] },
            identity: { kind: 'absent' },
            issueMaster: wrongRoot
          }
        },
        health: { kind: 'dead', reasons: [`${FIXTURE_WORKSPACE_ID}:wrong-root`] }
      })
    ),
    'wrong-root-refusal-roundtrip'
  );
  const persistedRefusal = refusalRoundTrip.lanes[FIXTURE_WORKSPACE_ID].issueMaster.rootRefusal;
  assert(
    persistedRefusal?.processCwd === 'D:/other' && persistedRefusal.controlRoot === 'D:/repo',
    'expected root-refusal evidence to survive a persisted lane-state round trip'
  );
}

function assertWorkspaceTopologyClassification(): void {
  const snapshot = workspaceSnapshot();
  const topology = (workspaceId: string, source = snapshot) =>
    classifyIssueMasterTopology({
      controlRoot: 'D:/repo',
      resolveGitRoot: (): string => 'D:/repo',
      resolveProcessCwd: (): string => 'D:/repo',
      snapshot: source,
      workspaceId
    });
  assert(topology('workspace-a').selection === 'matched', 'expected workspace-a topology');
  assert(topology('workspace-b').selection === 'matched', 'expected workspace-b topology');
  assert(
    topology('workspace-a', {
      ...snapshot,
      tabs: [...snapshot.tabs, { label: 'ISSUE-MASTER', tabId: 'tab-extra', workspaceId: 'workspace-a' }]
    }).selection === 'duplicate-tabs',
    'expected same-workspace duplicate topology'
  );
  const zeroAgents = topology('workspace-a', {
    ...snapshot,
    agents: snapshot.agents.filter((agent) => agent.workspaceId !== 'workspace-a')
  });
  assert(
    zeroAgents.selection === 'absent' && zeroAgents.tabId === 'tab-a',
    'expected a zero-agent issue-master tab to classify absent with tab evidence'
  );
  const zeroAgentHealth = deriveLaneHealth(zeroAgents, { kind: 'absent' }, ['absent']);
  assert(zeroAgentHealth.kind === 'dead', 'expected a zero-agent lane to read dead rather than ambiguous');
  const zeroAgentRoundTrip = parseLivenessState(
    renderLivenessState(
      nextState(null, {
        ...baseObservation([]),
        lanes: {
          [FIXTURE_WORKSPACE_ID]: {
            degradedReasons: ['absent'],
            health: zeroAgentHealth,
            identity: { kind: 'absent' },
            issueMaster: zeroAgents
          }
        },
        health: { kind: 'dead', reasons: [`${FIXTURE_WORKSPACE_ID}:absent`] }
      })
    ),
    'zero-agent-absent-roundtrip'
  );
  assert(
    zeroAgentRoundTrip.lanes[FIXTURE_WORKSPACE_ID].issueMaster.selection === 'absent' &&
      zeroAgentRoundTrip.lanes[FIXTURE_WORKSPACE_ID].issueMaster.tabId === 'tab-a',
    'expected absent selection with tab evidence to round trip through the codec'
  );
}

function assertWorkspaceLaneIdentity(): void {
  const snapshot = workspaceSnapshot();
  const selected = declaration('selected-a', '2026-08-01T00:00:02.000Z');
  const selectedLane = workspaceIssueMasterLane({
    claimantProcesses: [
      {
        executable: selected.claimantExecutable,
        pid: selected.claimantPid,
        startedAt: selected.claimantStartedAt
      }
    ],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [selected],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-a'
  });
  assert(
    selectedLane.identity.kind === 'selected' &&
      selectedLane.degradedReasons.includes('degraded:session-registry-recognition-mismatch'),
    'expected registry-selected identity with non-blocking recognition mismatch'
  );
  const absentLane = workspaceIssueMasterLane({
    claimantProcesses: [],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-b'
  });
  assert(
    absentLane.identity.kind === 'absent' && absentLane.health.kind === 'degraded',
    'expected registry-absent matched lane to be degraded and non-deliverable'
  );
  const mismatchLane = workspaceIssueMasterLane({
    claimantProcesses: [],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [selected],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-a'
  });
  assert(
    mismatchLane.identity.kind === 'claimant-mismatch' && mismatchLane.health.kind === 'degraded',
    'expected claimant mismatch to fail closed without reporting dead topology'
  );
  const recognizedLane = workspaceIssueMasterLane({
    claimantProcesses: [],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [declaration('recognized-a', '2026-08-01T00:00:03.000Z')],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-a'
  });
  assert(
    recognizedLane.identity.kind === 'selected' && recognizedLane.health.kind === 'ok',
    'expected dead-claimant lane with matching Herdr recognition to select and read ok'
  );
}

export function assertWorkspaceClassification(): void {
  assertWorkspaceTopologyClassification();
  assertWorkspaceLaneIdentity();
}
