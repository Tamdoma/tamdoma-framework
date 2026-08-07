#!/usr/bin/env bun

import { activePairTargetRef } from './adoption-evidence';
import { runTwoTargetIsolationFixture } from './bootstrap-self-test';
import type { RuntimeKind } from './driver-model';
import { piTranscriptFixture } from './historical-bootstrap-fixtures';
import { targetKey } from './lifecycle-boundary-codec';
import { boundPairFileFixture, claudeTranscriptFixture, declaredTargetFixture } from './pair-binding-self-test';
import { deliveryFingerprint } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import { parseArtifactState } from './reducer-model';
import { baseArtifactSources, statusFixture } from './self-test-fixtures';
import { assert } from './test-harness';
import type { PostconditionCapture, TranscriptSource } from './transcript-policy';

function malformedTranscriptRaw(runtime: RuntimeKind, sessionId: string): string {
  return runtime === 'claude' ? '{malformed' : `${JSON.stringify({ type: 'session', id: sessionId })}\n{malformed`;
}

export async function runMalformedTranscriptIsolationSelfTests(): Promise<void> {
  const action: DriveAction = {
    kind: 'standard',
    id: 'implementation-execute',
    slot: 'b',
    semanticKey: 'implementation_execute'
  };
  const before: PostconditionCapture = {
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: parseArtifactState(baseArtifactSources(), statusFixture('implementation.execute'))
  };
  for (const runtime of ['claude', 'pi'] as const) {
    for (const stage of ['pre-dispatch', 'pending'] as const) {
      const fixture = `malformed-${runtime}-${stage}`;
      const badTarget = declaredTargetFixture(`${fixture}-bad`);
      const healthyTarget = declaredTargetFixture(`${fixture}-healthy`);
      const badBase = boundPairFileFixture({
        tabId: `${fixture}-bad-tab`,
        aPane: `${fixture}-bad-a`,
        bPane: `${fixture}-bad-b`,
        bSession: `${fixture}-bad-session`
      });
      const badPairFile =
        runtime === 'claude' ? { ...badBase, b: { ...badBase.b, runtime, model: 'claude-opus-4-1' } } : badBase;
      const healthyPairFile = boundPairFileFixture({
        tabId: `${fixture}-healthy-tab`,
        aPane: `${fixture}-healthy-a`,
        bPane: `${fixture}-healthy-b`,
        bSession: `${fixture}-healthy-session`
      });
      const operational = createOperationalState();
      const pendingKey = `${targetKey(activePairTargetRef(badTarget))}|${action.id}|${action.slot}|${badPairFile.b.session_id}|${deliveryFingerprint(before, action)}`;
      if (stage === 'pending') {
        operational.pendingDeliveries.set(pendingKey, {
          key: pendingKey,
          action,
          sessionId: badPairFile.b.session_id,
          beforeTurnSequence: 1,
          before
        });
      }
      let badTranscriptReads = 0;
      const malformedRaw = malformedTranscriptRaw(runtime, badPairFile.b.session_id);
      await runTwoTargetIsolationFixture({
        badTarget,
        healthyTarget,
        badPairFile,
        healthyPairFile,
        operational,
        findTranscript: (observedRuntime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
          Promise.resolve().then(() => {
            if (sessionId === badPairFile.b.session_id) {
              badTranscriptReads += 1;
              if (stage === 'pre-dispatch' || badTranscriptReads > 1)
                return { sourcePath: `${fixture}-bad.jsonl`, raw: malformedRaw };
            }
            return {
              sourcePath: `${sessionId}.jsonl`,
              raw:
                observedRuntime === 'claude'
                  ? claudeTranscriptFixture(sessionId, {
                      inputTokens: 1_000,
                      cacheCreationInputTokens: 0,
                      cacheReadInputTokens: 0
                    })
                  : piTranscriptFixture(sessionId, { totalTokens: 1_000 })
            };
          })
      });
      if (stage === 'pending')
        assert(
          operational.pendingDeliveries.has(pendingKey),
          `expected malformed ${runtime} pending evidence to retain the committed delivery record`
        );
    }
  }
}
