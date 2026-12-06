/**
 * CAPTURE BENCH FLAGS TESTS - proof that the per-session spec budget reaches
 * the launch input of paid capture sessions. In-process function tests only;
 * no consumer is built and no session launches.
 */

import { describe, expect, test } from 'bun:test';

import { sessionLaunchInput } from './fixtures/client-voice-spine/scripts/capture-shared';
import { stageLaunchInput } from '../../workflow/scripts/lib/phase-capture';

describe('per-session budget (criterion 2)', () => {
  test('T15a: the capture-website session launch input carries the spec budget', () => {
    const withBudget = sessionLaunchInput('/tmp/consumer', 'prompt', { model: 'claude-sonnet-5-5', effort: 'high' }, { maxBudgetUsd: '6' });
    expect(withBudget.maxBudgetUsd).toBe('6');
    const without = sessionLaunchInput('/tmp/consumer', 'prompt', { model: 'claude-sonnet-5-5', effort: 'high' }, {});
    expect(without.maxBudgetUsd).toBeUndefined();
  });

  test('T15b: the captureStage launch input carries the spec budget', () => {
    const withBudget = stageLaunchInput('/tmp/consumer', 'prompt', { model: 'claude-opus-5-5', effort: 'medium' }, { maxBudgetUsd: '6' });
    expect(withBudget.maxBudgetUsd).toBe('6');
  });
});
