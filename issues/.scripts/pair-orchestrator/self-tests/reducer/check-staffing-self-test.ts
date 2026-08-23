#!/usr/bin/env bun

import type { parseArtifactState } from '../../reducer-model';
import { IMPLEMENTATION_LANE_SLOT, INSPECTOR_1_SLOT, actionPostureRole } from '../../reducer-stage-policy';
import { reduceDispatch } from '../../reducer-policy';
import { completeRecords, statusFixture } from '../../self-test-fixtures';
import { assert } from '../../test-harness';

// W5's staffing rule under the O2/D9 serialization: inspector 1 dispatches alone until its merge
// verdict is recorded, inspector 2 dispatches alone after it, and the posture changes inspector 2's
// role, never its existence. Inspector 1 never carries a posture at all.
export function assertCheckPostureDispatch(complete: ReturnType<typeof parseArtifactState>): void {
  const postures: readonly ('implementer' | 'judge' | undefined)[] = ['implementer', 'judge', undefined];
  postures.forEach((posture) => {
    const dispatchAt = (verdicts: Parameters<typeof statusFixture>[1]): ReturnType<typeof reduceDispatch> =>
      reduceDispatch({
        phase: 'C-ready',
        status: statusFixture('check.review', verdicts, completeRecords()),
        artifacts: complete,
        implementationSynthGate: 'operator',
        implementationRebuttalGate: 'always',
        rebuttalRounds: 'auto',
        ...(posture === undefined ? {} : { inspector2: posture })
      });
    const first = dispatchAt(undefined);
    assert(
      first.kind === 'dispatch' && first.actions.length === 1 && first.actions[0].slot === INSPECTOR_1_SLOT,
      `expected only inspector 1 before its verdict at posture ${String(posture)} — inspector 2 verifies its batch, never reads broad beside it`
    );
    assert(
      first.kind === 'dispatch' && actionPostureRole(first.actions[0]) === undefined,
      'expected inspector 1 to carry no posture, so nothing can lower it below the step minimum'
    );
    const second = dispatchAt({ [INSPECTOR_1_SLOT]: 'merge-ready' });
    assert(
      second.kind === 'dispatch' && second.actions.length === 1 && second.actions[0].slot === IMPLEMENTATION_LANE_SLOT,
      `expected inspector 2 alone once inspector 1's verdict is recorded at posture ${String(posture)} — the posture never removes the seat`
    );
    assert(
      second.kind === 'dispatch' && actionPostureRole(second.actions[0]) === (posture ?? 'judge'),
      `expected inspector 2 to carry the resolved posture, absent reading as judge, at posture ${String(posture)}`
    );
    const both = dispatchAt({ [INSPECTOR_1_SLOT]: 'merge-ready', [IMPLEMENTATION_LANE_SLOT]: 'merge-ready' });
    assert(both.kind === 'stale', 'expected no dispatch once both slot verdicts are recorded');
  });
}
