/**
 * verify-fail-blocks Test (leaf verify-fail-blocks, done-criterion 4)
 *
 * Instruction-contract pins on .claude/skills/test-verify/SKILL.md: Step 4
 * runs `gate-repairs.ts run-dir` before every route's findings/emit
 * commands, `NOT_REPAIRS_GATE` is named as the no-epilogue outcome, a
 * completed FAIL run on a non-repairs phase is `result: FAILED` with
 * `coverage: complete` (the rule readLogFacts and skill-completion.ts's
 * LOG_RESULT_FAILED enforce), the "whatever the verdict" DONE claim is
 * gone, and the epilogue no longer keys on the ROUTE_KINDS table.
 *
 * The behavioral criteria live beside their consumers:
 * - criterion 1 (run-dir sentinel/dir): gate-repairs-adapter.test.ts
 * - criterion 2 (FAILED blocks, DONE advances): phase-advance-replays.test.ts
 * - criterion 3 (non-empty repairs refuse, empty closes):
 *   phase-advance-replays.test.ts
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

const repoRoot = path.resolve(__dirname, '../../..');
const SKILL_MD = fs.readFileSync(path.join(repoRoot, '.claude/skills/test-verify/SKILL.md'), 'utf8');

describe('criterion 4: test-verify instructions state the run-dir gate and FAILED-on-FAIL', () => {
  test('run-dir is invoked first, before write-findings and emit, and names NOT_REPAIRS_GATE', () => {
    expect(SKILL_MD.includes('NOT_REPAIRS_GATE'), 'SKILL.md must name the NOT_REPAIRS_GATE sentinel').toBe(true);
    const runDir = SKILL_MD.indexOf('gate-repairs.ts run-dir');
    const writeFindings = SKILL_MD.indexOf('gate-repairs.ts write-findings');
    const emit = SKILL_MD.indexOf('gate-repairs.ts emit');
    expect(runDir, 'run-dir invocation present').toBeGreaterThanOrEqual(0);
    expect(writeFindings, 'write-findings invocation present').toBeGreaterThanOrEqual(0);
    expect(runDir < writeFindings, 'run-dir must be invoked before write-findings').toBe(true);
    if (emit >= 0) {
      expect(writeFindings < emit, 'write-findings precedes emit in the epilogue').toBe(true);
    }
  });

  test('a completed FAIL run is `result: FAILED` with `coverage: complete`; the DONE-whatever-verdict sentence is gone', () => {
    expect(SKILL_MD.includes('result: FAILED'), 'SKILL.md must pin the FAILED result for a completed FAIL run').toBe(true);
    expect(SKILL_MD.includes('coverage: complete'), 'SKILL.md must pin complete coverage for the FAILED result').toBe(true);
    expect(SKILL_MD.includes('whatever the verdict'), 'the "whatever the verdict" DONE claim must be deleted').toBe(false);
  });

  test('the epilogue no longer keys applicability on the ROUTE_KINDS table', () => {
    expect(SKILL_MD.includes('ROUTE_KINDS'), 'the ROUTE_KINDS applicability rule must be deleted').toBe(false);
  });
});
