/**
 * CAPTURE BENCH FLAGS TESTS - proofs of the step-bench capture-flag behavior:
 * recordings redirect outside the committed fixture tree, --prep-only extends
 * to the writer-lane cases, and the per-session budget reaches the launch input.
 * In-process function tests only; no consumer is built and no session launches.
 */

import { describe, expect, test } from 'bun:test';

import { caseDirFor, validateFlagCombination } from './fixtures/client-voice-spine/scripts/capture-website';
import { sessionLaunchInput } from './fixtures/client-voice-spine/scripts/capture-shared';
import { recordingDestFor } from './fixtures/ia-spine/scripts/capture-seo-planning';
import { stageLaunchInput } from '../../workflow/scripts/lib/phase-capture';

const FIXTURES: string = '.claude/hooks/tests/fixtures';

describe('recording redirection (criterion 5)', () => {
  test('T12a: capture-website with a recording dir writes there and never the fixture tree', () => {
    const redirected: string = caseDirFor('unique-pages', false, '', '/tmp/bench-recording');
    expect(redirected).toBe('/tmp/bench-recording/unique-pages');
    expect(redirected).not.toContain(FIXTURES);
  });

  test('T12b: capture-website without a recording dir keeps the committed default', () => {
    const fallback: string = caseDirFor('unique-pages', false, '', null);
    expect(fallback).toContain(FIXTURES);
    expect(fallback.endsWith('unique-pages')).toBe(true);
  });

  test('T12c: capture-seo-planning with a recording dir writes there and never the fixture tree', () => {
    const redirected: string = recordingDestFor('national', '/tmp/bench-recording');
    expect(redirected).toBe('/tmp/bench-recording/national');
    expect(redirected).not.toContain(FIXTURES);
    const fallback: string = recordingDestFor('national', null);
    expect(fallback).toContain(FIXTURES);
  });
});

describe('prep-only flag combination (job a)', () => {
  test('T14: --prep-only is accepted for writer-lane cases and rejected where it is meaningless', () => {
    expect(validateFlagCombination(['unique-pages'], { records: null, prepOnly: true, pageVariant: null, fixture: null })).toBeNull();
    expect(validateFlagCombination(['happy'], { records: null, prepOnly: true, pageVariant: null, fixture: null })).toBeNull();
    expect(validateFlagCombination(['ecommerce'], { records: null, prepOnly: true, pageVariant: null, fixture: null })).toBeNull();
    const rewrite: string | null = validateFlagCombination(['rewrite'], { records: null, prepOnly: true, pageVariant: null, fixture: null });
    expect(rewrite).not.toBeNull();
    const ecomFlagOnWebsite: string | null = validateFlagCombination(['unique-pages'], { records: 'x', prepOnly: false, pageVariant: null, fixture: null });
    expect(ecomFlagOnWebsite).not.toBeNull();
  });
});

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
