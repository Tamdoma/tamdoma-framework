import { parseRunStatusRead } from './liveness-boundaries';
import { observeTarget } from './liveness-observation';
import { ARTIFACT_TARGET, currentStatusRaw, discoveredPair } from './liveness-observation-self-test-fixtures';
import type { DriverObservation, ObservationEffects } from './liveness-model';
import { assert, deriveHealth, evaluateWatchdog } from './liveness-policy';
import { baseObservation } from './liveness-self-test-fixtures';
import { createDetectionSurfaceReader, isPiInputWait, observeInputWaitKeys } from './input-waits';

const DISPATCH = {
  actions: [{ id: 'implementation-execute', kind: 'standard', semanticKey: 'implementation_execute', slot: 'b' }],
  kind: 'dispatch'
} as const;

const DRIVER: DriverObservation = {
  coverage: [],
  cursor: 'd1',
  kind: 'live',
  outcomes: [
    {
      exitClass: 'owned-pending',
      nextStep: 'implementation.execute',
      observedAt: '2026-08-01T00:00:00.000Z',
      outcome: 'dispatch-started',
      phase: 'I-ready',
      reference: 'd1',
      repeatCount: 1,
      startEvidence: 'observed-start',
      targetKey: 'issue:sample'
    }
  ],
  pid: 3,
  runId: 'run-1'
};

const CONFIG = {
  checkpoint_context_threshold: { claude: 120000 },
  grammar: {
    claude: { clear_command: '/clear', invocation: '/{skill}' },
    pi: { clear_command: '/clear', invocation: '/{skill}' }
  },
  issue_master_context_threshold: 150000,
  prompts: { implementation_execute: '{skill} {target_path}' }
};

function observedWait(runtime: 'claude' | 'pi', status: 'blocked' | 'working', detection: string) {
  const pair = discoveredPair('tab-1');
  let detectionReads = 0;
  const readDetectionSurface = createDetectionSurfaceReader((): string => {
    detectionReads += 1;
    return detection;
  });
  const keys = observeInputWaitKeys(
    DISPATCH,
    { ...pair, slots: { ...pair.slots, b: { ...pair.slots.b, runtime, status } } },
    readDetectionSurface
  );
  return { detectionReads, keys, readDetectionSurface };
}

function inputWaitEffects(): ObservationEffects {
  return {
    now: (): string => '2026-08-01T00:00:00.000Z',
    observeClaimantProcesses: () => [],
    readSessionDeclarations: () => [],
    readTargetStatus: () => parseRunStatusRead(currentStatusRaw('present'), 'input-wait status'),
    readText: (filePath): string => (filePath.endsWith('pair.yaml') ? '{}\n' : '# fixture'),
    resolveGitRoot: () => null,
    resolveProcessCwd: () => null,
    runHerdr: () => ''
  };
}

function assertDriverCoveredBlockedWake(): void {
  const pair = discoveredPair('tab-1');
  const blockedPair = { ...pair, slots: { ...pair.slots, b: { ...pair.slots.b, status: 'blocked' as const } } };
  const target = observeTarget({
    config: CONFIG,
    controlRoot: 'D:/repo',
    driver: DRIVER,
    effects: inputWaitEffects(),
    pairByLabel: new Map([['sample', [blockedPair]]]),
    pendingQuestions: {
      failures: [],
      markers: [
        {
          protocol: 'pending-question/v1',
          pane_id: blockedPair.slots.b.paneId,
          question_id: 'question-1',
          opened_at: '2026-08-18T10:00:00.000Z'
        }
      ]
    },
    readDetectionSurface: () => '',
    readSurface: () => ({ kind: 'empty-input' }),
    target: ARTIFACT_TARGET
  });
  const base = baseObservation([], 'idle', DRIVER);
  const wake = evaluateWatchdog(
    null,
    {
      ...base,
      driver: DRIVER,
      health: deriveHealth({ driver: DRIVER, lanes: base.lanes, targets: [target] }),
      targets: [target]
    },
    Date.parse('2026-08-01T00:00:00.000Z')
  );
  assert(
    target.authorizedActions.length === 0 &&
      target.inputWaitKeys.join(',') ===
        'b|implementation_execute,pending-question:["pane-b","question-1","2026-08-18T10:00:00.000Z"]' &&
      wake.kind === 'wake-pane' &&
      wake.reason === 'input-wait' &&
      wake.prompt === '/issue-master wake changed=sample reason=input-wait',
    'expected current dispatch-started evidence plus a blocked pane to produce one input-wait wake'
  );
}

export function runInputWaitSelfTests(): void {
  const instruction = 'Reply with one line containing the numbered answers.';
  assert(isPiInputWait(`heading\r\n${instruction}\r\n`), 'expected normalized trailing instruction');
  assert(!isPiInputWait(`heading\n${instruction}\nlater output`), 'expected trailing output to expire the instruction');
  assert(!isPiInputWait(`quoted ${instruction}`), 'expected a complete-line match rather than a substring');

  const claudeBlocked = observedWait('claude', 'blocked', '');
  assert(
    claudeBlocked.keys.join(',') === 'b|implementation_execute' && claudeBlocked.detectionReads === 0,
    'expected blocked claude pane to register without a detection read'
  );
  const piWaiting = observedWait('pi', 'working', instruction);
  piWaiting.readDetectionSurface('pane-b');
  assert(
    piWaiting.keys.join(',') === 'b|implementation_execute' && piWaiting.detectionReads === 1,
    'expected one cached detection read for a working pi pane with the trailing instruction'
  );
  const piWorking = observedWait('pi', 'working', `${instruction}\nlater output`);
  assert(
    piWorking.keys.length === 0 && piWorking.detectionReads === 1,
    'expected later pi output to suppress the wait'
  );
  const claudeWorking = observedWait('claude', 'working', instruction);
  assert(
    claudeWorking.keys.length === 0 && claudeWorking.detectionReads === 0,
    'expected a working claude pane to remain ordinary work without a detection read'
  );
  assertDriverCoveredBlockedWake();
}
