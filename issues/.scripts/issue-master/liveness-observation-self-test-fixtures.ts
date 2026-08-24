import * as path from 'node:path';
import type { ActivePairTarget } from '../lifecycle';
import type { DiscoveredPair, NonCurrentRunStatusRead } from '../pair-orchestrator';
import type { CommandRequest, ObservationEffects } from './liveness-model';
import { parseRunStatusRead } from './liveness-boundaries';
import { observeTarget } from './liveness-observation';
import { assert } from './liveness-policy';

export const STATUS_REQUEST: CommandRequest = {
  command: 'bun',
  args: ['issues/.scripts/lifecycle.ts', 'status-read', 'issue', 'sample'],
  cwd: 'D:/repo',
  timeoutMs: 15_000
};

export function nonCurrentStatusRaw(verdict: NonCurrentRunStatusRead['verdict']): string {
  const status =
    verdict === 'legacy'
      ? { protocol: 'completion-records/v1', next_step: 'implementation.execute', records: {} }
      : verdict === 'unsupported-future'
        ? { protocol: 'completion-records/v10', content: { future: true } }
        : undefined;
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    verdict,
    drivable: false,
    remedy: { action: 'repair' },
    diagnostic: { field: 'protocol', message: verdict },
    ...(status === undefined ? {} : { status })
  });
}

export function currentStatusRaw(statusState: 'absent' | 'present'): string {
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    statusState,
    status:
      statusState === 'absent'
        ? null
        : { protocol: 'completion-records/v2', next_step: 'implementation.execute', records: {} },
    terminalSentence: statusState === 'absent' ? null : 'fixture'
  });
}

export const ARTIFACT_TARGET: ActivePairTarget = {
  target: 'issue',
  slug: 'sample',
  phase: 'I-ready',
  stateFilePath: 'issues/open/sample/state.yaml',
  controlRoot: 'D:/repo',
  pairRoot: 'issues/open/sample',
  pairFilePath: 'issues/open/sample/pair.yaml',
  artifactRoot: 'issues/open/sample',
  sharedArtifactPaths: []
};

export function discoveredPair(tabId: string): DiscoveredPair {
  const pane = (slot: 'a' | 'b') => ({
    slot,
    runtime: slot === 'a' ? ('claude' as const) : ('pi' as const),
    sessionId: `session-${slot}`,
    status: 'idle' as const,
    paneId: `pane-${slot}`,
    tabId,
    workspaceId: 'workspace',
    cwd: 'D:/repo',
    rect: { height: 1, width: 1, x: slot === 'a' ? 0 : 1, y: 0 }
  });
  return {
    tabId,
    workspaceId: 'workspace',
    label: 'sample',
    repoRoot: 'D:/repo',
    protocol: 1,
    version: '1',
    slots: { a: pane('a'), b: pane('b') }
  };
}

const SERIES_LEAF_TARGET: ActivePairTarget = {
  target: 'series',
  series: 'demo',
  leaf: 'sample',
  phase: 'I-ready',
  stateFilePath: 'issues/open/demo/state.yaml',
  controlRoot: 'D:/repo',
  pairRoot: 'issues/open/demo/sample',
  pairFilePath: 'issues/open/demo/sample/pair.yaml',
  artifactRoot: 'issues/open/demo/sample',
  sharedArtifactPaths: ['issues/open/demo/plan.md', 'issues/open/demo/state.yaml']
};

function markerObservationRequest(readText: (filePath: string) => string): Parameters<typeof observeTarget>[0] {
  const pair = discoveredPair('tab-1');
  return {
    ...targetObservationRequest(readText),
    pairByLabel: new Map([['sample', [pair]]]),
    pendingQuestions: {
      failures: [],
      markers: [
        {
          protocol: 'pending-question/v1' as const,
          pane_id: pair.slots.b.paneId,
          question_id: 'question-1',
          opened_at: '2026-08-18T10:00:00.000Z'
        }
      ]
    }
  };
}

export function targetObservationRequest(readText: (filePath: string) => string): Parameters<typeof observeTarget>[0] {
  const effects: ObservationEffects = {
    now: (): string => '2026-08-04T00:00:00.000Z',
    observeClaimantProcesses: () => [],
    readSessionDeclarations: () => [],
    readText,
    readTargetStatus: () => parseRunStatusRead(currentStatusRaw('present'), 'current target fixture'),
    resolveGitRoot: (): null => null,
    resolveProcessCwd: (): null => null,
    runHerdr: (): string => ''
  };
  return {
    config: {
      checkpoint_context_threshold: { claude: 120000 },
      grammar: {
        claude: { clear_command: '/clear', invocation: '/{skill}' },
        pi: { clear_command: '/clear', invocation: '/{skill}' }
      },
      issue_master_context_threshold: 150000,
      prompts: { implementation_execute: '{skill} {target_path}' }
    },
    controlRoot: 'D:/repo',
    driver: {
      coverage: [],
      outcomes: [],
      cursor: null,
      kind: 'absent',
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    effects,
    pairByLabel: new Map(),
    pendingQuestions: { failures: [], markers: [] },
    readDetectionSurface: (): string => '',
    readSurface: (): never => {
      throw new Error('unexpected surface read');
    },
    target: ARTIFACT_TARGET
  };
}

function assertMarkerObservation(result: ReturnType<typeof observeTarget>, branch: string): void {
  assert(
    result.inputWaitKeys.length === 1 &&
      result.inputWaitKeys[0] === 'pending-question:["pane-b","question-1","2026-08-18T10:00:00.000Z"]',
    `expected a pending question to survive ${branch}, got ${JSON.stringify(result.inputWaitKeys)}`
  );
}

function assertPendingQuestionEarlyReturns(): void {
  const absent = markerObservationRequest((): string => '# fixture');
  assertMarkerObservation(
    observeTarget({ ...absent, effects: { ...absent.effects, readTargetStatus: (): null => null } }),
    'the absent-status return'
  );
  const nonCurrent = markerObservationRequest((): never => {
    throw new Error('unexpected artifact read after a non-current status');
  });
  assertMarkerObservation(
    observeTarget({
      ...nonCurrent,
      effects: {
        ...nonCurrent.effects,
        readTargetStatus: () => parseRunStatusRead(nonCurrentStatusRaw('malformed'), 'marker non-current fixture')
      }
    }),
    'the non-current-status return'
  );
  const artifact = markerObservationRequest((filePath): string => {
    if (filePath.endsWith(path.join('implementation', 'b.md')))
      throw Object.assign(new Error('artifact denied'), { code: 'EACCES' });
    return '# fixture';
  });
  assertMarkerObservation(observeTarget(artifact), 'the artifact-containment return');
  const pairFailure = markerObservationRequest((filePath): string =>
    filePath.endsWith('pair.yaml') ? 'a: [malformed\n' : '# fixture'
  );
  assertMarkerObservation(observeTarget(pairFailure), 'the pair-containment return');
  const duplicate = markerObservationRequest((filePath): string =>
    filePath.endsWith('pair.yaml') ? '{}\n' : '# fixture'
  );
  assertMarkerObservation(
    observeTarget({
      ...duplicate,
      pairByLabel: new Map([['sample', [discoveredPair('tab-1'), discoveredPair('tab-2')]]])
    }),
    'the duplicate-pair return'
  );
}

function pendingQuestionIdentityObservation(
  markers: Parameters<typeof observeTarget>[0]['pendingQuestions']['markers']
): ReturnType<typeof observeTarget> {
  const pair = discoveredPair('tab-1');
  const collidingPair = {
    ...pair,
    slots: {
      a: { ...pair.slots.a, paneId: 'a' },
      b: { ...pair.slots.b, paneId: 'a|b' }
    }
  };
  const collision = markerObservationRequest((): string => '# fixture');
  return observeTarget({
    ...collision,
    effects: { ...collision.effects, readTargetStatus: (): null => null },
    pairByLabel: new Map([['sample', [collidingPair]]]),
    pendingQuestions: { failures: [], markers }
  });
}

function assertPendingQuestionIdentity(): void {
  const marker = {
    protocol: 'pending-question/v1' as const,
    pane_id: 'a',
    question_id: 'b|c',
    opened_at: '2026-08-18T10:00:00.000Z'
  };
  const collisionResult = pendingQuestionIdentityObservation([marker, { ...marker, pane_id: 'a|b', question_id: 'c' }]);
  assert(
    collisionResult.inputWaitKeys.length === 2 && new Set(collisionResult.inputWaitKeys).size === 2,
    `expected delimiter-bearing marker identities to remain distinct, got ${JSON.stringify(collisionResult.inputWaitKeys)}`
  );
  const replacement = pendingQuestionIdentityObservation([{ ...marker, question_id: 'replacement' }]);
  assert(
    replacement.inputWaitKeys.length === 1 && replacement.inputWaitKeys[0].includes('replacement'),
    'expected a replacement marker to replace the prior liveness identity'
  );
  assert(
    pendingQuestionIdentityObservation([]).inputWaitKeys.length === 0,
    'expected marker removal to restore ordinary liveness keys'
  );
}

// Discovered pairs are keyed by tab label, and a series leaf's tab carries the bare leaf slug.
// The observation join must look the pair up under that bare key; joining on the qualified
// series/leaf display label read every leaf as pane-less and dropped its pending questions.
function assertSeriesLeafPairJoin(): void {
  const request = markerObservationRequest((): string => '# fixture');
  assertMarkerObservation(
    observeTarget({
      ...request,
      effects: { ...request.effects, readTargetStatus: (): null => null },
      target: SERIES_LEAF_TARGET
    }),
    'the series-leaf bare-label pair join'
  );
}

export function assertPendingQuestionObservation(): void {
  assertPendingQuestionEarlyReturns();
  assertPendingQuestionIdentity();
  assertSeriesLeafPairJoin();
}
