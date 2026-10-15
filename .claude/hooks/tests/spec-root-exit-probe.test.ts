/**
 * spec-root-exit-probe (scratch-lifetime leaf, criterion-4 proof input)
 *
 * A minimal bun test target used to observe the spec-sandbox preload's exit
 * cleanup: run under a fresh TMPDIR and list tamdoma-hooks-spec-* after the
 * process exits. Green run: `bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts`.
 * Failing-process run: `SPEC_ROOT_EXIT_PROBE=fail bun test <same>` exits red
 * while still running the preload exit hook. Not itself a criterion test.
 */

import { expect, test } from 'bun:test';

test('probe passes', () => {
  expect(1).toBe(1);
});

test('probe fails only when asked', () => {
  if (process.env.SPEC_ROOT_EXIT_PROBE === 'fail') {
    expect.unreachable('SPEC_ROOT_EXIT_PROBE=fail requested a failing process');
  }
});
