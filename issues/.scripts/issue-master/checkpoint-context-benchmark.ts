import type { TargetRef } from '../pair-orchestrator';
import type { CheckpointScope } from './checkpoint-context-model';
import { evaluateCheckpointOpportunity } from './checkpoint-context-policy';
import { emptyCheckpointContextRotationState, targetKey } from './checkpoint-context-state';

export function issueTarget(slug: string, phase: TargetRef['phase'] = 'I-ready'): TargetRef {
  return { target: 'issue', slug, phase, stateFilePath: `issues/open/${slug}/state.yaml` };
}

export function runCheckpointBenchmark(): number {
  const scopes = Array.from({ length: 100 }, (_, index): CheckpointScope => ({
    target: issueTarget(`benchmark-${index}`),
    slot: index % 2 === 0 ? 'a' : 'b'
  }));
  let state = emptyCheckpointContextRotationState();
  for (const scope of scopes) {
    const baseline = evaluateCheckpointOpportunity({
      completedRecords: [],
      scope,
      sessionId: `session-${targetKey(scope.target)}`,
      state
    });
    state = baseline.state;
  }
  const startedAt = performance.now();
  for (let iteration = 0; iteration < 100; iteration += 1) {
    for (const scope of scopes) {
      evaluateCheckpointOpportunity({
        completedRecords: [],
        scope,
        sessionId: `session-${targetKey(scope.target)}`,
        state
      });
    }
  }
  return Math.round(performance.now() - startedAt);
}
