import { failedDelivery, type DeliveryOutcome } from '../../pair-orchestrator';
import {
  type ClearDeliveryResult,
  type GitObservationRequest,
  type HandoffBridgeState,
  type ObservationResult,
  type OperatorClearMarker,
  type PathObservationResult,
  type PromptSurface,
  type RotationEffects,
  type RotationSession,
  type RotationWarning
} from '../session-rotation-codec';
import type { SelfTestBridge } from './session-rotation-policy-self-test';

export function failedDeliveryFixture(reason: string): Extract<DeliveryOutcome, { kind: 'failed-delivery' }> {
  return failedDelivery({
    paneId: 'pane',
    action: 'rotation-fixture',
    staged: { kind: 'empty-input' },
    command: {
      operation: 'herdr',
      args: ['agent', 'prompt', 'pane', 'fixture'],
      cwd: 'D:\\repo',
      status: 1,
      stdout: '',
      stderr: reason
    }
  });
}

export interface WorkflowHarness {
  commands: string[];
  effects: RotationEffects;
  oldSession: RotationSession;
  operatorClear: { consumed: number; marker: OperatorClearMarker | null };
  prompts: string[];
  warnings: RotationWarning[];
  writes: HandoffBridgeState[];
}

export function createHarness(): WorkflowHarness {
  const writes: HandoffBridgeState[] = [];
  const prompts: string[] = [];
  const commands: string[] = [];
  const warnings: RotationWarning[] = [];
  const operatorClear: { consumed: number; marker: OperatorClearMarker | null } = { consumed: 0, marker: null };
  const effects: RotationEffects = {
    addLog: (request: GitObservationRequest): ObservationResult => ({
      kind: 'ok',
      value: `commit:add\nA\t${request.expectedPath}\n`
    }),
    consumeOperatorClear: (): void => {
      operatorClear.consumed += 1;
      operatorClear.marker = null;
    },
    deliverCommand: (_session: RotationSession, command: string): Promise<ClearDeliveryResult> => {
      commands.push(command);
      return Promise.resolve({ kind: 'cleared', replacementSessionId: 'session-2' });
    },
    deliverPrompt: (_session: RotationSession, prompt: string): Promise<DeliveryOutcome> => {
      prompts.push(prompt);
      return Promise.resolve({ kind: 'delivered' });
    },
    head: (): ObservationResult => ({ kind: 'ok', value: 'head' }),
    listRootFiles: (): readonly string[] => ['HANDOFF-2026-08-01-session20.md'],
    localDate: (): string => '2026-08-01',
    mergeBase: (request: GitObservationRequest): ObservationResult => ({ kind: 'ok', value: request.baselineHead }),
    now: (): string => '2026-08-01T00:00:30.000Z',
    pathExists: (relativePath: string): boolean =>
      relativePath.endsWith('session21.md') && writes.some((entry) => entry.rotation.kind === 'handoff-requested'),
    pathExistsAtHead: (request: GitObservationRequest): PathObservationResult => ({
      exists:
        request.expectedPath.endsWith('session21.md') &&
        writes.some((entry) => entry.rotation.kind === 'handoff-requested'),
      kind: 'ok'
    }),
    readOperatorClear: (): OperatorClearMarker | null => operatorClear.marker,
    readSurface: (): PromptSurface => ({ kind: 'empty-input' }),
    warn: (record: RotationWarning): void => {
      warnings.push(record);
    },
    writeBridge: (state: HandoffBridgeState): void => {
      writes.push(state);
    }
  };
  return {
    commands,
    effects,
    oldSession: {
      paneId: 'pane',
      revision: 1,
      sessionId: 'session-1',
      stateChangeSeq: 1,
      status: 'idle',
      workspaceId: 'workspace-a'
    },
    operatorClear,
    prompts,
    warnings,
    writes
  };
}

export function rotationRequest(
  bridge: HandoffBridgeState,
  session: RotationSession | null,
  metric: SelfTestBridge['metric'] | null = null
) {
  return { bridge, clearCommand: '/configured-clear', metric, session, threshold: 150_000 };
}

export function observationFailureFixtures(): readonly {
  effects(base: RotationEffects): RotationEffects;
  name: string;
}[] {
  return [
    {
      name: 'merge-base',
      effects: (base) => ({
        ...base,
        mergeBase: (): ObservationResult => ({ kind: 'failed', reason: 'merge-base fixture failure' })
      })
    },
    {
      name: 'add-log',
      effects: (base) => ({
        ...base,
        addLog: (): ObservationResult => ({ kind: 'failed', reason: 'add-log fixture failure' })
      })
    },
    {
      name: 'path-at-head',
      effects: (base) => ({
        ...base,
        pathExistsAtHead: (): PathObservationResult => ({ kind: 'failed', reason: 'path-at-head fixture failure' })
      })
    }
  ];
}

export function failedRotationFixture(bridge: SelfTestBridge, expectedPath: string): HandoffBridgeState {
  return {
    ...bridge,
    rotation: {
      baselineHead: 'base',
      expectedPath,
      failedAt: '2026-08-01T00:00:10.000Z',
      kind: 'failed',
      observedHead: 'base',
      reason: 'agent_prompt_stalled fixture',
      sourceSessionId: 'session-1'
    }
  };
}
